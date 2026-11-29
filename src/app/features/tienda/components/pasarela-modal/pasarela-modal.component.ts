import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  computed,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { DialogA11yDirective } from '../../../../shared/directives/dialog-a11y.directive';

export interface ResultadoPagoSimulado {
  metodo: string;
  codigoReferencia: string;
}

@Component({
  selector: 'app-pasarela-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, DialogA11yDirective],
  template: `
    <!-- Backdrop oscuro -->
    <div
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#102542]/75 overscroll-contain op-backdrop-enter"
      (click)="intentarCancelar()">

      <!-- Bottom Sheet Móvil / Modal Card Boletería -->
      <div
        appDialogA11y
        [canClose]="!procesando()"
        (escapeClose)="intentarCancelar()"
        class="tdn-card-ticket relative w-full max-w-md bg-[#FFF9EE] rounded-t-[28px] sm:rounded-[32px] overscroll-contain flex flex-col max-h-[92dvh] sm:max-h-[90dvh] overflow-hidden op-sheet-enter"
        (click)="$event.stopPropagation()"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pasarela-titulo">

        <!-- Grab Handle Móvil -->
        <div class="mx-auto mt-2.5 mb-1 h-1.5 w-10 rounded-full bg-[#102542]/20 sm:hidden shrink-0" aria-hidden="true"></div>

        <!-- Header -->
        <div class="flex items-center justify-between gap-3 px-5 pt-3 pb-3 sm:px-6 sm:pt-5 sm:pb-3.5 border-b-2 border-[#102542] bg-white shrink-0">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-9 h-9 shrink-0 rounded-xl border-2 border-[#102542] bg-[#FFD23F] text-[#102542] flex items-center justify-center" aria-hidden="true">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4">
                <path stroke-linecap="round" stroke-linejoin="round" d="M3 10h18M7 15h3m-7-9h18v12H3V6z" />
              </svg>
            </div>
            <div class="min-w-0">
              <h3 id="pasarela-titulo" class="font-display text-lg font-bold text-[#102542] leading-tight truncate">Pasarela de Pagos</h3>
              <p class="text-xs text-[#435773] font-semibold">Simulador de pago en línea · Entorno de prueba</p>
            </div>
          </div>

          <button
            type="button"
            (click)="intentarCancelar()"
            [disabled]="procesando()"
            aria-label="Cerrar pasarela de pagos"
            class="h-11 w-11 shrink-0 grid place-items-center text-[#102542] rounded-xl border-2 border-[#102542] bg-white hover:bg-[#FFD23F] disabled:opacity-40">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Cuerpo desplazable -->
        <div class="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5 space-y-4 text-sm">

          <!-- Monto a debitar -->
          <div class="p-4 rounded-2xl border-2 border-[#102542] bg-[#0C3A75] text-white text-center">
            <span class="text-xs uppercase tracking-wider text-[#CBE0FF] font-bold block mb-0.5">Total a pagar</span>
            <span class="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#FFD23F] tabular-nums">
              \${{ _totalPagar() | number }} COP
            </span>
          </div>

          <!-- Selector de Métodos de Pago -->
          <div class="grid grid-cols-3 gap-2" role="group" aria-label="Método de pago">
            <button
              type="button"
              (click)="seleccionarMetodo('NEQUI')"
              [attr.aria-pressed]="metodoSeleccionado() === 'NEQUI'"
              [class]="metodoSeleccionado() === 'NEQUI'
                ? 'border-[#102542] bg-[#9E1B5E] text-white'
                : 'border-[#102542]/25 bg-white text-[#102542] hover:border-[#102542]'"
              class="min-h-[56px] p-2.5 rounded-xl border-2 text-center transition-colors">
              <span class="block text-xs font-extrabold uppercase">Nequi</span>
              <span [class]="metodoSeleccionado() === 'NEQUI' ? 'text-white/90' : 'text-[#435773]'" class="text-[11px] font-medium">Push móvil</span>
            </button>

            <button
              type="button"
              (click)="seleccionarMetodo('PSE')"
              [attr.aria-pressed]="metodoSeleccionado() === 'PSE'"
              [class]="metodoSeleccionado() === 'PSE'
                ? 'border-[#102542] bg-[#0F4C97] text-white'
                : 'border-[#102542]/25 bg-white text-[#102542] hover:border-[#102542]'"
              class="min-h-[56px] p-2.5 rounded-xl border-2 text-center transition-colors">
              <span class="block text-xs font-extrabold uppercase">PSE</span>
              <span [class]="metodoSeleccionado() === 'PSE' ? 'text-[#CBE0FF]' : 'text-[#435773]'" class="text-[11px] font-medium">Cta. Ahorros</span>
            </button>

            <button
              type="button"
              (click)="seleccionarMetodo('TARJETA')"
              [attr.aria-pressed]="metodoSeleccionado() === 'TARJETA'"
              [class]="metodoSeleccionado() === 'TARJETA'
                ? 'border-[#102542] bg-[#0E7A56] text-white'
                : 'border-[#102542]/25 bg-white text-[#102542] hover:border-[#102542]'"
              class="min-h-[56px] p-2.5 rounded-xl border-2 text-center transition-colors">
              <span class="block text-xs font-extrabold uppercase">Tarjeta</span>
              <span [class]="metodoSeleccionado() === 'TARJETA' ? 'text-[#E3F6EE]' : 'text-[#435773]'" class="text-[11px] font-medium">Crédito/Débito</span>
            </button>
          </div>

          <!-- Formulario específico según método -->
          @if (metodoSeleccionado() === 'NEQUI') {
            <div class="p-4 rounded-2xl bg-white border-2 border-[#102542]/25 space-y-2">
              <label for="nequi-cel-input" class="block text-xs font-bold text-[#102542]">Número de celular Nequi</label>
              <input
                id="nequi-cel-input"
                type="tel"
                inputmode="tel"
                [ngModel]="telefonoNequi()"
                (ngModelChange)="telefonoNequi.set($event); errorPago.set(null)"
                placeholder="3001234567"
                maxlength="10"
                class="w-full min-h-[44px] px-3 py-2.5 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm tabular-nums" />
              <p class="text-xs text-[#435773]">
                Al continuar se simulará la solicitud de aprobación push en tu dispositivo móvil.
              </p>
            </div>
          } @else if (metodoSeleccionado() === 'PSE') {
            <div class="p-4 rounded-2xl bg-white border-2 border-[#102542]/25 space-y-2">
              <label for="pse-banco-select" class="block text-xs font-bold text-[#102542]">Entidad bancaria</label>
              <select
                id="pse-banco-select"
                [ngModel]="bancoPse()"
                (ngModelChange)="bancoPse.set($event); errorPago.set(null)"
                class="w-full min-h-[44px] px-3 py-2.5 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm">
                <option value="BANCOLOMBIA">Bancolombia</option>
                <option value="DAVIVIENDA">Davivienda</option>
                <option value="NEQUI">Nequi / Daviplata</option>
                <option value="BOGOTA">Banco de Bogotá</option>
                <option value="BBVA">BBVA Colombia</option>
              </select>
              <p class="text-xs text-[#435773]">
                Se simulará la confirmación directa del débito en cuenta bancaria.
              </p>
            </div>
          } @else {
            <div class="p-4 rounded-2xl bg-white border-2 border-[#102542]/25 space-y-2.5">
              <div>
                <label for="tarjeta-num-input" class="block text-xs font-bold text-[#102542] mb-1">Número de tarjeta</label>
                <input
                  id="tarjeta-num-input"
                  type="text"
                  inputmode="numeric"
                  [ngModel]="numeroTarjeta()"
                  (ngModelChange)="numeroTarjeta.set($event); errorPago.set(null)"
                  placeholder="4532 8901 2345 4242"
                  maxlength="19"
                  class="w-full min-h-[44px] px-3 py-2.5 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm font-mono tabular-nums" />
              </div>
              <div class="grid grid-cols-2 gap-2.5">
                <div>
                  <label for="tarjeta-exp-input" class="block text-xs font-bold text-[#102542] mb-1">Vencimiento</label>
                  <input
                    id="tarjeta-exp-input"
                    type="text"
                    inputmode="numeric"
                    [ngModel]="expTarjeta()"
                    (ngModelChange)="expTarjeta.set($event); errorPago.set(null)"
                    placeholder="MM/AA"
                    maxlength="5"
                    class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-xs font-mono tabular-nums" />
                </div>
                <div>
                  <label for="tarjeta-cvv-input" class="block text-xs font-bold text-[#102542] mb-1">CVV</label>
                  <input
                    id="tarjeta-cvv-input"
                    type="password"
                    inputmode="numeric"
                    [ngModel]="cvvTarjeta()"
                    (ngModelChange)="cvvTarjeta.set($event); errorPago.set(null)"
                    placeholder="888"
                    maxlength="4"
                    class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-xs font-mono tabular-nums" />
                </div>
              </div>
            </div>
          }

          @if (errorPago()) {
            <p role="alert" class="rounded-xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-3 text-xs font-bold text-[#B91C1C]">
              {{ errorPago() }}
            </p>
          }
        </div>

        <!-- Footer / Botón de Acción fijo con safe area -->
        <div class="px-5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-5 border-t-2 border-[#102542] bg-white shrink-0">
          <button
            type="button"
            (click)="simularPago()"
            [disabled]="procesando()"
            class="tdn-btn-tactile w-full min-h-[52px] px-5 py-3.5 rounded-2xl bg-[#0E7A56] hover:bg-[#0B6647] text-white font-extrabold text-sm disabled:opacity-50 flex items-center justify-center gap-2 tabular-nums">
            @if (procesando()) {
              <svg class="w-5 h-5 motion-safe:animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              <span role="status">Verificando transacción…</span>
            } @else {
              <svg class="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span>Pagar \${{ _totalPagar() | number }} COP</span>
            }
          </button>
          <p class="text-xs text-center text-[#435773] font-semibold mt-2">
            Modo Simulador de Pruebas: no se debitará dinero real.
          </p>
        </div>

      </div>
    </div>
  `
})
export class PasarelaModalComponent implements OnDestroy {
  readonly _totalPagar = signal<number>(0);

