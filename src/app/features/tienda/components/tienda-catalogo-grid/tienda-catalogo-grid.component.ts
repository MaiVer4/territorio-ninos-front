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

/**
 * Grilla interactiva del catálogo de atracciones con filtros por categoría/edad y selector rápido de tarifas.
 */
@Component({
  selector: 'app-tienda-catalogo-grid',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <section id="atracciones" class="bg-[#193c72] px-5 py-20 text-white lg:px-8 lg:py-28">
      <div class="mx-auto max-w-[1240px]">

        <div class="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <p class="mb-3 text-xs font-black uppercase tracking-[.2em] text-[#f7c94a]">Hay un mundo por descubrir</p>
            <h2 class="font-display text-4xl font-black tracking-tight sm:text-5xl">Diversión a su medida</h2>
          </div>
          <p class="max-w-sm text-sm leading-relaxed text-white/70">
            Atracciones acolchadas y seguras, supervisadas por personal capacitado para que los niños disfruten con tranquilidad.
          </p>
        </div>

        <div class="mt-10 flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtrar atracciones">
          <button
            type="button"
            (click)="filtroChange.emit('TODAS')"
            [class]="filtroActivo === 'TODAS'
              ? 'bg-white text-[#193c72] shadow-sm'
              : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
            class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
            Todas ({{ totalAtracciones }})
          </button>
          <button
            type="button"
            (click)="filtroChange.emit('TIEMPO')"
            [class]="filtroActivo === 'TIEMPO'
              ? 'bg-white text-[#193c72] shadow-sm'
              : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
            class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
            ⏱️ Por Tiempo
          </button>
          <button
            type="button"
            (click)="filtroChange.emit('CAIDAS')"
            [class]="filtroActivo === 'CAIDAS'
              ? 'bg-white text-[#193c72] shadow-sm'
              : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
            class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
            🎯 Por Intentos / Retos
          </button>
          <button
            type="button"
            (click)="filtroChange.emit('PEQUENOS')"
            [class]="filtroActivo === 'PEQUENOS'
              ? 'bg-white text-[#193c72] shadow-sm'
              : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
            class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
            👶 Pequeños (1 a 3 años)
          </button>
          <button
            type="button"
            (click)="filtroChange.emit('GRANDES')"
            [class]="filtroActivo === 'GRANDES'
              ? 'bg-white text-[#193c72] shadow-sm'
              : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
            class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
            🧒 Niños (4+ años)
          </button>
        </div>

        <div class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          @for (atr of atraccionesFiltradas; track atr.id; let idx = $index) {
            <article
              [class]="colorClass(idx)"
              class="group flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[28px] p-6 shadow-xl border border-transparent motion-safe:transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-1.5">

              <div>
                <div class="flex items-start justify-between">
                  <span class="text-xs font-black tracking-widest opacity-75">0{{ idx + 1 }}</span>
                  <span class="inline-flex items-center gap-1 rounded-full bg-black/15 px-2.5 py-1 text-[10px] font-bold">
                    <span class="h-1.5 w-1.5 rounded-full bg-emerald-300"></span>
                    {{ atr.cuposLibres }} cupos libres
                  </span>
                </div>

                <div class="my-5 flex h-20 items-center justify-center">
                  @if (idx % 3 === 0) {
                    <div class="h-16 w-16 rounded-full border-[8px] border-white/40 shadow-[0_0_0_8px_rgba(255,255,255,.12)]"></div>
                  } @else if (idx % 3 === 1) {
                    <div class="relative h-[72px] w-[72px] rounded-full border-4 border-white/40">
                      <span class="absolute left-1/2 top-1/2 h-20 w-1 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-white/25"></span>
                      <span class="absolute left-1/2 top-1/2 h-20 w-1 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-white/25"></span>
                    </div>
                  } @else {
                    <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="opacity-80">
                      <path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4L12 3Z" />
                      <path d="m18.5 14 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
                    </svg>
                  }
                </div>

                <h3 class="font-display text-2xl font-black">
                  {{ atr.nombre }}
                </h3>
                <p class="mt-1 text-xs font-semibold opacity-85">
                  {{ atr.descripcion || 'Diversión infantil continua y segura' }}
                </p>
                <p class="mt-2 text-[11px] font-bold opacity-75">
                  👶 {{ atr.edadMinima }} a {{ atr.edadMaxima }} años • Capacidad: {{ atr.capacidadMaxima }} niños
                </p>

                @if (atr.tarifasTiempo.length) {
                  <div class="mt-4 flex flex-wrap gap-1.5">
                    @for (tarifa of atr.tarifasTiempo; track tarifa.id) {
                      <button
                        type="button"
                        (click)="seleccionarTarifa.emit({ atraccionId: atr.id, tarifa })"
                        [class]="obtenerTarifaActual(atr)?.id === tarifa.id
                          ? 'bg-white text-slate-900 shadow-sm font-black'
                          : (idx % 5 === 2 ? 'bg-black/10 text-slate-950 hover:bg-black/20 font-semibold' : 'bg-black/15 text-white/90 hover:bg-black/25 font-semibold')"
                        class="px-2.5 py-1 rounded-lg text-[11px] motion-safe:transition-[background-color,color] duration-150 enabled:active:scale-[0.96]">
                        {{ tarifa.duracionMinutos }}m · \${{ tarifa.precio | number }}
                      </button>
                    }
                  </div>
                } @else if (atr.tarifasEvento.length) {
                  <div class="mt-4 flex flex-wrap gap-1.5">
                    @for (tarifa of atr.tarifasEvento; track tarifa.id) {
                      <button
                        type="button"
                        (click)="seleccionarTarifa.emit({ atraccionId: atr.id, tarifa })"
                        [class]="obtenerTarifaActual(atr)?.id === tarifa.id
                          ? 'bg-white text-slate-900 shadow-sm font-black'
                          : (idx % 5 === 2 ? 'bg-black/10 text-slate-950 hover:bg-black/20 font-semibold' : 'bg-black/15 text-white/90 hover:bg-black/25 font-semibold')"
                        class="px-2.5 py-1 rounded-lg text-[11px] motion-safe:transition-[background-color,color] duration-150 enabled:active:scale-[0.96]">
                        {{ tarifa.intentos }} caídas · \${{ tarifa.precio | number }}
                      </button>
                    }
                  </div>
                }
              </div>

              <div class="mt-6 border-t border-black/10 pt-4">
                <div class="mb-3 flex items-center justify-between text-xs">
                  <div class="flex items-center gap-2 rounded-full bg-black/15 px-2 py-1">
                    <button
                      type="button"
                      (click)="cambiarCantidad.emit({ atraccionId: atr.id, delta: -1 })"
                      class="h-6 w-6 grid place-items-center rounded-full hover:bg-black/20 font-bold enabled:active:scale-[0.96]"
                      aria-label="Restar una boleta">
                      -
                    </button>
                    <span class="font-black px-1">{{ obtenerCantidad(atr.id) }}</span>
                    <button
                      type="button"
                      (click)="cambiarCantidad.emit({ atraccionId: atr.id, delta: 1 })"
                      class="h-6 w-6 grid place-items-center rounded-full hover:bg-black/20 font-bold enabled:active:scale-[0.96]"
                      aria-label="Sumar una boleta">
                      +
                    </button>
                  </div>

                  <div class="text-right">
                    <span class="text-[10px] block opacity-75 uppercase">Subtotal</span>
                    <span class="font-display text-lg font-black">
                      \${{ obtenerSubtotal(atr) | number }}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  (click)="agregarDirecto.emit(atr)"
                  class="flex w-full items-center justify-between rounded-xl bg-white px-4 py-3 text-xs font-black text-[#193c72] shadow-sm motion-safe:transition-[transform,background-color] duration-150 ease-out hover:bg-slate-100 enabled:active:scale-[0.96]">
                  <span>Comprar Boleta</span>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </button>

                <div class="mt-2.5 flex items-center justify-between text-[11px] font-bold opacity-85">
                  <button
                    type="button"
                    (click)="abrirModal.emit(atr)"
                    class="hover:underline flex items-center gap-1 enabled:active:scale-[0.96]">
                    <span>✏️ Asignar menor</span>
                  </button>
                  <button
                    type="button"
                    (click)="abrirNormas.emit(atr)"
                    class="hover:underline flex items-center gap-1 enabled:active:scale-[0.96]">
                    <span>🛡️ Normas de seguridad</span>
                  </button>
                </div>
              </div>

            </article>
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

  obtenerTarifaActual(atr: CatalogoAtraccionOnline): TarifaTiempoItem | TarifaEventoItem | null {
    return obtenerTarifaSeleccionadaAtraccion(atr, this.tarifasSeleccionadas[atr.id]);
  }

  obtenerCantidad(atraccionId: number): number {
    return this.cantidades[atraccionId] || 1;
  }

  obtenerSubtotal(atr: CatalogoAtraccionOnline): number {
    const tarifa = this.obtenerTarifaActual(atr);
    const cantidad = this.obtenerCantidad(atr.id);
    const precioUnitario = tarifa?.precio || calcularPrecioDesde(atr);
    return precioUnitario * cantidad;
  }
}
