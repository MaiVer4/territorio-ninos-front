import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  EventEmitter,
  Input,
  Output,
  computed,
  inject,
  signal
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  ModalidadPagoAlquiler,
  PaqueteAlquiler,
  ReservaAlquilerResponse,
  TiendaConfigPublica
} from '../../../../core/models/tienda.model';
import { TiendaService } from '../../../../core/services/tienda.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { getLocalDateIso } from '../../../../core/utils/date.util';
import { MUNICIPIOS_QUINDIO } from '../../../../core/utils/imagenes-parque.util';
import { DialogA11yDirective } from '../../../../shared/directives/dialog-a11y.directive';
import { PasarelaModalComponent, ResultadoPagoSimulado } from '../pasarela-modal/pasarela-modal.component';

export interface ItemSeleccionadoFiesta {
  paquete: PaqueteAlquiler;
  cantidad: number;
}

@Component({
  selector: 'app-alquiler-reserva-modal',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, DialogA11yDirective, PasarelaModalComponent],
  template: `
    <div
      class="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#102542]/75 overscroll-contain op-backdrop-enter"
      (click)="intentarCerrar()">
      <div
        appDialogA11y
        [canClose]="!enviando() && !pasarelaAbierta()"
        (escapeClose)="intentarCerrar()"
        class="tdn-card-ticket relative w-full max-w-2xl bg-[#FFF9EE] rounded-t-[28px] sm:rounded-[32px] flex flex-col max-h-[94dvh] overflow-hidden op-sheet-enter"
        (click)="$event.stopPropagation()"
        role="dialog"
        aria-modal="true"
        aria-labelledby="alquiler-modal-titulo">

        <div class="mx-auto mt-2.5 mb-1 h-1.5 w-10 rounded-full bg-[#102542]/20 sm:hidden shrink-0" aria-hidden="true"></div>

        <!-- Header -->
        <div class="flex items-center justify-between gap-3 px-5 pt-3 pb-3.5 sm:px-7 sm:pt-5 sm:pb-4 border-b-2 border-[#102542] bg-white shrink-0">
          <div class="min-w-0">
            <p class="text-xs font-extrabold uppercase tracking-wider text-[#B83118]">Alquiler para Fiestas</p>
            <h3 id="alquiler-modal-titulo" class="font-display text-lg sm:text-xl font-bold text-[#102542] truncate">
              {{ reservaConfirmada() ? 'Reserva Registrada' : 'Completa los datos de tu fiesta' }}
            </h3>
          </div>
          <button
            type="button"
            (click)="intentarCerrar()"
            [disabled]="enviando()"
            aria-label="Cerrar ventana de reserva"
            class="h-11 w-11 shrink-0 grid place-items-center rounded-xl border-2 border-[#102542] bg-white text-[#102542] hover:bg-[#FFD23F] disabled:opacity-40">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.4" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-7 sm:py-5 space-y-5 text-sm">
          @if (reservaConfirmada(); as res) {
            <!-- Confirmación de reserva -->
            <div role="status" class="rounded-2xl bg-[#E3F6EE] border-2 border-[#0B6647] p-5 text-center space-y-2">
              <span class="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#0E7A56] text-white mx-auto" aria-hidden="true">
                <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </span>
              <p class="text-xs font-extrabold uppercase tracking-wider text-[#0B6647]">Código de Reserva</p>
              <p class="font-display text-2xl sm:text-3xl font-bold text-[#102542] tracking-tight select-all">
                {{ res.codigoReserva }}
              </p>
              <p class="text-xs text-[#102542]">
                Hemos enviado el comprobante a <strong>{{ res.correoCliente }}</strong>. Guarda este código para consultar tu reserva cuando quieras.
              </p>
            </div>

            <div class="rounded-2xl border-2 border-[#102542]/20 bg-white p-4 space-y-3 text-xs">
              <div class="flex justify-between gap-2">
                <span class="text-[#435773] font-semibold">Fecha y hora:</span>
                <span class="font-bold text-[#102542]">{{ res.fechaEvento }} · {{ res.horaInicio }} ({{ 4 + (res.horasAdicionales || 0) }}h)</span>
              </div>
              <div class="flex justify-between gap-2">
                <span class="text-[#435773] font-semibold">Lugar:</span>
                <span class="font-bold text-[#102542] text-right">{{ res.municipio }}, {{ res.direccionEvento }}</span>
              </div>
              <div class="border-t border-[#102542]/15 pt-2 space-y-1">
                @for (it of res.items; track it.id) {
                  <div class="flex justify-between gap-2">
                    <span class="text-[#102542]">{{ it.nombrePaquete }} × {{ it.cantidad }}</span>
                    <span class="font-bold text-[#102542] tabular-nums text-right">
                      {{ it.bajoCotizacion ? 'Bajo cotización' : ('$' + (it.subtotal | number)) }}
                      @if ((it.subtotalHorasAdicionales || 0) > 0) {
                        <span class="block text-[11px] font-semibold text-[#0F4C97]">
                          +\${{ it.subtotalHorasAdicionales | number }} (+{{ res.horasAdicionales }}h extra)
                        </span>
                      }
                    </span>
                  </div>
                }
              </div>
              <div class="border-t border-[#102542]/15 pt-2 space-y-1">
                @if ((res.costoHorasAdicionales || 0) > 0) {
                  <div class="flex justify-between">
                    <span class="text-[#435773] font-semibold">Subtotal base (4h):</span>
                    <span class="font-bold text-[#102542] tabular-nums">\${{ (res.subtotalBase ?? 0) | number }} COP</span>
                  </div>
                  <div class="flex justify-between text-[#0F4C97]">
                    <span class="font-semibold">Horas adicionales (+{{ res.horasAdicionales }}h):</span>
                    <span class="font-bold tabular-nums">+\${{ res.costoHorasAdicionales | number }} COP</span>
                  </div>
                }
                <div class="flex justify-between">
                  <span class="text-[#435773] font-semibold">Total estimado:</span>
                  <span class="font-bold text-[#102542] tabular-nums">\${{ res.totalEstimado | number }} COP</span>
                </div>
                <div class="flex justify-between text-[#0B6647]">
                  <span class="font-bold">Pagado hoy:</span>
                  <span class="font-extrabold tabular-nums">\${{ res.montoPagado | number }} COP</span>
                </div>
                <div class="flex justify-between text-[#0F4C97]">
                  <span class="font-bold">Saldo pendiente:</span>
                  <span class="font-extrabold tabular-nums">\${{ res.saldoPendiente | number }} COP</span>
                </div>
              </div>

              @if (res.montoPagado === 0 && res.modalidadPago !== 'POR_COTIZAR') {
                <div data-testid="aviso-pago-pendiente-reserva" class="rounded-xl bg-[#FFF3D1] border border-[#8A4B00]/40 p-3 text-[#8A4B00] font-bold">
                  Pago pendiente de confirmación: tu reserva quedó registrada y será confirmada una vez se valide el pago en línea.
                </div>
              }

              @if (res.requiereCotizacionTransporte || res.requiereCotizacionItems) {
                <div class="rounded-xl bg-[#FFF3D1] border border-[#8A4B00]/30 p-3 text-[#8A4B00] font-semibold">
                  @if (res.requiereCotizacionTransporte) {
                    <p>• El transporte fuera de Armenia se cotizará adicional según la ubicación.</p>
                  }
                  @if (res.requiereCotizacionItems) {
                    <p>• Tu reserva incluye atracciones bajo cotización; nuestro equipo confirmará el valor final.</p>
                  }
                </div>
              }
            </div>

            <div class="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                (click)="copiarCodigo(res.codigoReserva)"
                class="flex-1 min-h-[46px] rounded-xl border-2 border-[#102542] bg-white px-4 py-2.5 text-xs font-extrabold text-[#102542] hover:bg-[#FFD23F]">
                Copiar código
              </button>
              <button
                type="button"
                (click)="finalizar()"
                class="tdn-btn-tactile flex-1 min-h-[46px] rounded-xl bg-[#0F4C97] px-4 py-2.5 text-xs font-extrabold text-white hover:bg-[#0C3A75]">
                Volver a la tienda
              </button>
            </div>
          } @else {
            <!-- Resumen de paquetes elegidos -->
            <div class="rounded-2xl bg-[#F5ECDA] border-2 border-[#102542]/20 p-4 space-y-2.5">
              <div class="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider text-[#102542]">
                <span>Atracciones seleccionadas ({{ totalItems() }})</span>
                <span class="text-[#B83118]">4h + 1 operario incluidos</span>
              </div>
              <div class="divide-y divide-[#102542]/15">
                @for (item of items; track item.paquete.id) {
                  <div class="flex items-center justify-between py-2 text-xs">
                    <div>
                      <span class="font-bold text-[#102542]">{{ item.paquete.nombre }}</span>
                      <span class="text-[#435773] ml-1">× {{ item.cantidad }}</span>
                      @if (!item.paquete.bajoCotizacion && item.paquete.precioHoraAdicional) {
                        <span class="block text-[11px] font-semibold text-[#435773] tabular-nums">
                          Hora extra: +\${{ item.paquete.precioHoraAdicional | number }}/h c/u
                        </span>
                      }
                    </div>
                    <span class="font-bold tabular-nums text-[#0F4C97]">
                      @if (item.paquete.bajoCotizacion || item.paquete.precio == null) {
                        <span class="rounded-md bg-[#FFF3D1] text-[#8A4B00] px-2 py-0.5 text-[11px]">Bajo cotización</span>
                      } @else {
                        \${{ (item.paquete.precio * item.cantidad) | number }} COP
                      }
                    </span>
                  </div>
                }
              </div>
              @if (subtotalBase() > 0 || horasAdicionales() > 0) {
                <div class="border-t border-[#102542]/15 pt-2.5 space-y-1 text-xs">
                  <div class="flex justify-between text-[#435773]">
                    <span>Subtotal base (4h):</span>
                    <span class="font-bold text-[#102542] tabular-nums">\${{ subtotalBase() | number }} COP</span>
                  </div>
                  @if (horasAdicionales() > 0) {
                    <div class="flex justify-between text-[#0F4C97] font-bold">
                      <span>Horas adicionales (+{{ horasAdicionales() }}h):</span>
                      <span class="tabular-nums" data-testid="resumen-costo-horas-extra">
                        {{ costoHorasAdicionales() > 0 ? ('+$' + (costoHorasAdicionales() | number) + ' COP') : 'Por cotizar' }}
                      </span>
                    </div>
                  }
                  <div class="flex justify-between text-[#102542] font-extrabold pt-1 border-t border-dashed border-[#102542]/20">
                    <span>Total estimado:</span>
                    <span class="tabular-nums" data-testid="resumen-total-estimado">\${{ totalEstimado() | number }} COP</span>
                  </div>
                </div>
              }
            </div>

            <!-- Datos del evento -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label for="alq-fecha-input" class="block text-xs font-bold text-[#102542] mb-1">Fecha del evento *</label>
                <input
                  id="alq-fecha-input"
                  type="date"
                  [min]="fechaMinima"
                  [ngModel]="fechaEvento()"
                  (ngModelChange)="fechaEvento.set($event); errorValidacion.set(null)"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>
              <div>
                <label for="alq-hora-input" class="block text-xs font-bold text-[#102542] mb-1">Hora de inicio *</label>
                <input
                  id="alq-hora-input"
                  type="time"
                  [ngModel]="horaInicio()"
                  (ngModelChange)="horaInicio.set($event); errorValidacion.set(null)"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>
              <div>
                <label for="alq-horas-extra-select" class="block text-xs font-bold text-[#102542] mb-1">Horas adicionales</label>
                <select
                  id="alq-horas-extra-select"
                  [ngModel]="horasAdicionales()"
                  (ngModelChange)="horasAdicionales.set(+$event)"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm">
                  <option [value]="0">Solo 4 horas base</option>
                  @for (h of opcionesHorasExtra; track h) {
                    <option [value]="h">
                      +{{ h }} {{ h === 1 ? 'hora' : 'horas' }} ({{ 4 + h }}h total){{ valorUnaHoraExtra() > 0 ? (' · +$' + ((valorUnaHoraExtra() * h) | number)) : '' }}
                    </option>
                  }
                </select>
              </div>
            </div>

            <!-- Municipio y dirección -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="alq-municipio-select" class="block text-xs font-bold text-[#102542] mb-1">Municipio (Quindío) *</label>
                <select
                  id="alq-municipio-select"
                  [ngModel]="municipio()"
                  (ngModelChange)="municipio.set($event)"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm">
                  @for (m of municipios; track m) {
                    <option [value]="m">{{ m }}</option>
                  }
                </select>
              </div>
              <div>
                <label for="alq-direccion-input" class="block text-xs font-bold text-[#102542] mb-1">Dirección del evento *</label>
                <input
                  id="alq-direccion-input"
                  type="text"
                  [attr.aria-invalid]="intentoEnvio() && direccionEvento().trim().length < 4"
                  [ngModel]="direccionEvento()"
                  (ngModelChange)="direccionEvento.set($event); errorValidacion.set(null)"
                  placeholder="Barrio, conjunto, finca o salón"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>
            </div>

            @if (esArmenia()) {
              <div class="rounded-xl bg-[#E3F6EE] border border-[#0B6647]/30 px-3.5 py-2.5 text-xs font-bold text-[#0B6647]">
                Transporte en Armenia incluido gratis dentro de tu paquete.
              </div>
            } @else {
              <div class="rounded-xl bg-[#FFF3D1] border border-[#8A4B00]/30 px-3.5 py-2.5 text-xs font-bold text-[#8A4B00]">
                Transporte a {{ municipio() }}: se cotizará adicional según la ubicación exacta del evento.
              </div>
            }

            <!-- Datos de contacto -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label for="alq-nombre-input" class="block text-xs font-bold text-[#102542] mb-1">Nombre completo *</label>
                <input
                  id="alq-nombre-input"
                  type="text"
                  autocomplete="name"
                  [attr.aria-invalid]="intentoEnvio() && nombreCliente().trim().length < 3"
                  [ngModel]="nombreCliente()"
                  (ngModelChange)="nombreCliente.set($event); errorValidacion.set(null)"
                  placeholder="Nombre del responsable"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>
              <div>
                <label for="alq-doc-input" class="block text-xs font-bold text-[#102542] mb-1">Cédula / Documento *</label>
                <input
                  id="alq-doc-input"
                  type="text"
                  inputmode="numeric"
                  [attr.aria-invalid]="intentoEnvio() && documentoCliente().trim().length < 5"
                  [ngModel]="documentoCliente()"
                  (ngModelChange)="documentoCliente.set($event); errorValidacion.set(null)"
                  placeholder="Ej. 1094888123"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>
              <div>
                <label for="alq-tel-input" class="block text-xs font-bold text-[#102542] mb-1">Teléfono / Celular *</label>
                <input
                  id="alq-tel-input"
                  type="tel"
                  inputmode="tel"
                  autocomplete="tel"
                  [attr.aria-invalid]="intentoEnvio() && telefonoCliente().trim().length < 7"
                  [ngModel]="telefonoCliente()"
                  (ngModelChange)="telefonoCliente.set($event); errorValidacion.set(null)"
                  placeholder="318 822 3667"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>
              <div>
                <label for="alq-correo-input" class="block text-xs font-bold text-[#102542] mb-1">Correo electrónico *</label>
                <input
                  id="alq-correo-input"
                  type="email"
                  inputmode="email"
                  autocomplete="email"
                  [attr.aria-invalid]="intentoEnvio() && !emailValido()"
                  [ngModel]="correoCliente()"
                  (ngModelChange)="correoCliente.set($event); errorValidacion.set(null)"
                  placeholder="correo@ejemplo.com"
                  class="w-full min-h-[44px] px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm" />
              </div>
            </div>

            <div>
              <label for="alq-notas-textarea" class="block text-xs font-bold text-[#102542] mb-1">Notas adicionales (espacio, toma eléctrica, niños invitados)</label>
              <textarea
                id="alq-notas-textarea"
                rows="2"
                [ngModel]="observaciones()"
                (ngModelChange)="observaciones.set($event)"
                placeholder="Ej. Jardín amplio con toma 110V disponible"
                class="w-full px-3 py-2 rounded-xl border-2 border-[#102542]/25 bg-white text-[#102542] text-base sm:text-sm"></textarea>
            </div>

            <!-- Honeypot oculto anti-bot -->
            <input type="text" class="hidden" tabindex="-1" autocomplete="off" [ngModel]="website()" (ngModelChange)="website.set($event)" aria-hidden="true" />

            <!-- Modalidad de pago -->
            @if (totalEstimado() > 0) {
              <div class="space-y-2">
                <p class="block text-xs font-extrabold uppercase tracking-wider text-[#0F4C97]">Modalidad de pago en línea</p>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    (click)="modalidadPago.set('ANTICIPO')"
                    [attr.aria-pressed]="modalidadPago() === 'ANTICIPO'"
                    [class]="modalidadPago() === 'ANTICIPO'
                      ? 'border-[#102542] bg-[#E6F0FF]'
                      : 'border-[#102542]/25 bg-white hover:border-[#102542]'"
                    class="rounded-2xl border-2 p-3.5 text-left transition-colors">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-extrabold text-[#102542]">Anticipo {{ porcentajeAnticipo() }}%</span>
                      <span class="text-sm font-black text-[#B83118] tabular-nums">\${{ montoAnticipo() | number }}</span>
                    </div>
                    <p class="text-xs text-[#435773] mt-1">
                      Reserva tu fecha hoy y paga el saldo (\${{ (totalEstimado() - montoAnticipo()) | number }}) el día del evento.
                    </p>
                  </button>

                  <button
                    type="button"
                    (click)="modalidadPago.set('TOTAL')"
                    [attr.aria-pressed]="modalidadPago() === 'TOTAL'"
                    [class]="modalidadPago() === 'TOTAL'
                      ? 'border-[#102542] bg-[#E6F0FF]'
                      : 'border-[#102542]/25 bg-white hover:border-[#102542]'"
                    class="rounded-2xl border-2 p-3.5 text-left transition-colors">
                    <div class="flex items-center justify-between">
                      <span class="text-xs font-extrabold text-[#102542]">Pago Total 100%</span>
                      <span class="text-sm font-black text-[#0B6647] tabular-nums">\${{ totalEstimado() | number }}</span>
                    </div>
                    <p class="text-xs text-[#435773] mt-1">
                      Deja tu fiesta 100% paga desde ahora sin saldo pendiente.
                    </p>
                  </button>
                </div>
              </div>
            } @else {
              <div class="rounded-2xl bg-[#FFF3D1] border-2 border-[#8A4B00]/30 p-4 text-xs text-[#8A4B00]">
                <p class="font-extrabold">Solicitud Bajo Cotización</p>
                <p class="mt-1 font-medium">Las atracciones elegidas requieren validación de logística y espacio. No debes pagar ahora; enviaremos tu cotización formal al correo.</p>
              </div>
            }

            @if (errorValidacion()) {
              <p role="alert" class="rounded-xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-3 text-xs font-bold text-[#B91C1C]">
                {{ errorValidacion() }}
              </p>
            }
          }
        </div>

        <!-- Footer -->
        @if (!reservaConfirmada()) {
          <div class="px-5 pt-3.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-7 sm:py-4 border-t-2 border-[#102542] bg-white shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-[#435773] block">
                {{ totalEstimado() > 0 ? 'A pagar ahora' : 'Cotización sin costo' }}
              </span>
              <span class="font-display text-xl font-bold text-[#102542] tabular-nums">
                {{ totalEstimado() > 0 ? ('$' + (montoAPagarHoy() | number) + ' COP') : 'Por cotizar' }}
              </span>
            </div>

            <button
              type="button"
              (click)="continuarReserva()"
              [disabled]="enviando()"
              class="tdn-btn-tactile min-h-[48px] px-6 py-3 rounded-xl bg-[#C9381E] hover:bg-[#A82B14] text-white text-sm font-extrabold disabled:opacity-50">
              @if (enviando()) {
                <span role="status">Registrando reserva…</span>
              } @else if (totalEstimado() > 0) {
                <span>Ir a la pasarela de pago</span>
              } @else {
                <span>Enviar solicitud de cotización</span>
              }
            </button>
          </div>
        }
      </div>
    </div>

    @if (pasarelaAbierta()) {
      <app-pasarela-modal
        [totalPagar]="montoAPagarHoy()"
        (pagoCompletado)="enviarReservaConPago($event)"
        (cancelar)="pasarelaAbierta.set(false)" />
    }
  `
})
export class AlquilerReservaModalComponent {
  private readonly tiendaService = inject(TiendaService);
  private readonly notificationService = inject(NotificationService);
  private readonly el = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);

  private readonly _items = signal<ItemSeleccionadoFiesta[]>([]);
  private readonly _configPublica = signal<TiendaConfigPublica | null>(null);

  @Input({ required: true })
  set items(val: ItemSeleccionadoFiesta[]) {
    this._items.set(val || []);
  }
  get items(): ItemSeleccionadoFiesta[] {
    return this._items();
  }

  @Input({ required: true })
  set configPublica(val: TiendaConfigPublica) {
    this._configPublica.set(val);
  }
  get configPublica(): TiendaConfigPublica {
    return this._configPublica()!;
  }

  @Output() readonly cerrar = new EventEmitter<void>();
  @Output() readonly reservaCompletada = new EventEmitter<ReservaAlquilerResponse>();

  readonly fechaMinima = getLocalDateIso();
  readonly municipios = MUNICIPIOS_QUINDIO;
  readonly opcionesHorasExtra = [1, 2, 3, 4];

  readonly fechaEvento = signal<string>(getLocalDateIso());
  readonly horaInicio = signal<string>('14:00');
  readonly horasAdicionales = signal<number>(0);
  readonly municipio = signal<string>('Armenia');
  readonly direccionEvento = signal<string>('');
  readonly nombreCliente = signal<string>('');
  readonly documentoCliente = signal<string>('');
  readonly telefonoCliente = signal<string>('');
  readonly correoCliente = signal<string>('');
  readonly observaciones = signal<string>('');
  readonly website = signal<string>('');
  readonly modalidadPago = signal<ModalidadPagoAlquiler>('ANTICIPO');

  readonly pasarelaAbierta = signal<boolean>(false);
  readonly enviando = signal<boolean>(false);
  readonly intentoEnvio = signal<boolean>(false);
  readonly errorValidacion = signal<string | null>(null);
  readonly reservaConfirmada = signal<ReservaAlquilerResponse | null>(null);

  readonly totalItems = computed(() =>
    this._items().reduce((acc, it) => acc + it.cantidad, 0)
  );

  readonly subtotalBase = computed(() =>
    this._items().reduce((acc, it) => {
      if (it.paquete.bajoCotizacion || it.paquete.precio == null) return acc;
      return acc + Number(it.paquete.precio) * it.cantidad;
    }, 0)
  );

  readonly valorUnaHoraExtra = computed(() =>
    this._items().reduce((acc, it) => {
      if (it.paquete.bajoCotizacion || it.paquete.precio == null || !it.paquete.precioHoraAdicional) return acc;
      return acc + Number(it.paquete.precioHoraAdicional) * it.cantidad;
    }, 0)
  );

  readonly costoHorasAdicionales = computed(() =>
    this.valorUnaHoraExtra() * (this.horasAdicionales() || 0)
  );

  readonly totalEstimado = computed(() =>
    this.subtotalBase() + this.costoHorasAdicionales()
  );

  readonly porcentajeAnticipo = computed(() => this._configPublica()?.porcentajeAnticipoAlquiler || 50);

  readonly montoAnticipo = computed(() =>
    Math.round((this.totalEstimado() * this.porcentajeAnticipo()) / 100)
  );

  readonly montoAPagarHoy = computed(() => {
    if (this.totalEstimado() <= 0) return 0;
    return this.modalidadPago() === 'TOTAL' ? this.totalEstimado() : this.montoAnticipo();
  });

  readonly esArmenia = computed(() =>
    this.municipio().trim().toLowerCase() === 'armenia'
  );

  emailValido(): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.correoCliente().trim());
  }

  readonly formularioValido = computed(() => {
    return (
      this._items().length > 0 &&
      this.fechaEvento().trim().length > 0 &&
      this.horaInicio().trim().length > 0 &&
      this.municipio().trim().length > 0 &&
      this.direccionEvento().trim().length >= 4 &&
      this.nombreCliente().trim().length >= 3 &&
      this.documentoCliente().trim().length >= 5 &&
      this.telefonoCliente().trim().length >= 7 &&
      this.emailValido()
    );
  });

  intentarCerrar(): void {
    if (!this.enviando() && !this.pasarelaAbierta()) {
      this.cerrar.emit();
    }
  }

  continuarReserva(): void {
    if (this.enviando()) return;
    this.intentoEnvio.set(true);

    if (!this.formularioValido()) {
      if (this.direccionEvento().trim().length < 4) {
        this.errorValidacion.set('Ingresa la dirección del evento (mínimo 4 caracteres).');
        this.enfocar('#alq-direccion-input');
        return;
      }
      if (this.nombreCliente().trim().length < 3) {
        this.errorValidacion.set('Ingresa el nombre completo del responsable.');
        this.enfocar('#alq-nombre-input');
        return;
      }
      if (this.documentoCliente().trim().length < 5) {
        this.errorValidacion.set('Ingresa un número de cédula o documento válido.');
        this.enfocar('#alq-doc-input');
        return;
      }
      if (this.telefonoCliente().trim().length < 7) {
        this.errorValidacion.set('Ingresa un teléfono o celular de contacto válido.');
        this.enfocar('#alq-tel-input');
        return;
      }
      this.errorValidacion.set('Ingresa un correo electrónico válido para enviarte la confirmación.');
      this.enfocar('#alq-correo-input');
      return;
    }

    this.errorValidacion.set(null);
    if (this.totalEstimado() > 0) {
      this.pasarelaAbierta.set(true);
    } else {
      this.enviarReserva('POR_COTIZAR', null, null);
    }
  }

  private enfocar(selector: string): void {
    (this.el.nativeElement.querySelector(selector) as HTMLElement | null)?.focus();
  }

  enviarReservaConPago(pago: ResultadoPagoSimulado): void {
    this.pasarelaAbierta.set(false);
    this.enviarReserva(this.modalidadPago(), pago.metodo, pago.codigoReferencia);
  }

  private enviarReserva(
    modalidad: ModalidadPagoAlquiler,
    metodoPago: string | null,
    codigoReferenciaPago: string | null
  ): void {
    this.enviando.set(true);
    this.tiendaService
      .crearReservaAlquiler({
        nombreCliente: this.nombreCliente().trim(),
        documentoCliente: this.documentoCliente().trim(),
        telefonoCliente: this.telefonoCliente().trim(),
        correoCliente: this.correoCliente().trim(),
        fechaEvento: this.fechaEvento(),
        horaInicio: this.horaInicio(),
        horasAdicionales: this.horasAdicionales(),
        municipio: this.municipio(),
        direccionEvento: this.direccionEvento().trim(),
        observaciones: this.observaciones().trim() || null,
        modalidadPago: modalidad,
        metodoPago,
        codigoReferenciaPago,
        items: this.items.map((it) => ({ paqueteId: it.paquete.id, cantidad: it.cantidad })),
        website: this.website() || null
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.enviando.set(false);
          this.reservaConfirmada.set(res);
          this.notificationService.success(`¡Reserva ${res.codigoReserva} registrada!`);
          this.reservaCompletada.emit(res);
        },
        error: (err) => {
          this.enviando.set(false);
          this.notificationService.error(
            err.error?.detalles || err.error?.mensaje || 'No se pudo registrar la reserva.'
          );
        }
      });
  }

  copiarCodigo(codigo: string): void {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(codigo)
        .then(() => {
          this.notificationService.success('Código copiado al portapapeles.');
        })
        .catch(() => {
          this.notificationService.warn('No se pudo copiar automáticamente el código.');
        });
    }
  }

  finalizar(): void {
    this.cerrar.emit();
  }
}