  @Input()
  set totalPagar(val: number) {
    this._totalPagar.set(Number(val) || 0);
  }
  get totalPagar(): number {
    return this._totalPagar();
  }

  @Output() pagoCompletado = new EventEmitter<ResultadoPagoSimulado>();
  @Output() cancelar = new EventEmitter<void>();

  readonly metodoSeleccionado = signal<'NEQUI' | 'PSE' | 'TARJETA'>('NEQUI');
  readonly procesando = signal<boolean>(false);
  readonly errorPago = signal<string | null>(null);

  readonly telefonoNequi = signal<string>('3001234567');
  readonly bancoPse = signal<string>('BANCOLOMBIA');
  readonly numeroTarjeta = signal<string>('4532 8901 2345 4242');
  readonly expTarjeta = signal<string>('12/28');
  readonly cvvTarjeta = signal<string>('888');

  readonly datosPagoValidos = computed<boolean>(() => {
    if (this._totalPagar() <= 0) return false;
    switch (this.metodoSeleccionado()) {
      case 'NEQUI':
        return /^3\d{9}$/.test(this.telefonoNequi().replace(/\D/g, ''));
      case 'PSE':
        return this.bancoPse().trim().length > 0;
      case 'TARJETA': {
        const numValido = /^\d{13,19}$/.test(this.numeroTarjeta().replace(/\s+/g, ''));
        const cvvValido = /^\d{3,4}$/.test(this.cvvTarjeta().trim());
        const expMatch = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(this.expTarjeta().trim());
        if (!numValido || !cvvValido || !expMatch) return false;
        const mes = Number(expMatch[1]);
        const anio = 2000 + Number(expMatch[2]);
        const ahora = new Date();
        const anioActual = ahora.getFullYear();
        const mesActual = ahora.getMonth() + 1;
        return anio > anioActual || (anio === anioActual && mes >= mesActual);
      }
    }
  });

  private pagoTimer: ReturnType<typeof setTimeout> | null = null;

  seleccionarMetodo(metodo: 'NEQUI' | 'PSE' | 'TARJETA'): void {
    this.metodoSeleccionado.set(metodo);
    this.errorPago.set(null);
  }

  intentarCancelar(): void {
    if (!this.procesando()) {
      this.cancelar.emit();
    }
  }

  simularPago(): void {
    if (this.procesando()) return;
    if (!this.datosPagoValidos()) {
      this.errorPago.set('Revisa los datos del método de pago seleccionado antes de continuar.');
      return;
    }
    this.errorPago.set(null);
    this.procesando.set(true);

    this.pagoTimer = setTimeout(() => {
      this.pagoTimer = null;
      this.procesando.set(false);
      const ref = `TX-${this.metodoSeleccionado()}-${Date.now().toString().slice(-6)}`;
      this.pagoCompletado.emit({
        metodo: this.metodoSeleccionado(),
        codigoReferencia: ref
      });
    }, 1200);
  }

  ngOnDestroy(): void {
    if (this.pagoTimer !== null) {
      clearTimeout(this.pagoTimer);
      this.pagoTimer = null;
    }
  }
}
