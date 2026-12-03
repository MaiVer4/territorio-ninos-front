import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import * as QRCode from 'qrcode';
import { TiendaService } from '../../../../core/services/tienda.service';
import { TicketOnline } from '../../../../core/models/tienda.model';
import {
  esIngresoDiferido as esIngresoDiferidoUtil,
  obtenerIngresoTexto as obtenerIngresoTextoUtil
} from '../../../../core/utils/pos.util';

interface TicketConQr extends TicketOnline {
  qrDataUrl?: string;
}

@Component({
  selector: 'app-mis-boletos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="min-h-screen bg-slate-100 font-sans flex flex-col selection:bg-emerald-500 selection:text-white pb-12">

      <!-- Barra Superior -->
      <header class="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div class="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <a routerLink="/" class="flex items-center gap-2 text-slate-700 hover:text-emerald-700 transition-colors font-bold text-sm">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>Volver a la tienda</span>
          </a>

          <span class="text-xs font-black uppercase tracking-wider text-slate-500">
            Boletas Digitales
          </span>
        </div>
      </header>

      <main class="max-w-4xl w-full mx-auto px-4 py-6 sm:py-8 space-y-6">

        <!-- Banner de Confirmación si hay una orden recién generada -->
        @if (tiendaService.ordenReciente(); as orden) {
          @if (ordenPendiente()) {
            <div data-testid="banner-orden-pendiente" class="p-5 rounded-3xl bg-amber-50 border-2 border-amber-300 text-amber-950 shadow-sm space-y-2 no-print">
              <div class="flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-amber-500 text-white font-black text-xs flex items-center justify-center">
                  !
                </span>
                <h2 class="text-base sm:text-lg font-black tracking-tight">
                  Pago pendiente de confirmación · Orden #{{ orden.codigoOrden }}
                </h2>
              </div>
              <p class="text-xs text-amber-900 leading-relaxed">
                Tu orden fue registrada en estado pendiente, pero el pago aún no ha sido confirmado por la pasarela. Tus boletas y códigos QR se emitirán automáticamente en cuanto se confirme el pago.
              </p>
            </div>
          } @else {
            <div data-testid="banner-compra-exitosa" class="p-5 rounded-3xl bg-emerald-600 text-white shadow-xl shadow-emerald-600/20 space-y-2 no-print">
              <div class="flex items-center gap-2">
                <span class="w-6 h-6 rounded-full bg-white text-emerald-700 font-black text-xs flex items-center justify-center" aria-hidden="true">
                  <svg class="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                    <path class="tdn-check-draw" d="M5 13l4 4L19 7" />
                  </svg>
                </span>
                <h2 class="text-base sm:text-lg font-black tracking-tight">
                  ¡Compra Exitosa! Orden #{{ orden.codigoOrden }}
                </h2>
              </div>
              <p class="text-xs text-emerald-100 leading-relaxed">
                Tus boletas ya están activadas en el sistema del parque. Puedes mostrarlas directamente desde esta pantalla al llegar a cada atracción.
              </p>
            </div>
          }

          <!-- Factura / Comprobante de Compra Online -->
          <section
            data-testid="factura-compra-online"
            class="p-5 sm:p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-dashed border-slate-300">
              <div>
                <span class="text-[10px] font-black uppercase tracking-widest text-emerald-700 block">
                  Factura / Comprobante de Compra
                </span>
                <h3 class="text-base font-black text-slate-900">
                  Territorio de Niños · Orden #{{ orden.codigoOrden }}
                </h3>
                <p class="text-xs text-slate-500">
                  Titular: <strong class="text-slate-800">{{ orden.clienteNombreCompleto || orden.clienteNombre || 'Cliente Online' }}</strong>
                  @if (orden.clienteDocumento) {
                    <span> · Doc: {{ orden.clienteDocumento }}</span>
                  }
                </p>
              </div>
              <div class="text-left sm:text-right text-xs text-slate-500 space-y-0.5">
                <p>Medio: <strong class="text-slate-800">{{ orden.metodoPago }}</strong></p>
                <p>Fecha: <strong class="text-slate-800">{{ formatearFechaFactura(orden.fechaCompra || orden.fechaVenta) }}</strong></p>
              </div>
            </div>

            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse text-xs">
                <thead>
                  <tr class="border-b border-slate-200 text-[10px] uppercase tracking-wider text-slate-400">
                    <th class="py-2 pr-3 font-bold">Atracción / Menor</th>
                    <th class="py-2 px-2 font-bold">Modalidad</th>
                    <th class="py-2 px-2 font-bold">Ingreso Aprox.</th>
                    <th class="py-2 pl-2 text-right font-bold">Valor</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  @for (t of (orden.tickets || orden.boletas || boletosConQr()); track t.uuidCodigo) {
                    <tr>
                      <td class="py-2.5 pr-3">
                        <span class="font-bold text-slate-900 block">{{ t.atraccionNombre || t.nombreAtraccion }}</span>
                        <span class="text-[11px] text-slate-500">Menor: {{ t.menorNombre || t.nombreMenor }}</span>
                      </td>
                      <td class="py-2.5 px-2 text-slate-700 font-medium">
                        {{ formatearModalidad(t) }}
                      </td>
                      <td class="py-2.5 px-2">
                        <span
                          [attr.data-testid]="'factura-online-ingreso-' + $index"
                          [class]="esIngresoDiferido(t)
                            ? 'bg-amber-100 text-amber-900 border-amber-300 font-extrabold'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold'"
                          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] whitespace-nowrap">
                          {{ esIngresoDiferido(t) ? '⏰ ' : '' }}{{ obtenerIngresoTexto(t) }}
                        </span>
                      </td>
                      <td class="py-2.5 pl-2 text-right font-mono font-bold text-slate-800 whitespace-nowrap">
                        \${{ (t.precioUnitario ?? 0) | number }}
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="4" class="py-4 text-center text-xs text-amber-800 font-semibold">
                        Las boletas y códigos QR aparecerán aquí cuando la pasarela confirme el pago de esta orden.
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>

            @if (tieneBoletosDiferidos()) {
              <div
                data-testid="factura-online-aviso-aforo"
                class="p-3 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">
                ⏰ Aforo completo detectado al momento de la compra: por favor preséntate con tu código QR a la hora aproximada indicada en cada boleta.
              </div>
            }

            <div class="pt-3 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div class="flex flex-wrap gap-4 text-slate-600">
                <span>Subtotal: <strong class="font-mono text-slate-800">\${{ orden.subtotal | number }} COP</strong></span>
                <span>IVA: <strong class="font-mono text-slate-800">\${{ orden.impuestos | number }} COP</strong></span>
              </div>
              <div class="text-sm font-black text-slate-900">
                {{ ordenPendiente() ? 'Total Orden:' : 'Total Pagado:' }}
                <span [class]="ordenPendiente() ? 'text-amber-700 font-mono' : 'text-emerald-700 font-mono'">\${{ (orden.total ?? orden.montoTotal ?? 0) | number }} COP</span>
              </div>
            </div>
          </section>
        }

        <!-- Buscador de Boletas por Documento + Correo o Código de Orden -->
        <div class="p-5 rounded-3xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
          <label for="buscar-doc-input" class="block text-xs font-extrabold uppercase tracking-wider text-slate-700">
            Consultar boletas activas
          </label>
          <div class="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <div class="relative sm:col-span-5">
              <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <input
                id="buscar-doc-input"
                type="text"
                [(ngModel)]="criterioBusqueda"
                (keydown.enter)="buscarBoletos()"
                placeholder="Cédula del adulto"
                class="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600" />
            </div>

            <div class="relative sm:col-span-5">
              <input
                id="buscar-verificacion-input"
                type="text"
                [(ngModel)]="verificacionBusqueda"
                (keydown.enter)="buscarBoletos()"
                placeholder="Correo electrónico o código ORD-..."
                class="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-900 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-emerald-600" />
            </div>

            <button
              type="button"
              (click)="buscarBoletos()"
              [disabled]="buscando() || criterioBusqueda.trim().length < 3 || verificacionBusqueda.trim().length < 3"
              class="sm:col-span-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-emerald-600 text-white font-extrabold text-xs transition-[background-color,transform] duration-150 enabled:active:scale-[0.96] disabled:opacity-50 flex items-center justify-center gap-1.5">
              @if (buscando()) {
                <span class="inline-block w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full motion-safe:animate-spin"></span>
                <span>Buscando...</span>
              } @else {
                <span>Buscar</span>
              }
            </button>
          </div>
          @if (mensajeBusqueda()) {
            <p class="text-xs text-amber-700 font-medium">{{ mensajeBusqueda() }}</p>
          }
        </div>

        <!-- Listado de Boletas con Códigos QR -->
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <h3 class="text-base font-extrabold text-slate-900">
              Boletas disponibles ({{ boletosConQr().length }})
            </h3>
            <div class="flex items-center gap-3">
              @if (boletosConQr().length > 0 || tiendaService.ordenReciente()) {
                <button
                  type="button"
                  data-testid="btn-limpiar-boletos-dispositivo"
                  (click)="limpiarDispositivo()"
                  class="text-xs font-bold text-rose-700 hover:text-rose-900 px-2.5 py-1 rounded-lg hover:bg-rose-50 transition cursor-pointer">
                  Limpiar este dispositivo
                </button>
              }
              @if (boletosConQr().length > 0) {
                <button
                  type="button"
                  (click)="imprimir()"
                  class="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1">
                  <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
                  </svg>
                  <span>Imprimir / PDF</span>
                </button>
              }
            </div>
          </div>

          @if (boletosConQr().length === 0) {
            <div class="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-xs space-y-3">
              <span class="text-4xl">🎟️</span>
              <h4 class="text-base font-extrabold text-slate-800">No se encontraron boletas activas</h4>
              <p class="text-xs text-slate-500 max-w-sm mx-auto">
                Realiza una compra desde el catálogo o busca por tu documento para recuperar tus boletas del día.
              </p>
              <a
                routerLink="/"
                class="inline-block mt-2 px-5 py-2.5 rounded-xl bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-600/20 enabled:active:scale-[0.96]">
                Ir a la Tienda
              </a>
            </div>
          } @else {
            <!-- Tarjetas de Boletos -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
              @for (ticket of boletosConQr(); track ticket.uuidCodigo; let idx = $index) {
                <div
                  [style.--stagger-i]="idx"
                  class="tdn-ticket-in p-5 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between space-y-4 relative overflow-hidden">

                  <!-- Header del Ticket -->
                  <div class="flex items-start justify-between">
                    <div>
                      <span class="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide bg-emerald-50 text-emerald-800 border border-emerald-200 mb-1">
                        {{ ticket.estadoTicket === 'PAGADO' ? 'Listo para ingresar' : ticket.estadoTicket }}
                      </span>
                      <h4 class="text-lg font-black text-slate-900 leading-tight">
                        {{ ticket.atraccionNombre || ticket.nombreAtraccion }}
                      </h4>
                      <p class="text-xs font-semibold text-slate-600 mt-0.5">
                        Menor: <span class="text-emerald-700 font-bold">{{ ticket.menorNombre || ticket.nombreMenor }}</span>
                      </p>
                    </div>

                    <div class="text-right">
                      <span class="text-[10px] uppercase font-bold text-slate-400 block">Modalidad</span>
                      <span class="text-xs font-extrabold text-slate-800">
                        {{ formatearModalidad(ticket) }}
                      </span>
                    </div>
                  </div>
                  <div class="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span class="text-[10px] uppercase font-bold text-slate-400">Ingreso</span>
                    <span
                      data-testid="ticket-online-ingreso"
                      [class]="esIngresoDiferido(ticket)
                        ? 'bg-amber-100 text-amber-900 border-amber-300 font-extrabold'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold'"
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px]">
                      {{ esIngresoDiferido(ticket) ? '⏰ Aprox.: ' : '' }}{{ obtenerIngresoTexto(ticket) }}
                    </span>
                  </div>

                  <!-- Código QR de Alto Contraste para Escáner -->
                  <div class="p-4 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col items-center justify-center space-y-2">
                    @if (ticket.qrDataUrl) {
                      <button
                        type="button"
                        (click)="abrirQrGrande(ticket)"
                        class="p-2 bg-white rounded-xl shadow-xs border border-slate-200/60 hover:scale-105 transition-transform duration-150 cursor-zoom-in"
                        title="Toca para ampliar el QR">
                        <img
                          [src]="ticket.qrDataUrl"
                          [alt]="'Código QR boleta ' + (ticket.codigoCorto || ticket.uuidCodigo)"
                          class="w-44 h-44 object-contain rounded-lg" />
                      </button>
                    } @else {
                      <div class="w-44 h-44 bg-slate-200 rounded-xl animate-pulse flex items-center justify-center text-xs text-slate-400">
                        Generando QR...
                      </div>
                    }

                    <div class="text-center">
                      <span class="text-[11px] font-mono font-bold tracking-widest text-slate-700 block">
                        {{ ticket.codigoCorto || ('TDN-' + ticket.uuidCodigo.substring(0, 8).toUpperCase()) }}
                      </span>
                      <span class="text-[10px] text-slate-400">
                        Toca el QR para ampliar en pantalla completa
                      </span>
                    </div>
                  </div>

                  <!-- Instrucción Operativa para el Padre -->
                  <div class="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span class="flex items-center gap-1">
                      <span>📍</span>
                      <span>Presenta al operario en el acceso</span>
                    </span>

                    <button
                      type="button"
                      (click)="abrirQrGrande(ticket)"
                      class="font-bold text-emerald-700 hover:text-emerald-800">
                      Ver grande ↗
                    </button>
                  </div>

                </div>
              }
            </div>
          }
        </div>

      </main>

      <!-- Modal QR Pantalla Completa para Escaneo Óptico en Molinete/Android -->
      @if (ticketAmpliado()) {
        <div
          animate.leave="op-backdrop-leave"
          class="op-backdrop-enter fixed inset-0 z-50 bg-black/90 flex flex-col items-center justify-center p-4 overscroll-contain"
          (click)="ticketAmpliado.set(null)">

          <div
            animate.leave="op-sheet-leave"
            class="tdn-qr-zoom-in bg-white rounded-[32px] p-6 max-w-sm w-full text-center space-y-4 shadow-2xl"
            (click)="$event.stopPropagation()">

            <div class="flex items-center justify-between pb-2 border-b border-slate-100">
              <div class="text-left">
                <span class="text-xs font-bold text-emerald-600 block">Territorio de Niños</span>
                <h4 class="text-base font-black text-slate-900">{{ ticketAmpliado()?.atraccionNombre || ticketAmpliado()?.nombreAtraccion }}</h4>
              </div>
              <button
                type="button"
                (click)="ticketAmpliado.set(null)"
                class="p-2 text-slate-400 hover:text-slate-700 rounded-full">
                ✕
              </button>
            </div>

            <p class="text-xs font-semibold text-slate-700">
              Niño(a): <strong class="text-slate-900">{{ ticketAmpliado()?.menorNombre || ticketAmpliado()?.nombreMenor }}</strong>
            </p>
            @if (ticketAmpliado(); as tAmp) {
              <div class="flex justify-center">
                <span
                  data-testid="modal-qr-ingreso"
                  [class]="esIngresoDiferido(tAmp)
                    ? 'bg-amber-100 text-amber-900 border-amber-300 font-extrabold'
                    : 'bg-emerald-50 text-emerald-800 border-emerald-200 font-bold'"
                  class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border text-xs">
                  {{ esIngresoDiferido(tAmp) ? '⏰ Ingreso aprox.: ' : 'Ingreso: ' }}{{ obtenerIngresoTexto(tAmp) }}
                </span>
              </div>
            }

            <!-- Imagen QR Gigante en Alto Brillo -->
            <div class="p-4 bg-white rounded-2xl border-2 border-slate-900 flex justify-center">
              <img
                [src]="ticketAmpliado()?.qrDataUrl"
                [alt]="'QR ' + (ticketAmpliado()?.codigoCorto || ticketAmpliado()?.uuidCodigo)"
                class="w-64 h-64 object-contain" />
            </div>

            <p class="font-mono font-black text-base text-slate-900 tracking-wider">
              {{ ticketAmpliado()?.codigoCorto || ('TDN-' + ticketAmpliado()?.uuidCodigo?.substring(0, 8)?.toUpperCase()) }}
            </p>

            <button
              type="button"
              (click)="ticketAmpliado.set(null)"
              class="w-full py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs enabled:active:scale-[0.96]">
              Cerrar
            </button>
          </div>
        </div>
      }

    </div>
  `
})
export class MisBoletosComponent implements OnInit {
  readonly tiendaService = inject(TiendaService);
  private readonly destroyRef = inject(DestroyRef);

  criterioBusqueda = '';
  verificacionBusqueda = '';
  readonly buscando = signal<boolean>(false);
  readonly mensajeBusqueda = signal<string | null>(null);

  readonly boletosConQr = signal<TicketConQr[]>([]);
  readonly ticketAmpliado = signal<TicketConQr | null>(null);

  readonly ordenPendiente = computed<boolean>(() => {
    const orden = this.tiendaService.ordenReciente();
    if (!orden) return false;
    const estado = (orden.estadoVenta || '').toUpperCase();
    if (estado === 'PENDIENTE') return true;
    const boletasOrden = orden.tickets || orden.boletas || [];
    return boletasOrden.length === 0 && this.boletosConQr().length === 0;
  });

  readonly tieneBoletosDiferidos = computed<boolean>(() => {
    const orden = this.tiendaService.ordenReciente();
    const lista = orden?.tickets || orden?.boletas || this.boletosConQr();
    return (lista || []).some((t) => this.esIngresoDiferido(t));
  });

  esIngresoDiferido(ticket: Partial<TicketOnline> | null | undefined): boolean {
    return esIngresoDiferidoUtil(ticket);
  }

  obtenerIngresoTexto(ticket: Partial<TicketOnline> | null | undefined): string {
    return obtenerIngresoTextoUtil(ticket);
  }

  formatearModalidad(ticket: Partial<TicketOnline> | null | undefined): string {
    if (!ticket) return '-';
    const texto = ticket.modalidadTexto?.trim();
    if (texto && /\b(min|ca[ií]da|intento)/i.test(texto)) {
      return texto;
    }
    if (ticket.tipoTarifa === 'TIEMPO' || ticket.tipoTarifa === 'MINUTO_BASE') {
      const minutos = ticket.duracionMinutos || (texto && /^\d+$/.test(texto) ? texto : '15');
      return `${minutos} min`;
    }
    const intentos = ticket.intentosTotales || (texto && /^\d+$/.test(texto) ? texto : '3');
    return `${intentos} caídas`;
  }

  formatearFechaFactura(fecha?: Date | string | null): string {
    if (!fecha) return new Date().toLocaleString('es-CO');
    const d = typeof fecha === 'string' || typeof fecha === 'number' ? new Date(fecha) : fecha;
    return isNaN(d.getTime()) ? String(fecha) : d.toLocaleString('es-CO');
  }

  ngOnInit(): void {
    // Si hay boletos locales en el signal del servicio, generamos sus QRs
    this.cargarQrs(this.tiendaService.boletosLocales());
  }

  buscarBoletos(): void {
    const doc = this.criterioBusqueda.trim();
    const verif = this.verificacionBusqueda.trim();
    if (doc.length < 3 || verif.length < 3) return;

    this.buscando.set(true);
    this.mensajeBusqueda.set(null);

    this.tiendaService
      .consultarBoletos(doc, verif)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
      next: (boletos) => {
        this.buscando.set(false);
        if (!boletos || boletos.length === 0) {
          this.mensajeBusqueda.set('No se encontraron boletas activas que coincidan con el documento y correo/orden ingresados.');
        } else {
          if (this.tiendaService.ordenReciente()?.clienteDocumento !== doc) {
            this.tiendaService.ordenReciente.set(null);
          }
          this.cargarQrs(boletos);
        }
      },
      error: (err) => {
        this.buscando.set(false);
        this.mensajeBusqueda.set(
          err.error?.detalles || err.error?.mensaje || 'Error al buscar boletas.'
        );
      }
    });
  }

  private async cargarQrs(boletos: TicketOnline[]): Promise<void> {
    if (!boletos || boletos.length === 0) {
      this.boletosConQr.set([]);
      return;
    }

    // Mostrar inmediatamente los boletos en la UI sin bloquear
    this.boletosConQr.set(boletos.map((t) => ({ ...t })));

    const conQr: TicketConQr[] = await Promise.all(
      boletos.map(async (t) => {
        try {
          const qrDataUrl = await QRCode.toDataURL(t.uuidCodigo, {
            width: 300,
            margin: 1,
            color: {
              dark: '#0f172a',
              light: '#ffffff'
            }
          });
          return { ...t, qrDataUrl };
        } catch {
          return { ...t, qrDataUrl: undefined };
        }
      })
    );

    this.boletosConQr.set(conQr);
  }

  abrirQrGrande(ticket: TicketConQr): void {
    this.ticketAmpliado.set(ticket);
  }

  imprimir(): void {
    if (typeof window !== 'undefined') {
      window.print();
    }
  }

  limpiarDispositivo(): void {
    this.tiendaService.limpiarBoletosLocales();
    this.boletosConQr.set([]);
    this.ticketAmpliado.set(null);
    this.mensajeBusqueda.set(null);
  }
}
