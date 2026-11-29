import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  CatalogoAtraccionOnline,
  ItemCarritoOnline,
  TarifaEventoItem,
  TarifaTiempoItem
} from '../../../../core/models/tienda.model';
import { DialogA11yDirective } from '../../../../shared/directives/dialog-a11y.directive';

@Component({
  selector: 'app-modalidad-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, DialogA11yDirective],
  template: `
    <!-- Backdrop -->
    <div
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#102542]/70 overscroll-contain op-backdrop-enter"
      (click)="onBackdropClick($event)">

      <!-- Bottom Sheet Móvil / Modal Card Boletería -->
      <div
        appDialogA11y
        (escapeClose)="close.emit()"
        class="tdn-card-ticket relative w-full max-w-lg bg-[#FFF9EE] rounded-t-[28px] sm:rounded-[32px] overscroll-contain flex flex-col max-h-[92dvh] sm:max-h-[90dvh] overflow-hidden op-sheet-enter"
        (click)="$event.stopPropagation()"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="'Configurar boleta para ' + atraccion?.nombre">

        <!-- Grab Handle Móvil -->
        <div class="mx-auto mt-2.5 mb-1 h-1.5 w-10 rounded-full bg-[#102542]/20 sm:hidden shrink-0" aria-hidden="true"></div>

        <!-- Cabecera del Modal -->
        <div class="flex items-start justify-between gap-3 px-5 pt-3 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4 border-b-2 border-[#102542] bg-white shrink-0">
          <div class="min-w-0">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-extrabold bg-[#E6F0FF] text-[#0F4C97] mb-1.5">
              {{ atraccion?.tipoAtraccion === 'TEMPORIZADA' ? 'Por tiempo' : 'Por intentos / caídas' }}
            </span>
            <h2 class="font-display text-xl sm:text-2xl font-bold text-[#102542] tracking-tight truncate">
              {{ atraccion?.nombre }}
            </h2>
            <p class="text-xs text-[#435773] mt-0.5 font-semibold">
              Rango de edad permitido:
              <strong class="text-[#102542]">{{ atraccion?.edadMinima }} a {{ atraccion?.edadMaxima }} años</strong>
            </p>
          </div>

          <button
            type="button"
            (click)="close.emit()"
            class="h-11 w-11 shrink-0 grid place-items-center text-[#102542] rounded-xl border-2 border-[#102542] bg-white hover:bg-[#FFD23F]"
            aria-label="Cerrar configuración de boleta">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Cuerpo / Formulario Desplazable -->
        <div class="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5 space-y-5 text-sm">

          @if (atraccion && (atraccion.cuposLibres <= 0 || !!atraccion.horaProximoIngreso)) {
            <div
              data-testid="modal-alerta-aforo-lleno"
              role="status"
              class="p-3.5 rounded-2xl bg-[#FFF3D1] border-2 border-[#8A4B00]/40 text-[#8A4B00] text-xs">
              <p class="font-extrabold">Aforo completo en este momento</p>
              <p class="text-xs mt-0.5 font-semibold">
                Puedes comprar tu boleta ahora. Ingreso aproximado:
                <strong>{{ atraccion.ingresoTexto || 'PRÓXIMO TURNO' }}</strong>
              </p>
            </div>
          }

          <!-- 1. Selección de Modalidad / Tarifa -->
          <div>
            <p class="block text-xs font-extrabold uppercase tracking-wider text-[#102542] mb-2">
              1. Selecciona la modalidad o tarifa
            </p>

            @if (atraccion?.tipoAtraccion === 'TEMPORIZADA' && atraccion?.tarifasTiempo?.length) {
              <div class="grid grid-cols-2 gap-2.5">
                @for (tarifa of atraccion?.tarifasTiempo; track tarifa.id) {
                  <button
                    type="button"
                    (click)="seleccionarTarifaTiempo(tarifa)"
                    [attr.aria-pressed]="tarifaTiempoSeleccionada()?.id === tarifa.id"
                    [class]="tarifaTiempoSeleccionada()?.id === tarifa.id
                      ? 'border-[#102542] bg-[#0F4C97] text-white'
                      : 'border-[#102542]/25 bg-white text-[#102542] hover:border-[#102542]'"
                    class="min-h-[56px] p-3 rounded-xl border-2 text-left transition-colors">
                    <div class="text-sm font-extrabold flex items-center justify-between gap-1">
                      <span>{{ tarifa.duracionMinutos }} min</span>
                      <span
                        [class]="tarifaTiempoSeleccionada()?.id === tarifa.id ? 'bg-[#FFD23F] text-[#102542]' : 'bg-[#E6F0FF] text-[#0F4C97]'"
                        class="text-xs font-extrabold px-2 py-0.5 rounded-md tabular-nums">
                        \${{ tarifa.precio | number }}
                      </span>
                    </div>
                    <div [class]="tarifaTiempoSeleccionada()?.id === tarifa.id ? 'text-[#CBE0FF]' : 'text-[#435773]'" class="text-[11px] mt-1 font-medium">
                      {{ tarifa.descripcion || 'Acceso por tiempo' }}
                    </div>
                  </button>
                }
              </div>
            } @else if (atraccion?.tipoAtraccion === 'EVENTOS_CAIDAS' && atraccion?.tarifasEvento?.length) {
              <div class="grid grid-cols-2 gap-2.5">
                @for (tarifa of atraccion?.tarifasEvento; track tarifa.id) {
                  <button
                    type="button"
                    (click)="seleccionarTarifaEvento(tarifa)"
                    [attr.aria-pressed]="tarifaEventoSeleccionada()?.id === tarifa.id"
                    [class]="tarifaEventoSeleccionada()?.id === tarifa.id
                      ? 'border-[#102542] bg-[#0F4C97] text-white'
                      : 'border-[#102542]/25 bg-white text-[#102542] hover:border-[#102542]'"
                    class="min-h-[56px] p-3 rounded-xl border-2 text-left transition-colors">
                    <div class="text-sm font-extrabold flex items-center justify-between gap-1">
                      <span>{{ tarifa.intentos }} caídas</span>
                      <span
                        [class]="tarifaEventoSeleccionada()?.id === tarifa.id ? 'bg-[#FFD23F] text-[#102542]' : 'bg-[#E6F0FF] text-[#0F4C97]'"
                        class="text-xs font-extrabold px-2 py-0.5 rounded-md tabular-nums">
                        \${{ tarifa.precio | number }}
                      </span>
                    </div>
                    <div [class]="tarifaEventoSeleccionada()?.id === tarifa.id ? 'text-[#CBE0FF]' : 'text-[#435773]'" class="text-[11px] mt-1 font-medium">
                      {{ tarifa.descripcion || 'Paquete de intentos' }}
                    </div>
                  </button>
                }
              </div>
            } @else {
              <div class="p-3.5 rounded-xl bg-white border-2 border-[#102542]/20 text-[#435773] text-xs font-semibold">
                Esta atracción se liquida a tarifa base de
                <strong class="text-[#102542] tabular-nums">\${{ atraccion?.tarifaMinuto || 1000 | number }} / min</strong>.
              </div>
            }
          </div>

          <!-- 2. Datos del Menor -->
          <div class="bg-white p-4 rounded-2xl border-2 border-[#102542] space-y-3">
            <p class="block text-xs font-extrabold uppercase tracking-wider text-[#0F4C97]">
              2. ¿Quién va a jugar? (Datos del menor)
            </p>

            <div>
              <label for="nombre-menor-input" class="block text-xs font-bold text-[#102542] mb-1">
                Nombre completo del niño(a) <span class="text-[#B91C1C]">*</span>
              </label>
              <input
                id="nombre-menor-input"
                type="text"
                [attr.aria-invalid]="intentoEnvio() && nombreMenor().trim().length < 2"
                [(ngModel)]="nombreMenor"
                (ngModelChange)="errorValidacion.set(null)"
                placeholder="Ej. Sofía Martínez"
                class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label for="edad-menor-input" class="block text-xs font-bold text-[#102542] mb-1">
                  Edad cumplida <span class="text-[#B91C1C]">*</span>
                </label>
                <input
                  id="edad-menor-input"
                  type="number"
                  inputmode="numeric"
                  min="1"
                  max="17"
                  [attr.aria-invalid]="intentoEnvio() && !edadValida()"
                  [(ngModel)]="edadMenor"
                  (ngModelChange)="errorValidacion.set(null)"
                  placeholder="Años"
                  class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm tabular-nums" />
              </div>

              <div>
                <label for="doc-menor-input" class="block text-xs font-bold text-[#102542] mb-1">
                  Doc. Identidad <span class="text-[#435773] font-normal">(opc.)</span>
                </label>
                <input
                  id="doc-menor-input"
                  type="text"
                  inputmode="numeric"
                  [(ngModel)]="documentoMenor"
                  placeholder="TI o RC"
                  class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>
            </div>

            @if (edadMenor() !== null) {
              @if (edadValida()) {
                <div role="status" class="flex items-center gap-1.5 text-xs font-extrabold text-[#0B6647] bg-[#E3F6EE] p-2.5 rounded-xl border border-[#0B6647]/30">
                  <svg class="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                    <path fill-rule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clip-rule="evenodd"/>
                  </svg>
                  <span>Edad apta para ingresar a {{ atraccion?.nombre }}</span>
                </div>
              } @else {
                <div role="alert" class="flex items-center gap-1.5 text-xs font-extrabold text-[#8A4B00] bg-[#FFF3D1] p-2.5 rounded-xl border border-[#8A4B00]/30">
                  <svg class="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 20 20" aria-hidden="true">
                    <path fill-rule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clip-rule="evenodd"/>
                  </svg>
                  <span>La edad debe estar entre {{ atraccion?.edadMinima }} y {{ atraccion?.edadMaxima }} años.</span>
                </div>
              }
            }
          </div>

          <!-- 3. Cantidad de boletas -->
          <div class="flex items-center justify-between pt-1">
            <span class="text-xs font-extrabold uppercase tracking-wider text-[#102542]">Cantidad de boletas</span>
            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="disminuirCantidad()"
                [disabled]="cantidad() <= 1"
                aria-label="Restar una boleta"
                class="w-11 h-11 rounded-xl border-2 border-[#102542] bg-white text-[#102542] flex items-center justify-center font-black text-lg hover:bg-[#FFD23F] disabled:opacity-40">
                -
              </button>
              <span class="w-8 text-center font-display font-bold text-[#102542] text-lg tabular-nums">
                {{ cantidad() }}
              </span>
              <button
                type="button"
                (click)="aumentarCantidad()"
                [disabled]="cantidad() >= 5"
                aria-label="Sumar una boleta"
                class="w-11 h-11 rounded-xl border-2 border-[#102542] bg-[#0F4C97] text-white flex items-center justify-center font-black text-lg hover:bg-[#0C3A75] disabled:opacity-40">
                +
              </button>
            </div>
          </div>

          @if (errorValidacion()) {
            <p role="alert" class="rounded-xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-3 text-xs font-bold text-[#B91C1C]">
              {{ errorValidacion() }}
            </p>
          }

        </div>

        <!-- Footer / CTA fijo con safe area -->
        <div class="px-5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-5 border-t-2 border-[#102542] bg-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <span class="text-[11px] uppercase tracking-wider font-bold text-[#435773] block">Total a agregar</span>
            <span class="font-display text-xl font-bold text-[#102542] tabular-nums">
              \${{ totalCalculado() | number }} COP
            </span>
          </div>

          <button
            type="button"
            (click)="agregarCesta()"
            class="tdn-btn-tactile min-h-[48px] px-5 py-3 rounded-xl bg-[#C9381E] hover:bg-[#A82B14] text-white font-extrabold text-sm flex items-center gap-2 shrink-0">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Agregar a Tu Boletera</span>
          </button>
        </div>

      </div>
    </div>
  `
})
export class ModalidadModalComponent {
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly _atraccion = signal<CatalogoAtraccionOnline | null>(null);

