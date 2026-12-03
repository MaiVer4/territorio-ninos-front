import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  CatalogoAtraccionOnline,
  TarifaEventoItem,
  TarifaTiempoItem
} from '../../../../core/models/tienda.model';
import {
  FiltroCategoriaTienda,
  calcularPrecioDesde,
  cardColorClass,
  obtenerTarifaSeleccionadaAtraccion
} from '../../../../core/utils/tienda.util';
import { resolverImagenAtraccion } from '../../../../core/utils/imagenes-parque.util';
import { RevealOnScrollDirective } from '../../../../shared/directives/reveal-on-scroll.directive';
import { FlipIndicatorDirective } from '../../../../shared/directives/flip-indicator.directive';
import { NumericPulseDirective } from '../../../../shared/directives/numeric-pulse.directive';

/**
 * Vitrina asimétrica de atracciones con estética de boletos troquelados, fotos reales y selector rápido de tarifas.
 */
@Component({
  selector: 'app-tienda-catalogo-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RevealOnScrollDirective, FlipIndicatorDirective, NumericPulseDirective],
  template: `
    <section id="atracciones" class="scroll-mt-24 bg-[#FFF9EE] px-4 pt-6 pb-16 sm:px-6 sm:pt-10 sm:pb-24 lg:px-8">
      <div class="mx-auto max-w-[1360px]">

        <!-- Banderines de Feria Temáticos -->
        <div class="tdn-bunting-drop mb-6 flex items-center gap-2 overflow-hidden" aria-hidden="true">
          <svg viewBox="0 0 1200 28" fill="none" class="h-6 w-full min-w-[600px]" preserveAspectRatio="none">
            <path d="M0 2H1200" stroke="#102542" stroke-width="2" />
            <polygon points="20,2 65,2 42.5,24" fill="#C9381E" stroke="#102542" stroke-width="2" />
            <polygon points="85,2 130,2 107.5,24" fill="#FFD23F" stroke="#102542" stroke-width="2" />
            <polygon points="150,2 195,2 172.5,24" fill="#0F4C97" stroke="#102542" stroke-width="2" />
            <polygon points="215,2 260,2 237.5,24" fill="#0E7A56" stroke="#102542" stroke-width="2" />
            <polygon points="280,2 325,2 302.5,24" fill="#C9381E" stroke="#102542" stroke-width="2" />
            <polygon points="345,2 390,2 367.5,24" fill="#FFD23F" stroke="#102542" stroke-width="2" />
            <polygon points="410,2 455,2 432.5,24" fill="#0F4C97" stroke="#102542" stroke-width="2" />
            <polygon points="475,2 520,2 497.5,24" fill="#9E1B5E" stroke="#102542" stroke-width="2" />
            <polygon points="540,2 585,2 562.5,24" fill="#FFD23F" stroke="#102542" stroke-width="2" />
            <polygon points="605,2 650,2 627.5,24" fill="#C9381E" stroke="#102542" stroke-width="2" />
            <polygon points="670,2 715,2 692.5,24" fill="#0F4C97" stroke="#102542" stroke-width="2" />
            <polygon points="735,2 780,2 757.5,24" fill="#0E7A56" stroke="#102542" stroke-width="2" />
            <polygon points="800,2 845,2 822.5,24" fill="#FFD23F" stroke="#102542" stroke-width="2" />
            <polygon points="865,2 910,2 887.5,24" fill="#C9381E" stroke="#102542" stroke-width="2" />
            <polygon points="930,2 975,2 952.5,24" fill="#0F4C97" stroke="#102542" stroke-width="2" />
            <polygon points="995,2 1040,2 1017.5,24" fill="#9E1B5E" stroke="#102542" stroke-width="2" />
            <polygon points="1060,2 1105,2 1082.5,24" fill="#FFD23F" stroke="#102542" stroke-width="2" />
            <polygon points="1125,2 1170,2 1147.5,24" fill="#0E7A56" stroke="#102542" stroke-width="2" />
          </svg>
        </div>

        <div
          appRevealOnScroll
          revealVariant="clean"
          class="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p class="text-xs font-extrabold uppercase tracking-wider text-[#B83118]">Mapa de atracciones del parque</p>
            <h2 class="mt-1 font-display text-[32px] font-bold leading-tight text-[#102542] sm:text-5xl">
              Elige tu próxima parada
            </h2>
          </div>
          <p class="max-w-md text-sm leading-relaxed text-[#435773]">
            Cada atracción opera con aforo controlado en vivo y acompañamiento de nuestros operarios. Selecciona tu tarifa y lleva la boleta directo a Tu Boletera.
          </p>
        </div>

        <!-- Filtros por categoría con aria-pressed -->
        <div
          [appFlipIndicator]="filtroActivo"
          class="mt-7 flex items-center gap-2 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 sm:flex-wrap scrollbar-none snap-x snap-mandatory" role="group" aria-label="Filtrar atracciones por modalidad o edad">
          <button
            type="button"
            [attr.aria-pressed]="filtroActivo === 'TODAS'"
            (click)="filtroChange.emit('TODAS')"
            [class]="filtroActivo === 'TODAS'
              ? 'bg-[#102542] text-white border-[#102542]'
              : 'bg-white text-[#102542] border-[#102542]/25 hover:border-[#102542]'"
            class="min-h-[44px] px-4 py-2 rounded-xl border-2 text-xs font-extrabold shrink-0 snap-start transition-colors tabular-nums">
            Todas ({{ totalAtracciones }})
          </button>
          <button
            type="button"
            [attr.aria-pressed]="filtroActivo === 'TIEMPO'"
            (click)="filtroChange.emit('TIEMPO')"
            [class]="filtroActivo === 'TIEMPO'
              ? 'bg-[#102542] text-white border-[#102542]'
              : 'bg-white text-[#102542] border-[#102542]/25 hover:border-[#102542]'"
            class="min-h-[44px] px-4 py-2 rounded-xl border-2 text-xs font-extrabold shrink-0 snap-start transition-colors">
            Por tiempo
          </button>
          <button
            type="button"
            [attr.aria-pressed]="filtroActivo === 'CAIDAS'"
            (click)="filtroChange.emit('CAIDAS')"
            [class]="filtroActivo === 'CAIDAS'
              ? 'bg-[#102542] text-white border-[#102542]'
              : 'bg-white text-[#102542] border-[#102542]/25 hover:border-[#102542]'"
            class="min-h-[44px] px-4 py-2 rounded-xl border-2 text-xs font-extrabold shrink-0 snap-start transition-colors">
            Por intentos / retos
          </button>
          <button
            type="button"
            [attr.aria-pressed]="filtroActivo === 'PEQUENOS'"
            (click)="filtroChange.emit('PEQUENOS')"
            [class]="filtroActivo === 'PEQUENOS'
              ? 'bg-[#102542] text-white border-[#102542]'
              : 'bg-white text-[#102542] border-[#102542]/25 hover:border-[#102542]'"
            class="min-h-[44px] px-4 py-2 rounded-xl border-2 text-xs font-extrabold shrink-0 snap-start transition-colors">
            Pequeños (1 a 3 años)
          </button>
          <button
            type="button"
            [attr.aria-pressed]="filtroActivo === 'GRANDES'"
            (click)="filtroChange.emit('GRANDES')"
            [class]="filtroActivo === 'GRANDES'
              ? 'bg-[#102542] text-white border-[#102542]'
              : 'bg-white text-[#102542] border-[#102542]/25 hover:border-[#102542]'"
            class="min-h-[44px] px-4 py-2 rounded-xl border-2 text-xs font-extrabold shrink-0 snap-start transition-colors">
            Niños (4+ años)
          </button>
        </div>

        <!-- Grilla asimétrica de boletos de atracción -->
        <div class="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          @for (atr of atraccionesFiltradas; track atr.id; let idx = $index) {
            <article
              appRevealOnScroll
              revealVariant="ticket"
              [revealDelay]="(idx % 3) * 85"
              [class.lg:col-span-2]="idx === 0 && atraccionesFiltradas.length >= 2"
              class="tdn-card-ticket tdn-card-interactive flex flex-col justify-between overflow-hidden rounded-[26px] bg-white">

              <!-- Cinta Superior de Color WCAG AA -->
              <div
                [class]="colorClass(idx)"
                class="flex items-center justify-between gap-3 px-5 py-3 border-b-2 border-[#102542]">
                <span class="font-display text-sm font-bold tracking-wide uppercase">
                  {{ atr.tipoAtraccion === 'EVENTOS_CAIDAS' ? 'Atracción por retos' : 'Zona de juego por tiempo' }}
                </span>
                <span class="inline-flex items-center gap-1.5 rounded-lg border-2 border-[#102542] bg-[#E3F6EE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B6647] tabular-nums">
                  <span class="h-1.5 w-1.5 rounded-full bg-[#0B6647]" aria-hidden="true"></span>
                  {{ atr.cuposLibres }} cupos libres
                </span>
              </div>

              <!-- Cuerpo principal: asimétrico en la tarjeta destacada #1 -->
              <div
                [class.lg:grid]="idx === 0 && atraccionesFiltradas.length >= 2"
                [class.lg:grid-cols-[1.15fr_1fr]]="idx === 0 && atraccionesFiltradas.length >= 2"
                class="flex-1 flex flex-col">

                <!-- Fotografía real del parque con outline-black/10 -->
                <div class="p-4 sm:p-5 pb-0 lg:pb-4">
                  @if (obtenerImagenAtraccion(atr); as imgUrl) {
                    <div class="tdn-reveal-media relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#F5ECDA] outline outline-1 -outline-offset-1 outline-black/10">
                      <img
                        [src]="imgUrl"
                        [alt]="atr.nombre"
                        width="640"
                        height="400"
                        loading="lazy"
                        decoding="async"
                        class="h-full w-full object-cover object-center motion-safe:transition-transform duration-300 hover:scale-[1.03]" />
                    </div>
                  } @else {
                    <div class="flex aspect-[16/10] w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#102542]/25 bg-[#F5ECDA] p-4 text-center">
                      <span class="font-display text-xl font-bold text-[#102542]">{{ atr.nombre }}</span>
                      <span class="mt-1 text-xs font-semibold text-[#435773]">Atracción disponible hoy en el parque</span>
                    </div>
                  }
                </div>

                <!-- Información, edad y selector de tarifas -->
                <div class="flex flex-1 flex-col justify-between p-4 sm:p-5">
                  <div>
                    <div class="flex items-start justify-between gap-3">
                      <h3 class="font-display text-2xl font-bold text-[#102542]">
                        {{ atr.nombre }}
                      </h3>
                      <span class="shrink-0 rounded-lg bg-[#F5ECDA] px-2.5 py-1 text-xs font-extrabold text-[#102542] tabular-nums">
                        Desde \${{ precioDesde(atr) | number }}
                      </span>
                    </div>

                    <p class="mt-1.5 text-sm leading-relaxed text-[#435773]">
                      {{ atr.descripcion || 'Diversión al aire libre supervisada por nuestros operarios.' }}
                    </p>

                    <p class="mt-2.5 text-xs font-bold text-[#102542] tabular-nums">
                      Edad: {{ atr.edadMinima }} a {{ atr.edadMaxima }} años · Aforo máximo {{ atr.capacidadMaxima }} niños
                    </p>

                    @if (atr.tarifasTiempo.length) {
                      <div
                        [appFlipIndicator]="obtenerTarifaActual(atr)?.id"
                        class="mt-4 flex flex-wrap gap-2">
                        @for (tarifa of atr.tarifasTiempo; track tarifa.id) {
                          <button
                            type="button"
                            (click)="seleccionarTarifa.emit({ atraccionId: atr.id, tarifa })"
                            [attr.aria-pressed]="obtenerTarifaActual(atr)?.id === tarifa.id"
                            [class]="obtenerTarifaActual(atr)?.id === tarifa.id
                              ? 'bg-[#0F4C97] text-white border-[#102542]'
                              : 'bg-[#FFF9EE] text-[#102542] border-[#102542]/25 hover:border-[#102542]'"
                            class="min-h-[40px] px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold tabular-nums transition-colors">
                            {{ tarifa.duracionMinutos }} min · \${{ tarifa.precio | number }}
                          </button>
                        }
                      </div>
                    } @else if (atr.tarifasEvento.length) {
                      <div
                        [appFlipIndicator]="obtenerTarifaActual(atr)?.id"
                        class="mt-4 flex flex-wrap gap-2">
                        @for (tarifa of atr.tarifasEvento; track tarifa.id) {
                          <button
                            type="button"
                            (click)="seleccionarTarifa.emit({ atraccionId: atr.id, tarifa })"
                            [attr.aria-pressed]="obtenerTarifaActual(atr)?.id === tarifa.id"
                            [class]="obtenerTarifaActual(atr)?.id === tarifa.id
                              ? 'bg-[#0F4C97] text-white border-[#102542]'
                              : 'bg-[#FFF9EE] text-[#102542] border-[#102542]/25 hover:border-[#102542]'"
                            class="min-h-[40px] px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold tabular-nums transition-colors">
                            {{ tarifa.intentos }} caídas · \${{ tarifa.precio | number }}
                          </button>
                        }
                      </div>
                    }
                  </div>
                </div>
              </div>

              <!-- Talonario inferior troquelado -->
              <div class="tdn-ticket-perforation bg-[#FFF9EE] px-4 py-4 sm:px-5" style="--notch-bg: #FFF9EE;">
                <div class="mb-3 flex items-center justify-between gap-3">
                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      (click)="cambiarCantidad.emit({ atraccionId: atr.id, delta: -1 })"
                      [disabled]="obtenerCantidad(atr.id) <= 1"
                      class="h-11 w-11 grid place-items-center rounded-xl border-2 border-[#102542] bg-white font-black text-base text-[#102542] hover:bg-[#FFD23F] disabled:opacity-40"
                      aria-label="Restar una boleta">
                      -
                    </button>
                    <span
                      [appNumericPulse]="obtenerCantidad(atr.id)"
                      class="inline-block min-w-8 text-center font-display text-lg font-bold text-[#102542] tabular-nums">
                      {{ obtenerCantidad(atr.id) }}
                    </span>
                    <button
                      type="button"
                      (click)="cambiarCantidad.emit({ atraccionId: atr.id, delta: 1 })"
                      [disabled]="obtenerCantidad(atr.id) >= 10"
                      class="h-11 w-11 grid place-items-center rounded-xl border-2 border-[#102542] bg-[#0F4C97] font-black text-base text-white hover:bg-[#0C3A75] disabled:opacity-40"
                      aria-label="Sumar una boleta">
                      +
                    </button>
                  </div>

                  <div class="text-right">
                    <span class="block text-[11px] font-bold uppercase tracking-wider text-[#435773]">Subtotal</span>
                    <span
                      [appNumericPulse]="obtenerSubtotal(atr)"
                      class="inline-block font-display text-xl font-bold text-[#102542] tabular-nums">
                      \${{ obtenerSubtotal(atr) | number }} COP
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  (click)="agregarDirecto.emit(atr)"
                  class="tdn-btn-tactile flex w-full min-h-[48px] items-center justify-center rounded-xl bg-[#C9381E] hover:bg-[#A82B14] px-5 py-3 text-sm font-extrabold text-white">
                  <span>Agregar a Tu Boletera</span>
                </button>

                <div class="mt-2.5 flex items-center justify-between gap-2 text-xs font-bold text-[#0F4C97]">
                  <button
                    type="button"
                    (click)="abrirModal.emit(atr)"
                    class="min-h-[44px] px-1 hover:text-[#B83118] underline underline-offset-4">
                    Asignar menor
                  </button>
                  <button
                    type="button"
                    (click)="abrirNormas.emit(atr)"
                    class="min-h-[44px] px-1 hover:text-[#B83118] underline underline-offset-4">
                    Normas de seguridad
                  </button>
                </div>
              </div>

            </article>
          } @empty {
            <div class="tdn-card-ticket col-span-full rounded-[26px] bg-white p-8 text-center space-y-3">
              <p class="font-display text-xl font-bold text-[#102542]">No hay atracciones en esta categoría</p>
              <p class="text-sm text-[#435773] max-w-md mx-auto">
                Prueba con otro filtro para ver las atracciones disponibles hoy en el parque.
              </p>
              <button
                type="button"
                (click)="filtroChange.emit('TODAS')"
                class="tdn-btn-tactile min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FFD23F] text-[#102542] text-xs font-extrabold">
                Ver todas las atracciones
              </button>
            </div>
          }
        </div>

      </div>
    </section>
  `
})
export class TiendaCatalogoGridComponent {
  @Input() atraccionesFiltradas: CatalogoAtraccionOnline[] = [];
  @Input() totalAtracciones = 0;
  @Input() filtroActivo: FiltroCategoriaTienda = 'TODAS';
  @Input() tarifasSeleccionadas: Record<number, TarifaTiempoItem | TarifaEventoItem> = {};
  @Input() cantidades: Record<number, number> = {};

