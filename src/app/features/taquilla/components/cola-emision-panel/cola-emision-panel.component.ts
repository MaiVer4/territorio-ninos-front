import { ChangeDetectionStrategy, Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrdenEmisionFisica } from '../../../../core/models/atraccion.model';
import { Ticket } from '../../../../core/models/ticket.model';
import { ColaEmisionService } from '../../../../core/services/cola-emision.service';
import { PrintService } from '../../../../core/services/print.service';
import { QrViewerComponent } from '../../../../shared/components/qr-viewer/qr-viewer.component';
import { formatearCOP } from '../../../../core/utils/pos.util';

@Component({
  selector: 'app-cola-emision-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, QrViewerComponent],
  template: `
    <div
      data-testid="panel-cola-emision"
      class="shrink-0 border-b border-amber-200 bg-amber-50/70 p-3 text-xs space-y-2.5 max-h-[45vh] overflow-y-auto overscroll-contain">
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <svg class="w-4 h-4 op-icon text-amber-700 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          <div class="min-w-0">
            <h3 class="font-extrabold text-slate-900 truncate">Cola de Emisión Física</h3>
            <p class="text-[10px] text-amber-800 tabular-nums">
              {{ colaEmisionService.totalBoletasPendientes() }} boleta(s) por despachar
            </p>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-testid="toggle-incluir-factura-cola"
            [attr.aria-pressed]="printService.incluirFactura()"
            (click)="cambiarIncluirFactura.emit(!printService.incluirFactura())"
            [class]="printService.incluirFactura()
              ? 'bg-blue-600 text-white border-blue-600'
              : 'bg-white text-slate-600 border-amber-200 hover:text-slate-900'"
            class="px-2 py-0.5 rounded-lg border text-[10px] font-bold transition-colors duration-150 ease-out cursor-pointer"
            title="Incluir o quitar la hoja de factura/comprobante al imprimir la orden">
            {{ printService.incluirFactura() ? '✓ Factura' : '+ Factura' }}
          </button>

          <div class="flex items-center bg-white border border-amber-200 p-0.5 rounded-lg text-[10px]" data-testid="selector-ancho-papel-pos">
            <button
              type="button"
              data-testid="btn-ancho-80mm"
              (click)="cambiarAnchoPapel.emit(80)"
              [class]="printService.anchoPapelMm() === 80 ? 'bg-amber-100 font-bold text-slate-900' : 'text-slate-500 hover:text-slate-700'"
              class="px-1.5 py-0.5 rounded cursor-pointer transition-colors duration-150 ease-out">
              80mm
            </button>
            <button
              type="button"
              data-testid="btn-ancho-58mm"
              (click)="cambiarAnchoPapel.emit(58)"
              [class]="printService.anchoPapelMm() === 58 ? 'bg-amber-100 font-bold text-slate-900' : 'text-slate-500 hover:text-slate-700'"
              class="px-1.5 py-0.5 rounded cursor-pointer transition-colors duration-150 ease-out">
              58mm
            </button>
          </div>

          @if (colaEmisionService.ordenes().some(o => o.estado === 'EMITIDA')) {
            <button
              type="button"
              data-testid="btn-limpiar-emitidas"
              (click)="colaEmisionService.limpiarEmitidas()"
              class="text-[10px] text-slate-600 hover:text-slate-900 font-semibold cursor-pointer px-1.5 py-0.5 rounded">
              Limpiar
            </button>
          }
          <button
            type="button"
            data-testid="btn-cerrar-cola-emision"
            (click)="cerrar.emit()"
            class="text-slate-500 hover:text-slate-800 cursor-pointer p-1 rounded-lg">
            ✕
          </button>
        </div>
      </div>

      @if (colaEmisionService.ordenesPendientes().length === 0) {
        <div class="text-center py-2 text-slate-500 text-[11px]" data-testid="cola-emision-vacia">
          <p class="font-medium text-slate-700">No hay boletas pendientes de emisión.</p>
        </div>
      } @else {
        <div class="space-y-2">
          @for (orden of colaEmisionService.ordenesPendientes(); track orden.idOrden) {
            <div
              [attr.data-testid]="'orden-emision-' + orden.idOrden"
              class="p-2.5 bg-white border border-amber-200 rounded-xl space-y-2 shadow-2xs">
              <div class="flex items-center justify-between gap-2">
                <div class="min-w-0">
                  <span class="font-bold text-slate-900 text-xs truncate block">{{ orden.clienteNombre }}</span>
                  <span class="text-[10px] text-slate-400 font-mono">#{{ orden.idOrden }}</span>
                </div>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 uppercase shrink-0 tabular-nums">
                  {{ orden.boletas.length }} boleta(s)
                </span>
              </div>

              <!-- Acción Directa 1-Clic: Imprimir y Entregar -->
              <div class="flex items-center justify-between gap-1.5 pt-0.5">
                <span class="font-mono tabular-nums font-extrabold text-slate-800 text-xs">
                  {{ formatPrecio(orden.granTotal) }}
                </span>
                <div class="flex items-center gap-1.5">
                  <button
                    type="button"
                    [attr.data-testid]="'btn-imprimir-entregar-' + orden.idOrden"
                    (click)="imprimirYEntregar.emit(orden)"
                    class="px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-[11px] rounded-lg transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] cursor-pointer">
                    Imprimir y Entregar
                  </button>
                  <button
                    type="button"
                    [attr.data-testid]="'btn-imprimir-orden-' + orden.idOrden"
                    (click)="reimprimirOrden.emit(orden)"
                    class="px-2 py-1 bg-slate-800 hover:bg-slate-900 text-white font-bold text-[11px] rounded-lg transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] cursor-pointer"
                    title="Solo imprimir tirilla">
                    Imprimir
                  </button>
                  <button
                    type="button"
                    [attr.data-testid]="'btn-emitir-orden-' + orden.idOrden"
                    (click)="emitirOrden.emit(orden.idOrden)"
                    class="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] rounded-lg transition-[transform,background-color] duration-150 ease-out motion-safe:enabled:active:scale-[0.96] cursor-pointer">
                    Entregar
                  </button>
                </div>
              </div>

              <!-- Listado resumido y Carrusel QR -->
              <div class="space-y-1 bg-slate-50 p-2 rounded-lg border border-slate-100 text-[11px]">
                @for (boleta of orden.boletas; track boleta.codigoBoleta; let bIndex = $index) {
                  <div
                    [attr.data-testid]="'ticket-generado-' + bIndex"
                    (click)="seleccionarBoletaCarrusel(orden.idOrden, bIndex)"
                    class="flex items-center justify-between text-slate-700 py-0.5 cursor-pointer hover:bg-amber-100/60 rounded px-1 transition-colors duration-150 ease-out"
                    title="Ver en carrusel de boletas">
                    <div class="truncate max-w-[170px]">
                      <span class="truncate font-medium block">
                        {{ boleta.atraccionNombre }} ({{ boleta.modalidadEtiqueta }})
                      </span>
                      <span class="text-[9px] font-mono text-slate-400 block">
                        {{ boleta.codigoBoleta }}
                      </span>
                      @if (boleta.ingresoTexto && boleta.ingresoTexto !== 'AHORA') {
                        <span
                          [attr.data-testid]="'cola-ingreso-aprox-' + bIndex"
                          class="mt-1 inline-flex items-center px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200 text-[9px] font-bold">
                          ⏰ Ingreso aprox.: {{ boleta.ingresoTexto }}
                        </span>
                      }
                    </div>
                    <div class="text-right shrink-0">
                      <span class="text-slate-600 text-[10px] block font-medium">
                        {{ boleta.menorNombre }}
                      </span>
                      <span class="text-[9px] font-mono tabular-nums text-slate-400">
                        {{ formatPrecio(boleta.precioUnitario) }}
                      </span>
                    </div>
                  </div>
                }
              </div>

              @if (orden.boletas.length > 0) {
                <div
                  [attr.data-testid]="'carrusel-qr-orden-' + orden.idOrden"
                  class="bg-slate-50 rounded-xl border border-slate-200 p-2 space-y-1.5">
                  <div class="flex items-center justify-between text-[11px] pb-1 border-b border-slate-200">
                    <span class="font-bold text-slate-700" data-testid="carrusel-contador-boletas">
                      Boleta {{ obtenerIndiceCarrusel(orden.idOrden, orden.boletas.length) + 1 }} de {{ orden.boletas.length }}
                    </span>
                    <div class="flex items-center gap-1">
                      <button
                        type="button"
                        data-testid="btn-carrusel-prev"
                        (click)="boletaAnteriorCarrusel(orden)"
                        [disabled]="orden.boletas.length <= 1"
                        title="Boleta anterior"
                        class="w-6 h-6 rounded flex items-center justify-center bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
                        ‹
                      </button>
                      <button
                        type="button"
                        data-testid="btn-carrusel-next"
                        (click)="boletaSiguienteCarrusel(orden)"
                        [disabled]="orden.boletas.length <= 1"
                        title="Boleta siguiente"
                        class="w-6 h-6 rounded flex items-center justify-center bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
                        ›
                      </button>
                    </div>
                  </div>

                  @if (obtenerBoletaActivaCarrusel(orden); as boletaActiva) {
                    <div data-testid="carrusel-boleta-activa" class="flex flex-col items-center gap-1">
                      <app-qr-viewer
                        [value]="boletaActiva.uuidCodigo || boletaActiva.codigoQr || boletaActiva.uuid || ''"
                        [uuid]="boletaActiva.uuid || boletaActiva.uuidCodigo || ''"
                        [codigoVisible]="boletaActiva.codigoBoleta"
                        [size]="116"
                        [margin]="4"
                        errorCorrectionLevel="M"
                        [mostrarInsigniaOptica]="true">
                      </app-qr-viewer>

                      <div class="text-center w-full px-1 space-y-0.5">
                        <p class="font-bold text-slate-800 text-xs truncate">
                          {{ boletaActiva.atraccionNombre }} ({{ boletaActiva.modalidadEtiqueta }})
                        </p>
                        <p class="text-[10px] text-slate-600">
                          Menor: <span class="font-semibold text-slate-800">{{ boletaActiva.menorNombre }}</span>
                        </p>
                        @if (boletaActiva.ingresoTexto && boletaActiva.ingresoTexto !== 'AHORA') {
                          <p
                            data-testid="carrusel-ingreso-aprox"
                            class="mt-0.5 inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-extrabold">
                            ⏰ Ingreso aprox.: {{ boletaActiva.ingresoTexto }}
                          </p>
                        }
                        <button
                          type="button"
                          data-testid="btn-reimprimir-boleta-carrusel"
                          (click)="reimprimirBoleta.emit(boletaActiva)"
                          class="mt-1 px-2 py-0.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 rounded-lg text-[10px] font-bold transition-colors duration-150 ease-out cursor-pointer inline-flex items-center justify-center gap-1">
                          <span>Reimprimir boleta</span>
                        </button>
                      </div>

                      @if (orden.boletas.length > 1) {
                        <div class="flex items-center justify-center gap-1 pt-0.5">
                          @for (b of orden.boletas; track b.codigoBoleta; let dIndex = $index) {
                            <button
                              type="button"
                              [attr.data-testid]="'btn-carrusel-dot-' + dIndex"
                              (click)="seleccionarBoletaCarrusel(orden.idOrden, dIndex)"
                              [class]="dIndex === obtenerIndiceCarrusel(orden.idOrden, orden.boletas.length) ? 'w-4 bg-amber-500' : 'w-1.5 bg-slate-300 hover:bg-slate-400'"
                              class="h-1.5 rounded-full transition-[width,background-color] duration-150 ease-out cursor-pointer"
                              [attr.aria-label]="'Ir a boleta ' + (dIndex + 1)">
                            </button>
                          }
                        </div>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          }
        </div>
      }
    </div>
  `
})
export class ColaEmisionPanelComponent {
  readonly colaEmisionService = inject(ColaEmisionService);
  readonly printService = inject(PrintService);