  @Input()
  set atraccion(value: CatalogoAtraccionOnline | null) {
    this._atraccion.set(value);
    if (value) {
      if (value.tipoAtraccion === 'TEMPORIZADA' && value.tarifasTiempo?.length) {
        this.tarifaTiempoSeleccionada.set(value.tarifasTiempo[0]);
        this.tarifaEventoSeleccionada.set(null);
      } else if (value.tipoAtraccion === 'EVENTOS_CAIDAS' && value.tarifasEvento?.length) {
        this.tarifaEventoSeleccionada.set(value.tarifasEvento[0]);
        this.tarifaTiempoSeleccionada.set(null);
      } else {
        this.tarifaTiempoSeleccionada.set(null);
        this.tarifaEventoSeleccionada.set(null);
      }
    }
  }
  get atraccion(): CatalogoAtraccionOnline | null {
    return this._atraccion();
  }

  @Output() close = new EventEmitter<void>();
  @Output() addToCart = new EventEmitter<ItemCarritoOnline>();

  readonly tarifaTiempoSeleccionada = signal<TarifaTiempoItem | null>(null);
  readonly tarifaEventoSeleccionada = signal<TarifaEventoItem | null>(null);

  readonly nombreMenor = signal<string>('');
  readonly edadMenor = signal<number | null>(null);
  readonly documentoMenor = signal<string>('');
  readonly cantidad = signal<number>(1);
  readonly intentoEnvio = signal<boolean>(false);
  readonly errorValidacion = signal<string | null>(null);