  @Output() readonly filtroChange = new EventEmitter<FiltroCategoriaTienda>();
  @Output() readonly seleccionarTarifa = new EventEmitter<{
    atraccionId: number;
    tarifa: TarifaTiempoItem | TarifaEventoItem;
  }>();
  @Output() readonly cambiarCantidad = new EventEmitter<{ atraccionId: number; delta: number }>();
  @Output() readonly agregarDirecto = new EventEmitter<CatalogoAtraccionOnline>();
  @Output() readonly abrirModal = new EventEmitter<CatalogoAtraccionOnline>();
  @Output() readonly abrirNormas = new EventEmitter<CatalogoAtraccionOnline>();

  colorClass(idx: number): string {
    return cardColorClass(idx);
  }

  obtenerImagenAtraccion(atr: CatalogoAtraccionOnline): string | null {
    return resolverImagenAtraccion(atr.nombre, atr.imagenUrl);
  }

  obtenerTarifaActual(atr: CatalogoAtraccionOnline): TarifaTiempoItem | TarifaEventoItem | null {
    return obtenerTarifaSeleccionadaAtraccion(atr, this.tarifasSeleccionadas[atr.id]);
  }

  obtenerCantidad(atraccionId: number): number {
    return this.cantidades[atraccionId] || 1;
  }

  precioDesde(atr: CatalogoAtraccionOnline): number {
    return calcularPrecioDesde(atr);
  }

  obtenerSubtotal(atr: CatalogoAtraccionOnline): number {
    const tarifa = this.obtenerTarifaActual(atr);
    const cantidad = this.obtenerCantidad(atr.id);
    const precioUnitario = tarifa?.precio || calcularPrecioDesde(atr);
    return precioUnitario * cantidad;
  }
}