  @Output() readonly cerrar = new EventEmitter<void>();
  @Output() readonly cambiarAnchoPapel = new EventEmitter<58 | 80>();
  @Output() readonly cambiarIncluirFactura = new EventEmitter<boolean>();
  @Output() readonly imprimirYEntregar = new EventEmitter<OrdenEmisionFisica>();
  @Output() readonly reimprimirOrden = new EventEmitter<OrdenEmisionFisica>();
  @Output() readonly emitirOrden = new EventEmitter<string>();
  @Output() readonly reimprimirBoleta = new EventEmitter<Ticket>();

  readonly indiceCarruselPorOrden = signal<Record<string, number>>({});

  obtenerIndiceCarrusel(idOrden: string, totalBoletas: number): number {
    const raw = this.indiceCarruselPorOrden()[idOrden] ?? 0;
    if (totalBoletas <= 0) return 0;
    return Math.max(0, Math.min(raw, totalBoletas - 1));
  }

  obtenerBoletaActivaCarrusel(orden: OrdenEmisionFisica): Ticket | null {
    if (!orden || !orden.boletas || orden.boletas.length === 0) return null;
    const idx = this.obtenerIndiceCarrusel(orden.idOrden, orden.boletas.length);
    return orden.boletas[idx] ?? null;
  }

  boletaAnteriorCarrusel(orden: OrdenEmisionFisica): void {
    if (!orden || !orden.boletas || orden.boletas.length <= 1) return;
    const actual = this.obtenerIndiceCarrusel(orden.idOrden, orden.boletas.length);
    const nuevo = actual > 0 ? actual - 1 : orden.boletas.length - 1;
    this.seleccionarBoletaCarrusel(orden.idOrden, nuevo);
  }

  boletaSiguienteCarrusel(orden: OrdenEmisionFisica): void {
    if (!orden || !orden.boletas || orden.boletas.length <= 1) return;
    const actual = this.obtenerIndiceCarrusel(orden.idOrden, orden.boletas.length);
    const nuevo = actual < orden.boletas.length - 1 ? actual + 1 : 0;
    this.seleccionarBoletaCarrusel(orden.idOrden, nuevo);
  }

  seleccionarBoletaCarrusel(idOrden: string, index: number): void {
    this.indiceCarruselPorOrden.update(m => ({ ...m, [idOrden]: index }));
  }

  formatPrecio(valor: number | undefined): string {
    return formatearCOP(valor);
  }
}