  seleccionarTarifaTiempo(tarifa: TarifaTiempoItem): void {
    this.tarifaTiempoSeleccionada.set(tarifa);
  }

  seleccionarTarifaEvento(tarifa: TarifaEventoItem): void {
    this.tarifaEventoSeleccionada.set(tarifa);
  }

  aumentarCantidad(): void {
    this.cantidad.update((c) => Math.min(5, c + 1));
  }

  disminuirCantidad(): void {
    this.cantidad.update((c) => Math.max(1, c - 1));
  }

  readonly precioUnitario = computed(() => {
    const atr = this._atraccion();
    if (atr?.tipoAtraccion === 'TEMPORIZADA') {
      const bloque = this.tarifaTiempoSeleccionada();
      if (bloque) return bloque.precio;
      const tarifaMinuto = atr.tarifaMinuto ?? 1000;
      const duracionBase = atr.duracionRecomendadaMinutos || 15;
      return tarifaMinuto * duracionBase;
    }
    return this.tarifaEventoSeleccionada()?.precio || 5000;
  });

  readonly totalCalculado = computed(() => {
    return this.precioUnitario() * this.cantidad();
  });

  readonly edadValida = computed(() => {
    const edad = this.edadMenor();
    if (edad === null || isNaN(edad)) return false;
    const atr = this._atraccion();
    const min = atr?.edadMinima ?? 0;
    const max = atr?.edadMaxima ?? 99;
    return edad >= min && edad <= max;
  });

