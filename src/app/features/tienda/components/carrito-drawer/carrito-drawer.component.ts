import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  Output,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TiendaService } from '../../../../core/services/tienda.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { calcularPrecioDesde } from '../../../../core/utils/tienda.util';
import {
  CompraOnlineRequest,
  CatalogoAtraccionOnline,
  ItemCarritoOnline,
  ItemCompraOnlineDTO
} from '../../../../core/models/tienda.model';
import { DialogA11yDirective } from '../../../../shared/directives/dialog-a11y.directive';
import { NumericPulseDirective } from '../../../../shared/directives/numeric-pulse.directive';
import {
  PasarelaModalComponent,
  ResultadoPagoSimulado
} from '../pasarela-modal/pasarela-modal.component';

@Component({
  selector: 'app-carrito-drawer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, DialogA11yDirective, NumericPulseDirective, PasarelaModalComponent],
  template: `
    <!-- Overlay Backdrop -->
    <div
      class="fixed inset-0 z-50 bg-[#102542]/70 flex justify-end overscroll-contain op-backdrop-enter"
      (click)="cerrar()">

      <!-- Drawer Panel Boletera -->
      <div
        appDialogA11y
        [canClose]="!guardandoCompra()"
        (escapeClose)="cerrar()"
        class="w-full max-w-md bg-[#FFF9EE] h-[100dvh] shadow-2xl flex flex-col overscroll-contain relative border-l-2 border-[#102542] op-drawer-enter"
        (click)="$event.stopPropagation()"
        role="dialog"
        aria-modal="true"
        aria-labelledby="boletera-drawer-titulo">

        <!-- Header -->
        <div class="px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] pb-4 sm:p-5 border-b-2 border-[#102542] flex items-center justify-between bg-white shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-10 h-10 shrink-0 rounded-xl border-2 border-[#102542] bg-[#FFD23F] text-[#102542] flex items-center justify-center font-bold" aria-hidden="true">
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
            <div class="min-w-0">
              <h2 id="boletera-drawer-titulo" class="font-display text-xl font-bold text-[#102542] tracking-tight truncate">Tu Boletera</h2>
              <span class="text-xs text-[#435773] font-bold tabular-nums">
                {{ tiendaService.totalItems() }} {{ tiendaService.totalItems() === 1 ? 'boleta seleccionada' : 'boletas seleccionadas' }}
              </span>
            </div>
          </div>

          <button
            type="button"
            (click)="cerrar()"
            [disabled]="guardandoCompra()"
            class="h-11 w-11 shrink-0 grid place-items-center text-[#102542] rounded-xl border-2 border-[#102542] bg-white hover:bg-[#FFD23F] disabled:opacity-40"
            aria-label="Cerrar Tu Boletera">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Contenido desplazable -->
        <div class="flex-1 overflow-y-auto px-4 py-4 sm:p-5 space-y-5 overscroll-contain">

          <!-- Boletera Vacía -->
          @if (tiendaService.carrito().length === 0) {
            <div class="py-12 text-center space-y-3">
              <div class="w-16 h-16 rounded-2xl border-2 border-[#102542] bg-[#E6F0FF] text-[#0F4C97] flex items-center justify-center mx-auto" aria-hidden="true">
                <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h3 class="font-display text-lg font-bold text-[#102542]">Tu boletera está vacía</h3>
              <p class="text-xs text-[#435773] max-w-xs mx-auto leading-relaxed">
                Elige atracciones en el mapa del parque para generar tus boletas con código QR e ingresar directo.
              </p>
              <button
                type="button"
                (click)="cerrar()"
                class="tdn-btn-tactile mt-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFD23F] text-[#102542] text-xs font-extrabold">
                Ver atracciones disponibles
              </button>
            </div>
          } @else {

            <!-- Lista de Boletas -->
            <div class="space-y-3">
              <div class="flex items-center justify-between">
                <span class="text-xs font-extrabold uppercase tracking-wider text-[#435773]">Boletas a emitir</span>
                <button
                  type="button"
                  (click)="tiendaService.limpiarCarrito()"
                  class="min-h-[40px] px-2 -mr-2 inline-flex items-center text-xs font-extrabold text-[#B91C1C] hover:underline">
                  Vaciar boletera
                </button>
              </div>

              @for (item of tiendaService.carrito(); track item.id) {
                <div class="p-3.5 rounded-2xl border-2 border-[#102542] bg-white shadow-[0_3px_0_#102542] space-y-2.5">
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <h4 class="font-display text-base font-bold text-[#102542] truncate">{{ item.nombreAtraccion }}</h4>
                      <p class="text-xs font-semibold text-[#435773] mt-0.5">
                        {{ item.tipoTarifa === 'TIEMPO' ? (item.duracionMinutos + ' minutos de juego') : (item.intentos + ' caídas / intentos') }}
                      </p>
                      @if (item.ingresoTexto && item.ingresoTexto.toUpperCase() !== 'AHORA') {
                        <p class="inline-flex items-center gap-1 px-2 py-0.5 mt-1 rounded-md bg-[#FFF3D1] text-[#8A4B00] border border-[#8A4B00]/30 text-[11px] font-extrabold">
                          Ingreso aprox.: {{ item.ingresoTexto }}
                        </p>
                      }
                    </div>

                    <button
                      type="button"
                      (click)="tiendaService.eliminarDelCarrito(item.id)"
                      class="h-10 w-10 shrink-0 grid place-items-center text-[#435773] hover:text-[#B91C1C] rounded-xl border border-[#102542]/20 hover:bg-[#FEF2F2]"
                      aria-label="Eliminar boleta"
                      title="Eliminar boleta">
                      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>

                  <!-- Datos obligatorios del menor -->
                  <div class="grid grid-cols-12 gap-2 bg-[#F5ECDA] p-2.5 rounded-xl border border-[#102542]/15">
                    <div class="col-span-8">
                      <label [for]="'menor-nombre-' + item.id" class="block text-xs font-bold text-[#102542] mb-1">
                        Nombre del menor <span class="text-[#B91C1C]">*</span>
                      </label>
                      <input
                        [id]="'menor-nombre-' + item.id"
                        type="text"
                        [attr.aria-invalid]="intentoEnvio() && (item.nombreMenor || '').trim().length < 2"
                        [ngModel]="item.nombreMenor"
                        (ngModelChange)="actualizarNombreMenor(item.id, $event)"
                        placeholder="Ej. Sofía Martínez"
                        class="w-full min-h-[44px] px-3 py-2 rounded-lg border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-xs" />
                    </div>
                    <div class="col-span-4">
                      <label [for]="'menor-edad-' + item.id" class="block text-xs font-bold text-[#102542] mb-1">
                        Edad <span class="text-[#B91C1C]">*</span>
                      </label>
                      <input
                        [id]="'menor-edad-' + item.id"
                        type="number"
                        inputmode="numeric"
                        [min]="rangoEdadItem(item.atraccionId).min"
                        [max]="rangoEdadItem(item.atraccionId).max"
                        [attr.aria-invalid]="intentoEnvio() && !edadMenorValida(item)"
                        [ngModel]="item.edadMenor >= 0 ? item.edadMenor : null"
                        (ngModelChange)="actualizarEdadMenor(item.id, $event)"
                        placeholder="Años"
                        class="w-full min-h-[44px] px-2.5 py-2 rounded-lg border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-xs tabular-nums" />
                    </div>
                    @if (!itemMenorValido(item)) {
                      <p class="col-span-12 text-xs font-bold text-[#8A4B00]">
                        Ingresa el nombre del menor y una edad entre {{ rangoEdadItem(item.atraccionId).min }} y {{ rangoEdadItem(item.atraccionId).max }} años.
                      </p>
                    }
                  </div>

                  <div class="pt-2 border-t border-[#102542]/10 flex items-center justify-between text-xs">
                    <div class="flex items-center gap-1.5">
                      <button
                        type="button"
                        (click)="tiendaService.actualizarCantidad(item.id, -1)"
                        aria-label="Restar una boleta"
                        class="w-10 h-10 rounded-xl border-2 border-[#102542] bg-white text-[#102542] font-black text-base flex items-center justify-center hover:bg-[#FFD23F]">
                        -
                      </button>
                      <span class="w-7 text-center font-display font-bold text-sm text-[#102542] tabular-nums">{{ item.cantidad }}</span>
                      <button
                        type="button"
                        (click)="tiendaService.actualizarCantidad(item.id, 1)"
                        [disabled]="item.cantidad >= 10"
                        aria-label="Sumar una boleta"
                        class="w-10 h-10 rounded-xl border-2 border-[#102542] bg-[#0F4C97] text-white font-black text-base flex items-center justify-center hover:bg-[#0C3A75] disabled:opacity-40">
                        +
                      </button>
                    </div>

                    <span class="font-display font-bold text-[#102542] text-base tabular-nums">
                      \${{ item.subtotal | number }} COP
                    </span>
                  </div>
                </div>
              }
            </div>

            <!-- Sugerencias de Venta Cruzada -->
            @if (atraccionesSugeridas().length > 0) {
              <div class="p-3.5 rounded-2xl bg-[#FFF3D1] border-2 border-[#102542]/25 space-y-2">
                <p class="text-[#102542] font-extrabold text-xs">
                  Otras atracciones recomendadas hoy:
                </p>
                <div class="space-y-1.5">
                  @for (sug of atraccionesSugeridas(); track sug.id) {
                    <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-white border border-[#102542]/20 text-xs">
                      <div class="truncate min-w-0">
                        <span class="font-extrabold text-[#102542] block truncate">{{ sug.nombre }}</span>
                        <span class="text-xs text-[#435773] font-semibold tabular-nums">Desde \${{ calcularPrecioDesde(sug) | number }} COP</span>
                      </div>
                      <button
                        type="button"
                        (click)="configurarAtraccion.emit(sug)"
                        class="tdn-btn-tactile min-h-[40px] px-3.5 rounded-xl bg-[#FFD23F] hover:bg-[#F5BE18] text-[#102542] font-extrabold text-xs shrink-0">
                        Agregar
                      </button>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- Formulario de Checkout Invitado (Acudiente) -->
            <div class="bg-white p-4 rounded-2xl border-2 border-[#102542] space-y-3.5">
              <h3 class="text-xs font-extrabold uppercase tracking-wider text-[#0F4C97]">
                Datos del adulto responsable
              </h3>

              <div>
                <label for="adulto-doc-input" class="block text-xs font-bold text-[#102542] mb-1">
                  Número de cédula o documento <span class="text-[#B91C1C]">*</span>
                </label>
                <input
                  id="adulto-doc-input"
                  type="text"
                  inputmode="numeric"
                  [attr.aria-invalid]="intentoEnvio() && documentoAdulto().trim().length < 4"
                  [(ngModel)]="documentoAdulto"
                  placeholder="Ej. 1098765432"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>

              <div>
                <label for="adulto-nombre-input" class="block text-xs font-bold text-[#102542] mb-1">
                  Nombre completo <span class="text-[#B91C1C]">*</span>
                </label>
                <input
                  id="adulto-nombre-input"
                  type="text"
                  autocomplete="name"
                  [attr.aria-invalid]="intentoEnvio() && nombreAdulto().trim().length < 3"
                  [(ngModel)]="nombreAdulto"
                  placeholder="Ej. Carlos Mendoza"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label for="adulto-cel-input" class="block text-xs font-bold text-[#102542] mb-1">
                    Celular <span class="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    id="adulto-cel-input"
                    type="tel"
                    inputmode="tel"
                    autocomplete="tel"
                    [attr.aria-invalid]="intentoEnvio() && telefonoAdulto().trim().length < 7"
                    [(ngModel)]="telefonoAdulto"
                    placeholder="3001234567"
                    class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
                </div>

                <div>
                  <label for="adulto-email-input" class="block text-xs font-bold text-[#102542] mb-1">
                    Correo electrónico <span class="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    id="adulto-email-input"
                    type="email"
                    inputmode="email"
                    autocomplete="email"
                    [attr.aria-invalid]="intentoEnvio() && !emailValido()"
                    [(ngModel)]="correoAdulto"
                    placeholder="tucorreo@ejemplo.com"
                    class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
                </div>
              </div>

              <p class="text-xs text-[#435773] font-medium">
                Enviaremos tus boletas con código QR a este correo para tenerlas disponibles en la entrada.
              </p>

              <!-- Trampa Anti-Spam (Honeypot) oculta a humanos -->
              <div class="hidden" aria-hidden="true">
                <label for="website-honeypot-input">Website</label>
                <input
                  id="website-honeypot-input"
                  type="text"
                  [(ngModel)]="honeypot"
                  tabindex="-1"
                  autocomplete="off" />
              </div>
            </div>

            <!-- Desglose de Pago -->
            <div class="p-4 rounded-2xl bg-[#F5ECDA] border-2 border-[#102542]/20 space-y-1.5 text-xs">
              <div class="flex justify-between text-[#435773] font-semibold">
                <span>Subtotal boletas:</span>
                <span class="font-bold text-[#102542] tabular-nums">\${{ tiendaService.subtotal() | number }} COP</span>
              </div>
              <div class="flex justify-between text-[#435773] font-semibold">
                <span>Impuesto (IVA {{ tiendaService.porcentajeImpuesto() }}%):</span>
                <span class="font-bold text-[#102542] tabular-nums">\${{ tiendaService.impuestosEstimados() | number }} COP</span>
              </div>
              <div class="pt-2 border-t border-[#102542]/15 flex justify-between items-baseline font-extrabold text-[#102542] text-sm">
                <span>Total a pagar:</span>
                <span
                  [appNumericPulse]="tiendaService.totalPagar()"
                  class="inline-block font-display text-lg text-[#0F4C97] font-bold tabular-nums">
                  \${{ tiendaService.totalPagar() | number }} COP
                </span>
              </div>
            </div>

            @if (errorValidacion()) {
              <div role="alert" class="rounded-xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-3 text-xs font-bold text-[#B91C1C]">
                {{ errorValidacion() }}
              </div>
            }

          }

        </div>

        <!-- Botón de Pago en el Footer -->
        @if (tiendaService.carrito().length > 0) {
          <div class="p-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] border-t-2 border-[#102542] bg-white shrink-0">
            <button
              type="button"
              (click)="abrirPasarela()"
              [disabled]="guardandoCompra()"
              class="tdn-btn-tactile w-full min-h-[52px] px-5 py-3.5 rounded-2xl bg-[#0E7A56] hover:bg-[#0B6647] text-white font-extrabold text-sm disabled:opacity-50 flex items-center justify-center gap-2 tabular-nums">
              @if (guardandoCompra()) {
                <span class="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full motion-safe:animate-spin" aria-hidden="true"></span>
                <span>Emitiendo boletas…</span>
              } @else {
                <span>Continuar al Pago (\${{ tiendaService.totalPagar() | number }} COP)</span>
              }
            </button>
          </div>
        }

      </div>
    </div>

    <!-- Modal Simulador de Pasarela de Pago -->
    @if (mostrarPasarela()) {
      <app-pasarela-modal
        animate.leave="op-backdrop-leave"
        [totalPagar]="tiendaService.totalPagar()"
        (pagoCompletado)="onPagoExitoso($event)"
        (cancelar)="mostrarPasarela.set(false)" />
    }
  `
})
export class CarritoDrawerComponent {
  readonly tiendaService = inject(TiendaService);
  private readonly router = inject(Router);
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly el = inject(ElementRef<HTMLElement>);

