import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Input,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  PaqueteAlquiler,
  ReservaAlquilerResponse,
  TiendaConfigPublica
} from '../../../../core/models/tienda.model';
import { TiendaService } from '../../../../core/services/tienda.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { resolverImagenAtraccion } from '../../../../core/utils/imagenes-parque.util';
import { DialogA11yDirective } from '../../../../shared/directives/dialog-a11y.directive';
import { RevealOnScrollDirective } from '../../../../shared/directives/reveal-on-scroll.directive';
import { FlipIndicatorDirective } from '../../../../shared/directives/flip-indicator.directive';
import { NumericPulseDirective } from '../../../../shared/directives/numeric-pulse.directive';
import {
  AlquilerReservaModalComponent,
  ItemSeleccionadoFiesta
} from '../alquiler-reserva-modal/alquiler-reserva-modal.component';

type FiltroAlquiler = 'TODOS' | 'INFLABLES' | 'MECANICOS' | 'MODULAR_CAMA' | 'BAJO_COTIZACION';

@Component({
  selector: 'app-tienda-alquiler-fiestas',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    FormsModule,
    DialogA11yDirective,
    RevealOnScrollDirective,
    FlipIndicatorDirective,
    NumericPulseDirective,
    AlquilerReservaModalComponent
  ],
  template: `
    <section id="alquiler-fiestas" class="scroll-mt-24 bg-[#E6F0FF] border-y-2 border-[#102542] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div class="mx-auto max-w-[1360px]">

        <div
          appRevealOnScroll
          revealVariant="clean"
          class="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
          <div>
            <p class="text-xs font-extrabold uppercase tracking-wider text-[#B83118]">Llevamos la feria a tu evento</p>
            <h2 class="mt-1 font-display text-[32px] font-bold leading-tight text-[#102542] sm:text-5xl">
              Alquiler para Fiestas
            </h2>
            <p class="mt-3 max-w-2xl text-sm leading-relaxed text-[#435773]">
              Arma tu paquete de inflables y atracciones mecánicas en el Quindío, elige tu fecha y reserva en línea con pago total o anticipo del {{ configPublica.porcentajeAnticipoAlquiler }}%.
            </p>
          </div>

          <button
            type="button"
            (click)="abrirConsultaModal()"
            class="tdn-btn-tactile inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl bg-white hover:bg-[#FFD23F] px-5 py-2.5 text-xs font-extrabold text-[#102542]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
            </svg>
            <span>Consultar mi reserva</span>
          </button>
        </div>

        <!-- 3 Stickers de Beneficios Incluidos -->
        <div class="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div appRevealOnScroll revealVariant="clean" [revealDelay]="0" class="flex items-center gap-3 rounded-2xl border-2 border-[#102542] bg-white p-4 shadow-[0_4px_0_#102542]">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#102542] bg-[#FFD23F] text-[#102542] font-display font-bold text-sm">4h</span>
            <div class="text-xs">
              <p class="font-extrabold text-[#102542]">4 horas de servicio</p>
              <p class="text-[#435773]">Opción de sumar horas extra al reservar</p>
            </div>
          </div>
          <div appRevealOnScroll revealVariant="clean" [revealDelay]="80" class="flex items-center gap-3 rounded-2xl border-2 border-[#102542] bg-white p-4 shadow-[0_4px_0_#102542]">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#102542] bg-[#0F4C97] text-white font-display font-bold text-sm">1+</span>
            <div class="text-xs">
              <p class="font-extrabold text-[#102542]">1 operario incluido</p>
              <p class="text-[#435773]">Instalación y supervisión en todo el evento</p>
            </div>
          </div>
          <div appRevealOnScroll revealVariant="clean" [revealDelay]="160" class="flex items-center gap-3 rounded-2xl border-2 border-[#102542] bg-white p-4 shadow-[0_4px_0_#102542]">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl border-2 border-[#102542] bg-[#0E7A56] text-white font-display font-bold text-sm" aria-hidden="true">✓</span>
            <div class="text-xs">
              <p class="font-extrabold text-[#102542]">Transporte en Armenia gratis</p>
              <p class="text-[#435773]">Otros municipios del Quindío bajo cotización</p>
            </div>
          </div>
        </div>

        <!-- Filtros de Categoría -->
        <div
          [appFlipIndicator]="filtroActivo()"
          class="mt-7 flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap scrollbar-none" role="group" aria-label="Filtrar paquetes de alquiler">
          @for (f of filtros; track f.id) {
            <button
              type="button"
              (click)="filtroActivo.set(f.id)"
              [attr.aria-pressed]="filtroActivo() === f.id"
              [class]="filtroActivo() === f.id
                ? 'bg-[#0F4C97] text-white border-[#102542]'
                : 'bg-white text-[#102542] border-[#102542]/25 hover:border-[#102542]'"
              class="min-h-[44px] px-4 py-2 rounded-xl border-2 text-xs font-extrabold shrink-0 transition-colors">
              {{ f.label }}
            </button>
          }
        </div>

        <!-- Estados: Carga, Error, Contenido y Vacío -->
        @if (cargando && paquetes.length === 0) {
          <div role="status" class="mt-8 rounded-2xl border-2 border-[#102542]/20 bg-white p-8 text-center text-sm font-bold text-[#435773]">
            Cargando catálogo de alquiler para fiestas…
          </div>
        } @else if (tiendaService.errorAlquileres() && paquetes.length === 0) {
          <div role="alert" class="mt-8 flex flex-col items-center justify-between gap-4 rounded-2xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-6 text-center sm:flex-row sm:text-left">
            <div>
              <p class="font-display text-lg font-bold text-[#B91C1C]">No pudimos cargar los paquetes de fiestas</p>
              <p class="mt-1 text-xs font-semibold text-[#B91C1C]">{{ tiendaService.errorAlquileres() }}</p>
            </div>
            <button
              type="button"
              (click)="reintentarCarga()"
              class="tdn-btn-tactile min-h-[44px] shrink-0 rounded-xl bg-[#0F4C97] px-5 py-2.5 text-xs font-extrabold text-white">
              Reintentar
            </button>
          </div>
        } @else {
          <div class="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            @for (paq of paquetesFiltrados(); track paq.id; let idx = $index) {
              <article
                appRevealOnScroll
                revealVariant="ticket"
                [revealDelay]="(idx % 3) * 85"
                class="tdn-card-ticket tdn-card-interactive flex flex-col justify-between overflow-hidden rounded-[24px] bg-white">
                <div>
                  <div class="tdn-reveal-media relative aspect-[16/10] w-full overflow-hidden bg-[#0C3A75] outline outline-1 -outline-offset-1 outline-black/10">
                    @if (obtenerImagen(paq); as imgUrl) {
                      <img
                        [src]="imgUrl"
                        [alt]="paq.nombre"
                        width="640"
                        height="400"
                        loading="lazy"
                        decoding="async"
                        class="h-full w-full object-cover object-center" />
                    } @else {
                      <div class="flex h-full w-full flex-col items-center justify-center bg-[#0F4C97] text-white p-4 text-center">
                        <span class="font-display text-lg font-bold">{{ paq.nombre }}</span>
                        <span class="mt-1 text-xs text-[#CBE0FF]">Disponible para eventos en el Quindío</span>
                      </div>
                    }

                    @if (paq.etiquetaEspecial) {
                      <span class="absolute top-3 left-3 rounded-lg border-2 border-[#102542] bg-[#FFD23F] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#102542]">
                        {{ paq.etiquetaEspecial }}
                      </span>
                    }
                    <span class="absolute bottom-3 right-3 rounded-lg border-2 border-[#102542] bg-white px-3 py-1 text-xs font-black text-[#102542] tabular-nums">
                      @if (paq.bajoCotizacion || paq.precio == null) {
                        Por cotizar
                      } @else {
                        \${{ paq.precio | number }}
                      }
                    </span>
                  </div>

                  <div class="p-4 sm:p-5">
                    <h3 class="font-display text-xl font-bold text-[#102542]">{{ paq.nombre }}</h3>
                    <p class="mt-1.5 text-sm leading-relaxed text-[#435773]">
                      {{ paq.descripcion || 'Incluye 4 horas de servicio, 1 operario y transporte en Armenia.' }}
                    </p>
                    <p class="mt-2.5 text-xs font-extrabold text-[#0B6647]">
                      {{ paq.horasIncluidas }}h servicio · {{ paq.operariosIncluidos }} operario · {{ paq.incluyeTransporteArmenia ? 'Transporte Armenia gratis' : 'Según destino' }}
                    </p>
                    @if (!paq.bajoCotizacion && paq.precioHoraAdicional) {
                      <p data-testid="card-precio-hora-extra" class="mt-1 text-xs font-bold text-[#0F4C97] tabular-nums">
                        +\${{ paq.precioHoraAdicional | number }}/h extra
                      </p>
                    }
                  </div>
                </div>

                <div class="tdn-ticket-perforation bg-[#FFF9EE] px-4 py-4 sm:px-5" style="--notch-bg: #E6F0FF;">
                  @if (cantidadSeleccionada(paq.id) > 0) {
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-1.5">
                        <button
                          type="button"
                          (click)="ajustarCantidad(paq.id, -1)"
                          class="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#102542] bg-white text-[#102542] font-black hover:bg-[#FFD23F]"
                          aria-label="Disminuir cantidad">
                          -
                        </button>
                        <span
                          [appNumericPulse]="cantidadSeleccionada(paq.id)"
                          class="inline-block min-w-8 text-center font-display text-lg font-bold text-[#102542] tabular-nums">
                          {{ cantidadSeleccionada(paq.id) }}
                        </span>
                        <button
                          type="button"
                          (click)="ajustarCantidad(paq.id, 1)"
                          [disabled]="cantidadSeleccionada(paq.id) >= 5"
                          class="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#102542] bg-[#0F4C97] text-white font-black hover:bg-[#0C3A75] disabled:opacity-40"
                          aria-label="Aumentar cantidad">
                          +
                        </button>
                      </div>
                      <span class="rounded-lg bg-[#E3F6EE] px-3 py-1.5 text-xs font-extrabold text-[#0B6647]">
                        En tu fiesta
                      </span>
                    </div>
                  } @else {
                    <button
                      type="button"
                      (click)="ajustarCantidad(paq.id, 1)"
                      class="tdn-btn-tactile w-full min-h-[46px] rounded-xl bg-[#FFD23F] hover:bg-[#F5BE18] text-[#102542] text-xs font-extrabold">
                      Agregar a mi fiesta
                    </button>
                  }
                </div>
              </article>
            } @empty {
              <div class="tdn-card-ticket col-span-full rounded-[24px] bg-white p-8 text-center space-y-3">
                <p class="font-display text-xl font-bold text-[#102542]">No hay paquetes en esta categoría</p>
                <p class="text-sm text-[#435773] max-w-md mx-auto">
                  Prueba otro filtro o revisa todos los paquetes disponibles para fiestas infantiles.
                </p>
                <button
                  type="button"
                  (click)="filtroActivo.set('TODOS')"
                  class="tdn-btn-tactile min-h-[44px] rounded-xl bg-[#FFD23F] px-5 py-2.5 text-xs font-extrabold text-[#102542]">
                  Ver todos los paquetes
                </button>
              </div>
            }
          </div>
        }

        <!-- Resumen de Fiesta Seleccionada -->
        @if (itemsSeleccionados().length > 0) {
          <div class="tdn-card-ticket mt-8 rounded-[24px] bg-[#0C3A75] p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p class="text-xs font-extrabold uppercase tracking-wider text-[#FFD23F]">
                Tu Paquete de Fiesta ({{ totalUnidadesSeleccionadas() }} {{ totalUnidadesSeleccionadas() === 1 ? 'atracción' : 'atracciones' }})
              </p>
              <p
                [appNumericPulse]="totalEstimadoSeleccionado()"
                class="mt-1 font-display text-2xl sm:text-3xl font-bold tabular-nums">
                @if (totalEstimadoSeleccionado() > 0) {
                  \${{ totalEstimadoSeleccionado() | number }} COP
                  @if (hayItemsBajoCotizacion()) {
                    <span class="text-xs font-bold text-[#FFD23F] ml-1">+ ítems por cotizar</span>
                  }
                } @else {
                  Solicitud Bajo Cotización
                }
              </p>
              <p class="text-xs text-[#CBE0FF] mt-1">
                @if (totalEstimadoSeleccionado() > 0) {
                  Puedes reservar hoy con un anticipo del {{ configPublica.porcentajeAnticipoAlquiler }}% (\${{ anticipoEstimado() | number }} COP) o pago total.
                } @else {
                  Envía tu solicitud sin pago inmediato y recibe tu cotización formal por correo.
                }
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-3">
              <button
                type="button"
                (click)="limpiarSeleccion()"
                class="min-h-[46px] rounded-xl border-2 border-[#CBE0FF] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#0F4C97]">
                Vaciar selección
              </button>
              <button
                type="button"
                (click)="abrirReservaModal()"
                class="tdn-btn-tactile min-h-[48px] rounded-xl bg-[#FFD23F] hover:bg-[#F5BE18] px-6 py-3 text-xs sm:text-sm font-extrabold text-[#102542]">
                {{ totalEstimadoSeleccionado() > 0 ? 'Reservar y pagar en línea' : 'Solicitar cotización' }}
              </button>
            </div>
          </div>
        }

      </div>
    </section>

    @if (modalReservaAbierto()) {
      <app-alquiler-reserva-modal
        [items]="itemsSeleccionados()"
        [configPublica]="configPublica"
        (cerrar)="modalReservaAbierto.set(false)"
        (reservaCompletada)="onReservaCompletada()" />
    }

    <!-- Modal Consultar Mi Reserva (Accesible con Escape, labels y focus trap) -->
    @if (modalConsultaAbierto()) {
      <div
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#102542]/70 overscroll-contain op-backdrop-enter"
        (click)="modalConsultaAbierto.set(false)">
        <div
          appDialogA11y
          (escapeClose)="modalConsultaAbierto.set(false)"
          role="dialog"
          aria-modal="true"
          aria-labelledby="consulta-reserva-titulo"
          class="tdn-card-ticket w-full max-w-md rounded-3xl bg-[#FFF9EE] p-6 space-y-4 max-h-[90dvh] overflow-y-auto overscroll-contain op-sheet-enter"
          (click)="$event.stopPropagation()">
          <div class="flex items-center justify-between gap-3">
            <h3 id="consulta-reserva-titulo" class="font-display text-xl font-bold text-[#102542]">Consultar Reserva de Fiesta</h3>
            <button
              type="button"
              (click)="modalConsultaAbierto.set(false)"
              aria-label="Cerrar consulta de reserva"
              class="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#102542] bg-white text-[#102542] hover:bg-[#FFD23F]">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div class="space-y-3 text-xs">
            <div>
              <label for="consulta-codigo-input" class="block font-bold text-[#102542] mb-1">Código de reserva</label>
              <input
                id="consulta-codigo-input"
                type="text"
                [ngModel]="consultaCodigo()"
                (ngModelChange)="consultaCodigo.set($event)"
                placeholder="ALQ-20261126-ABCD"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm uppercase" />
            </div>
            <div>
              <label for="consulta-doc-input" class="block font-bold text-[#102542] mb-1">Documento del titular</label>
              <input
                id="consulta-doc-input"
                type="text"
                inputmode="numeric"
                [ngModel]="consultaDocumento()"
                (ngModelChange)="consultaDocumento.set($event)"
                placeholder="Número de documento"
                class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
            </div>
            <button
              type="button"
              (click)="buscarReserva()"
              [disabled]="consultando()"
              class="tdn-btn-tactile w-full min-h-[46px] rounded-xl bg-[#0F4C97] hover:bg-[#0C3A75] text-white font-extrabold text-xs disabled:opacity-50">
              {{ consultando() ? 'Buscando…' : 'Buscar reserva' }}
            </button>
          </div>

          @if (consultaError()) {
            <p role="alert" class="rounded-xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C] font-bold">
              {{ consultaError() }}
            </p>
          }

          @if (reservaEncontrada(); as r) {
            <div role="status" class="rounded-2xl border-2 border-[#102542] bg-white p-4 space-y-2 text-xs text-[#102542]">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="font-extrabold text-[#0F4C97]">{{ r.codigoReserva }}</span>
                <span class="rounded-lg border border-[#102542] bg-[#FFD23F] px-2.5 py-0.5 text-[11px] font-extrabold text-[#102542]">{{ r.estado }}</span>
              </div>
              @if (r.montoPagado === 0 && r.modalidadPago !== 'POR_COTIZAR') {
                <p data-testid="badge-pago-pendiente-consulta" class="rounded-lg border border-[#8A4B00]/40 bg-[#FFF3D1] px-2.5 py-1.5 text-[11px] font-extrabold text-[#8A4B00]">
                  Pago pendiente de confirmación
                </p>
              }
              <p><strong>Evento:</strong> {{ r.fechaEvento }} · {{ r.horaInicio }} ({{ 4 + (r.horasAdicionales || 0) }}h · {{ r.municipio }})</p>
              <p><strong>Dirección:</strong> {{ r.direccionEvento }}</p>
              @if ((r.costoHorasAdicionales || 0) > 0) {
                <p class="tabular-nums"><strong>Subtotal base (4h):</strong> \${{ (r.subtotalBase ?? r.totalEstimado) | number }} COP</p>
                <p class="tabular-nums"><strong>Horas adicionales (+{{ r.horasAdicionales }}h):</strong> \${{ r.costoHorasAdicionales | number }} COP</p>
              }
              <p class="tabular-nums"><strong>Total estimado:</strong> \${{ r.totalEstimado | number }} COP</p>
              <p class="tabular-nums"><strong>Pagado:</strong> \${{ r.montoPagado | number }} COP · <strong>Saldo:</strong> \${{ r.saldoPendiente | number }} COP</p>
            </div>
          }
        </div>
      </div>
    }
  `
})
export class TiendaAlquilerFiestasComponent {
  readonly tiendaService = inject(TiendaService);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly _paquetes = signal<PaqueteAlquiler[]>([]);
  private readonly _configPublica = signal<TiendaConfigPublica | null>(null);