  readonly formularioValido = computed(() => {
    const atr = this._atraccion();
    return (
      Boolean(atr) &&
      this.nombreMenor().trim().length >= 2 &&
      this.edadValida() &&
      this.cantidad() > 0 &&
      (atr?.tipoAtraccion === 'TEMPORIZADA'
        ? Boolean(this.tarifaTiempoSeleccionada() || atr.tarifaMinuto)
        : Boolean(this.tarifaEventoSeleccionada()))
    );
  });

  agregarCesta(): void {
    this.intentoEnvio.set(true);
    if (!this.formularioValido() || !this.atraccion) {
      if (this.nombreMenor().trim().length < 2) {
        this.errorValidacion.set('Escribe el nombre completo del menor para personalizar la boleta.');
        (this.el.nativeElement.querySelector('#nombre-menor-input') as HTMLElement | null)?.focus();
        return;
      }
      if (!this.edadValida()) {
        this.errorValidacion.set(
          `Ingresa una edad válida entre ${this.atraccion?.edadMinima ?? 1} y ${this.atraccion?.edadMaxima ?? 17} años.`
        );
        (this.el.nativeElement.querySelector('#edad-menor-input') as HTMLElement | null)?.focus();
        return;
      }
      return;
    }

    this.errorValidacion.set(null);
    const item: ItemCarritoOnline = {
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      atraccionId: this.atraccion.id,
      nombreAtraccion: this.atraccion.nombre,
      tipoAtraccion: this.atraccion.tipoAtraccion,
      tipoTarifa: this.atraccion.tipoAtraccion === 'TEMPORIZADA' ? 'TIEMPO' : 'EVENTO',
      tarifaTiempoId: this.tarifaTiempoSeleccionada()?.id || null,
      tarifaEventoId: this.tarifaEventoSeleccionada()?.id || null,
      duracionMinutos: this.tarifaTiempoSeleccionada()?.duracionMinutos || null,
      intentos: this.tarifaEventoSeleccionada()?.intentos || null,
      precioUnitario: this.precioUnitario(),
      cantidad: this.cantidad(),
      subtotal: this.totalCalculado(),
      nombreMenor: this.nombreMenor().trim(),
      edadMenor: Number(this.edadMenor()),
      documentoMenor: this.documentoMenor().trim() || null,
      horaIngresoEstimada: this.atraccion.horaProximoIngreso ?? null,
      ingresoTexto: this.atraccion.ingresoTexto ?? null
    };

    this.addToCart.emit(item);
  }

  onBackdropClick(_event: MouseEvent): void {
    this.close.emit();
  }
}