  @Output() close = new EventEmitter<void>();
  @Output() configurarAtraccion = new EventEmitter<CatalogoAtraccionOnline>();

  readonly mostrarPasarela = signal<boolean>(false);
  readonly guardandoCompra = signal<boolean>(false);
  readonly intentoEnvio = signal<boolean>(false);
  readonly errorValidacion = signal<string | null>(null);

  readonly mapaCatalogo = computed(() => {
    const mapa = new Map<number, CatalogoAtraccionOnline>();
    for (const atr of this.tiendaService.catalogo()) {
      mapa.set(atr.id, atr);
    }
    return mapa;
  });

  readonly atraccionesSugeridas = computed(() => {
    const idsEnCesta = new Set(this.tiendaService.carrito().map((it) => it.atraccionId));
    return this.tiendaService.catalogo()
      .filter((atr) => atr.estado === 'ACTIVO' && atr.disponibleParaCompra !== false && !idsEnCesta.has(atr.id))
      .slice(0, 2);
  });

  calcularPrecioDesde(atr: CatalogoAtraccionOnline): number {
    return calcularPrecioDesde(atr);
  }

  readonly documentoAdulto = signal<string>('');
  readonly nombreAdulto = signal<string>('');
  readonly telefonoAdulto = signal<string>('');
  readonly correoAdulto = signal<string>('');
  readonly honeypot = signal<string>('');