  @Input()
  set paquetes(val: PaqueteAlquiler[]) {
    this._paquetes.set(val || []);
  }
  get paquetes(): PaqueteAlquiler[] {
    return this._paquetes();
  }

  @Input() cargando = false;

  @Input()
  set configPublica(val: TiendaConfigPublica) {
    this._configPublica.set(val);
  }
  get configPublica(): TiendaConfigPublica {
    return this._configPublica()!;
  }

  readonly filtroActivo = signal<FiltroAlquiler>('TODOS');
  readonly cantidades = signal<Record<number, number>>({});
  readonly modalReservaAbierto = signal<boolean>(false);

  readonly modalConsultaAbierto = signal<boolean>(false);
  readonly consultaCodigo = signal<string>('');
  readonly consultaDocumento = signal<string>('');
  readonly consultando = signal<boolean>(false);
  readonly consultaError = signal<string | null>(null);
  readonly reservaEncontrada = signal<ReservaAlquilerResponse | null>(null);

  readonly filtros: { id: FiltroAlquiler; label: string }[] = [
    { id: 'TODOS', label: 'Todos los paquetes' },
    { id: 'INFLABLES', label: 'Inflables' },
    { id: 'MECANICOS', label: 'Mecánicos y Retos' },
    { id: 'MODULAR_CAMA', label: 'Piscina y Cama Elástica' },
    { id: 'BAJO_COTIZACION', label: 'Bajo Cotización' }
  ];

