import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  Output
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { CatalogoAtraccionOnline } from '../../../../core/models/tienda.model';
import { DialogA11yDirective } from '../../../../shared/directives/dialog-a11y.directive';

@Component({
  selector: 'app-normas-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, DialogA11yDirective],
  template: `
    <!-- Backdrop oscuro -->
    <div
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#102542]/70 overscroll-contain op-backdrop-enter"
      (click)="cerrar.emit()">

      <!-- Bottom Sheet Móvil / Modal Card Boletería -->
      <div
        appDialogA11y
        (escapeClose)="cerrar.emit()"
        class="tdn-card-ticket relative w-full max-w-lg bg-[#FFF9EE] rounded-t-[28px] sm:rounded-[32px] overscroll-contain flex flex-col max-h-[92dvh] sm:max-h-[90dvh] overflow-hidden op-sheet-enter"
        (click)="$event.stopPropagation()"
        role="dialog"
        aria-modal="true"
        [attr.aria-label]="'Normas y detalles de ' + atraccion?.nombre">

        <!-- Grab Handle Móvil -->
        <div class="mx-auto mt-2.5 mb-1 h-1.5 w-10 rounded-full bg-[#102542]/20 sm:hidden shrink-0" aria-hidden="true"></div>

        <!-- Cabecera -->
        <div class="flex items-start justify-between gap-3 px-5 pt-3 pb-3.5 sm:px-6 sm:pt-5 sm:pb-4 border-b-2 border-[#102542] bg-white shrink-0">
          <div class="min-w-0">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-extrabold bg-[#E3F6EE] text-[#0B6647] mb-1.5">
              Seguridad y protocolos
            </span>
            <h2 class="font-display text-xl sm:text-2xl font-bold text-[#102542] tracking-tight truncate">
              {{ atraccion?.nombre }}
            </h2>
            <p class="text-xs text-[#435773] mt-0.5 font-medium">
              Lo que debes tener en cuenta antes de que tu niño ingrese a jugar
            </p>
          </div>

          <button
            type="button"
            (click)="cerrar.emit()"
            class="h-11 w-11 shrink-0 grid place-items-center text-[#102542] rounded-xl border-2 border-[#102542] bg-white hover:bg-[#FFD23F]"
            aria-label="Cerrar normas de seguridad">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Contenido de Normas Desplazable -->
        <div class="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6 sm:py-5 space-y-4 text-xs text-[#435773]">

          <!-- Rango de Edad y Capacidad -->
          <div class="grid grid-cols-2 gap-3">
            <div class="p-3.5 rounded-2xl bg-white border-2 border-[#102542]/20">
              <span class="text-[11px] uppercase font-extrabold text-[#435773] block mb-0.5">Edad autorizada</span>
              <span class="font-display text-base font-bold text-[#102542]">
                {{ atraccion?.edadMinima }} a {{ atraccion?.edadMaxima }} años
              </span>
              <p class="text-xs text-[#435773] mt-0.5">Los operarios verifican la edad antes de iniciar la sesión.</p>
            </div>

            <div class="p-3.5 rounded-2xl bg-white border-2 border-[#102542]/20">
              <span class="text-[11px] uppercase font-extrabold text-[#435773] block mb-0.5">Aforo máximo</span>
              <span class="font-display text-base font-bold text-[#102542] tabular-nums">
                {{ atraccion?.capacidadMaxima }} niños simultáneos
              </span>
              <p class="text-xs text-[#435773] mt-0.5">Control de cupos en vivo para evitar congestión.</p>
            </div>
          </div>

          <!-- Normas Clave de Uso -->
          <div class="space-y-2.5 pt-1">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-[#102542]">
              Reglas de convivencia y seguridad
            </h3>

            <div class="p-3.5 rounded-2xl bg-[#FFF3D1] border-2 border-[#102542]/20">
              <strong class="font-extrabold text-[#8A4B00] block">Uso obligatorio de medias antideslizantes</strong>
              <p class="text-xs text-[#8A4B00] mt-0.5 font-medium">
                Por higiene y seguridad en zonas blandas e inflables, no se permite el ingreso descalzo ni con calzado.
              </p>
            </div>

            <div class="p-3.5 rounded-2xl bg-[#E6F0FF] border-2 border-[#102542]/20">
              <strong class="font-extrabold text-[#0F4C97] block">Supervisión de un adulto responsable</strong>
              <p class="text-xs text-[#102542] mt-0.5 font-medium">
                El acudiente debe permanecer en las zonas perimetrales del parque mientras el menor está en la atracción.
              </p>
            </div>

            <div class="p-3.5 rounded-2xl bg-[#E3F6EE] border-2 border-[#102542]/20">
              <strong class="font-extrabold text-[#0B6647] block">Sin alimentos, bebidas ni objetos en bolsillos</strong>
              <p class="text-xs text-[#0B6647] mt-0.5 font-medium">
                Para prevenir accidentes o pérdidas, los niños ingresan sin comida ni juguetes externos.
              </p>
            </div>
          </div>

          <!-- Tarifas Disponibles -->
          <div class="pt-1">
            <h3 class="text-xs font-extrabold uppercase tracking-wider text-[#102542] mb-2">
              Tarifas vigentes
            </h3>
            <div class="space-y-1.5">
              @if (atraccion?.tipoAtraccion === 'TEMPORIZADA') {
                @for (tt of atraccion?.tarifasTiempo; track tt.id) {
                  <div class="flex items-center justify-between p-3 rounded-xl bg-white border-2 border-[#102542]/20 text-xs">
                    <span class="font-bold text-[#102542]">{{ tt.duracionMinutos }} minutos</span>
                    <span class="font-extrabold text-[#0B6647] tabular-nums">\${{ tt.precio | number }} COP</span>
                  </div>
                }
              } @else {
                @for (te of atraccion?.tarifasEvento; track te.id) {
                  <div class="flex items-center justify-between p-3 rounded-xl bg-white border-2 border-[#102542]/20 text-xs">
                    <span class="font-bold text-[#102542]">{{ te.intentos }} caídas / intentos</span>
                    <span class="font-extrabold text-[#0B6647] tabular-nums">\${{ te.precio | number }} COP</span>
                  </div>
                }
              }
            </div>
          </div>

        </div>

        <!-- Footer fijo con safe area -->
        <div class="px-5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-5 border-t-2 border-[#102542] bg-white flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            (click)="cerrar.emit()"
            class="min-h-[48px] px-4 py-2.5 rounded-xl border-2 border-[#102542] bg-white text-[#102542] font-extrabold text-xs hover:bg-[#F5ECDA]">
            Cerrar
          </button>

          <button
            type="button"
            (click)="comprar.emit()"
            class="tdn-btn-tactile min-h-[48px] px-5 py-2.5 rounded-xl bg-[#C9381E] hover:bg-[#A82B14] text-white font-extrabold text-xs flex items-center gap-1.5">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
            </svg>
            <span>Comprar boleta ahora</span>
          </button>
        </div>

      </div>
    </div>
  `
})
export class NormasModalComponent {
  @Input() atraccion: CatalogoAtraccionOnline | null = null;
  @Output() cerrar = new EventEmitter<void>();
  @Output() comprar = new EventEmitter<void>();
}