  private readonly emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  emailValido(): boolean {
    return this.emailRegex.test(this.correoAdulto().trim());
  }

  readonly formularioValido = computed(() => {
    const carrito = this.tiendaService.carrito();
    return (
      this.documentoAdulto().trim().length >= 4 &&
      this.nombreAdulto().trim().length >= 3 &&
      this.telefonoAdulto().trim().length >= 7 &&
      this.emailValido() &&
      carrito.length > 0 &&
      carrito.every((it) => this.itemMenorValido(it))
    );
  });

  rangoEdadItem(atraccionId: number): { min: number; max: number } {
    const atr = this.mapaCatalogo().get(atraccionId);
    return {
      min: atr?.edadMinima ?? 1,
      max: atr?.edadMaxima ?? 17
    };
  }

  edadMenorValida(item: ItemCarritoOnline): boolean {
    const { min, max } = this.rangoEdadItem(item.atraccionId);
    const edad = Number(item.edadMenor);
    return Number.isFinite(edad) && edad >= min && edad <= max;
  }

  itemMenorValido(item: ItemCarritoOnline): boolean {
    return (item.nombreMenor || '').trim().length >= 2 && this.edadMenorValida(item);
  }

  actualizarNombreMenor(id: string, nombre: string): void {
    this.errorValidacion.set(null);
    this.tiendaService.actualizarDatosMenor(id, { nombreMenor: nombre });
  }