  readonly paquetesFiltrados = computed(() => {
    const f = this.filtroActivo();
    const list = this._paquetes();
    switch (f) {
      case 'INFLABLES':
        return list.filter((p) => p.categoria.startsWith('INFLABLE_'));
      case 'MECANICOS':
        return list.filter((p) => p.categoria === 'MECANICO_RETO');
      case 'MODULAR_CAMA':
        return list.filter((p) => p.categoria === 'MODULAR' || p.categoria === 'CAMA_ELASTICA');
      case 'BAJO_COTIZACION':
        return list.filter((p) => p.bajoCotizacion || p.categoria === 'ATRACCION_ESPECIAL');
      default:
        return list;
    }
  });

  readonly itemsSeleccionados = computed<ItemSeleccionadoFiesta[]>(() => {
    const map = this.cantidades();
    return this._paquetes()
      .filter((p) => (map[p.id] || 0) > 0)
      .map((paquete) => ({ paquete, cantidad: map[paquete.id] }));
  });

  readonly totalUnidadesSeleccionadas = computed(() =>
    this.itemsSeleccionados().reduce((acc, it) => acc + it.cantidad, 0)
  );

  readonly totalEstimadoSeleccionado = computed(() =>
    this.itemsSeleccionados().reduce((acc, it) => {
      if (it.paquete.bajoCotizacion || it.paquete.precio == null) return acc;
      return acc + Number(it.paquete.precio) * it.cantidad;
    }, 0)
  );

  readonly hayItemsBajoCotizacion = computed(() =>
    this.itemsSeleccionados().some((it) => it.paquete.bajoCotizacion || it.paquete.precio == null)
  );

  readonly anticipoEstimado = computed(() => {
    const pct = this._configPublica()?.porcentajeAnticipoAlquiler || 50;
    return Math.round((this.totalEstimadoSeleccionado() * pct) / 100);
  });

  reintentarCarga(): void {
    this.tiendaService
      .obtenerCatalogoAlquileres()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        error: (err) => {
          this.notificationService.error(
            err?.error?.detalles || err?.error?.mensaje || 'No se pudo cargar el catálogo de alquileres.'
          );
        }
      });
  }

  obtenerImagen(paq: PaqueteAlquiler): string | null {
    return resolverImagenAtraccion(paq.nombre, paq.imagenUrl);
  }

  cantidadSeleccionada(paqueteId: number): number {
    return this.cantidades()[paqueteId] || 0;
  }

  ajustarCantidad(paqueteId: number, delta: number): void {
    this.cantidades.update((curr) => {
      const next = Math.max(0, Math.min(5, (curr[paqueteId] || 0) + delta));
      const copia = { ...curr };
      if (next === 0) {
        delete copia[paqueteId];
      } else {
        copia[paqueteId] = next;
      }
      return copia;
    });
  }

  limpiarSeleccion(): void {
    this.cantidades.set({});
  }

  abrirReservaModal(): void {
    if (this.itemsSeleccionados().length > 0) {
      this.modalReservaAbierto.set(true);
    }
  }

  onReservaCompletada(): void {
    this.cantidades.set({});
  }

  abrirConsultaModal(): void {
    this.consultaError.set(null);
    this.reservaEncontrada.set(null);
    this.modalConsultaAbierto.set(true);
  }

  buscarReserva(): void {
    if (!this.consultaCodigo().trim() || !this.consultaDocumento().trim()) {
      this.consultaError.set('Ingresa el código de reserva y el documento.');
      return;
    }
    this.consultando.set(true);
    this.consultaError.set(null);
    this.reservaEncontrada.set(null);

    this.tiendaService
      .consultarReservaAlquiler(this.consultaCodigo(), this.consultaDocumento())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.consultando.set(false);
          this.reservaEncontrada.set(res);
        },
        error: (err) => {
          this.consultando.set(false);
          this.consultaError.set(
            err.error?.detalles || err.error?.mensaje || 'No encontramos una reserva con esos datos.'
          );
        }
      });
  }
}