  actualizarEdadMenor(id: string, edadRaw: number | string | null): void {
    this.errorValidacion.set(null);
    const edad = edadRaw === null || edadRaw === '' ? NaN : Number(edadRaw);
    this.tiendaService.actualizarDatosMenor(id, { edadMenor: edad });
  }

  cerrar(): void {
    if (this.guardandoCompra()) {
      return;
    }
    this.tiendaService.cerrarCarrito();
    this.close.emit();
  }

  abrirPasarela(): void {
    this.intentoEnvio.set(true);
    if (!this.formularioValido()) {
      const carrito = this.tiendaService.carrito();
      const itemInvalido = carrito.find((it) => !this.itemMenorValido(it));
      if (itemInvalido) {
        this.errorValidacion.set(`Completa el nombre y la edad permitida del menor para "${itemInvalido.nombreAtraccion}".`);
        const selector = (itemInvalido.nombreMenor || '').trim().length < 2
          ? `#menor-nombre-${itemInvalido.id}`
          : `#menor-edad-${itemInvalido.id}`;
        this.enfocarCampo(selector);
        return;
      }
      if (this.documentoAdulto().trim().length < 4) {
        this.errorValidacion.set('Ingresa un número de documento válido del adulto responsable.');
        this.enfocarCampo('#adulto-doc-input');
        return;
      }
      if (this.nombreAdulto().trim().length < 3) {
        this.errorValidacion.set('Ingresa el nombre completo del adulto responsable.');
        this.enfocarCampo('#adulto-nombre-input');
        return;
      }
      if (this.telefonoAdulto().trim().length < 7) {
        this.errorValidacion.set('Ingresa un número de celular de contacto válido.');
        this.enfocarCampo('#adulto-cel-input');
        return;
      }
      this.errorValidacion.set('Ingresa un correo electrónico válido para enviarte las boletas QR.');
      this.enfocarCampo('#adulto-email-input');
      return;
    }

    this.errorValidacion.set(null);
    this.mostrarPasarela.set(true);
  }

  private enfocarCampo(selector: string): void {
    const el = this.el.nativeElement.querySelector(selector) as HTMLElement | null;
    el?.focus();
  }

  onPagoExitoso(resultado: ResultadoPagoSimulado): void {
    this.mostrarPasarela.set(false);
    this.guardandoCompra.set(true);

    const nombreTrim = this.nombreAdulto().trim();
    const docTrim = this.documentoAdulto().trim();
    const telTrim = this.telefonoAdulto().trim();
    const correoTrim = this.correoAdulto().trim().toLowerCase();

    const partesNombre = nombreTrim.split(/\s+/);
    const nombres = partesNombre.length > 1 ? partesNombre.slice(0, -1).join(' ') : nombreTrim;
    const apellidos = partesNombre.length > 1 ? partesNombre.slice(-1).join(' ') : '-';

    const itemsDto: ItemCompraOnlineDTO[] = this.tiendaService.carrito().map((it) => ({
      atraccionId: it.atraccionId,
      tarifaTiempoId: it.tarifaTiempoId || null,
      tarifaEventoId: it.tarifaEventoId || null,
      cantidad: it.cantidad,
      menorNombre: it.nombreMenor.trim(),
      menorEdad: it.edadMenor
    }));

    const req: CompraOnlineRequest = {
      documento: docTrim,
      nombres,
      apellidos,
      telefono: telTrim,
      correo: correoTrim,
      metodoPago: resultado.metodo,
      items: itemsDto,
      website: this.honeypot().trim() || null
    };

    this.tiendaService
      .procesarCompra(req)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.guardandoCompra.set(false);
          this.cerrar();
          this.router.navigate(['/mis-boletos']);
        },
        error: (err) => {
          this.guardandoCompra.set(false);
          this.notificationService.error(
            err.error?.detalles ||
            err.error?.mensaje ||
            'Ocurrió un error al procesar la compra en línea. Intenta nuevamente.',
            'Error en la compra'
          );
        }
      });
  }
}
