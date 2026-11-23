import { ChangeDetectionStrategy, Component, computed, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { OrdenEmisionFisica } from '../../../core/models/atraccion.model';
import { Ticket } from '../../../core/models/ticket.model';
import { ConfiguracionParque, CONFIG_PARQUE_DEFAULT } from '../../../core/models/configuracion.model';
import { QrViewerComponent } from '../qr-viewer/qr-viewer.component';

const BOLETA_DEMO_PREVIEW: Ticket = {
  idTicket: 10842,
  uuid: 'TDN-DEMO-TICKET-2026',
  codigoBoleta: 'TDN-2026-00842',
  codigoQr: 'TDN-DEMO-TICKET-2026',
  atraccionId: 1,
  atraccionNombre: 'PISCINA DE PELOTAS',
  modalidadEtiqueta: '30 minutos',
  menorNombre: 'Mateo (6 años)',
  clienteNombre: 'Acudiente Demo',
  clienteDocumento: '1094888777',
  precioUnitario: 15000,
  metodoPago: 'EFECTIVO',
  idOrden: '10842',
  estado: 'EMITIDA'
};

@Component({
  selector: 'app-ticket-print-template',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, QrViewerComponent],
  template: `
    <div
      data-testid="ticket-print-template-container"
      class="ticket-print-root font-mono text-black select-none"
      [class.ticket-preview-wrapper]="modoPreview"
      [class.bg-white]="!modoPreview"
      [ngClass]="anchoPapelEfectivo() === 58 ? 'print-roll-58mm' : 'print-roll-80mm'">

      @if (mostrarFactura()) {
        <article data-testid="print-invoice-sheet" class="ticket-thermal-sheet">
          <!-- Encabezado Fiscal de Factura / Comprobante -->
          <div class="ticket-print-header text-center pb-2 mb-2 border-b border-dashed border-black/80" data-testid="print-invoice-header">
            <div class="inline-block px-1.5 py-0.5 bg-black text-white text-[10px] font-bold rounded mb-1">
              {{ inicialesParque() }}
            </div>
            <h1 class="font-extrabold uppercase tracking-wide leading-tight text-xs">
              {{ datosParque().nombreComercial }}
            </h1>
            @if (datosParque().razonSocial) {
              <p class="text-[9px] leading-tight">
                {{ datosParque().razonSocial }}
              </p>
            }
            @if (datosParque().nit) {
              <p class="text-[9px] leading-tight">NIT: {{ datosParque().nit }}</p>
            }
            @if (datosParque().direccion) {
              <p class="text-[9px] leading-tight">{{ datosParque().direccion }}</p>
            }
            @if (ubicacionYTelefono()) {
              <p class="text-[9px] leading-tight">{{ ubicacionYTelefono() }}</p>
            }
            <div class="mt-1.5 py-0.5 border-y border-black font-extrabold uppercase tracking-wider text-[10px]">
              FACTURA / COMPROBANTE DE VENTA
            </div>
          </div>

          <!-- Metadatos de la Factura / Orden -->
          <section class="space-y-0.5 pb-2 mb-2 border-b border-dashed border-black/80 text-[10px]">
            <div class="flex justify-between font-bold">
              <span>ORDEN:</span>
              <span>#{{ orden?.idOrden }}</span>
            </div>
            @if (orden?.ventaId) {
              <div class="flex justify-between text-black/85">
                <span>VENTA:</span>
                <span>#{{ orden?.ventaId }}</span>
              </div>
            }
            <div class="flex justify-between text-black/80">
              <span>FECHA:</span>
              <span>{{ formatearFecha(orden?.fechaEmision) }}</span>
            </div>
            <div class="flex justify-between text-black/80">
              <span>TITULAR:</span>
              <span class="truncate max-w-[170px]">{{ orden?.clienteNombre || 'Cliente de Mostrador' }}</span>
            </div>
            @if (orden?.clienteDocumento) {
              <div class="flex justify-between text-black/80">
                <span>DOC:</span>
                <span>{{ orden?.clienteDocumento }}</span>
              </div>
            }
          </section>

          <!-- Detalle de Boletas y Hora de Ingreso Aproximada -->
          <section class="space-y-1.5 pb-2 mb-2 border-b border-dashed border-black/80 text-[10px]" data-testid="print-invoice-items">
            <div class="font-extrabold uppercase text-[9px] tracking-wider border-b border-dotted border-black/50 pb-0.5">
              Detalle de Boletas ({{ boletasEfectivas().length }})
            </div>
            @for (boleta of boletasEfectivas(); track boleta.codigoBoleta || boleta.uuid || $index) {
              <div class="pb-1 border-b border-dotted border-black/30 last:border-b-0 last:pb-0">
                <div class="flex justify-between font-bold">
                  <span class="uppercase truncate max-w-[160px]">{{ boleta.atraccionNombre }}</span>
                  <span>\${{ formatearPrecio(boleta.precioUnitario) }}</span>
                </div>
                <div class="flex justify-between text-[9.5px] text-black/80">
                  <span>{{ boleta.modalidadEtiqueta }} · {{ formatearMenor(boleta) }}</span>
                  <span class="font-mono">{{ boleta.codigoBoleta }}</span>
                </div>
                <div
                  [attr.data-testid]="'print-invoice-item-ingreso-' + $index"
                  class="flex justify-between text-[10px]"
                  [class.mt-0.5]="esIngresoDiferido(boleta)"
                  [class.px-1]="esIngresoDiferido(boleta)"
                  [class.py-0.5]="esIngresoDiferido(boleta)"
                  [class.border]="esIngresoDiferido(boleta)"
                  [class.border-black]="esIngresoDiferido(boleta)"
                  [class.font-extrabold]="esIngresoDiferido(boleta)">
                  <span>{{ esIngresoDiferido(boleta) ? 'INGRESO APROX.:' : 'Ingreso:' }}</span>
                  <span>{{ textoIngreso(boleta) }}</span>
                </div>
              </div>
            }
          </section>

          @if (tieneIngresoDiferido()) {
            <div
              data-testid="print-invoice-aviso-aforo"
              class="mb-2 p-1.5 border border-black text-[9px] font-bold leading-tight text-center">
              * Aforo lleno: presentarse a la hora aproximada indicada en cada boleta.
            </div>
          }

          <!-- Resumen Financiero -->
          <section class="space-y-0.5 pb-2 mb-2 border-b border-dashed border-black/80 text-[10px]" data-testid="print-invoice-totales">
            @if (orden?.subtotal !== undefined && orden?.subtotal !== null) {
              <div class="flex justify-between text-black/80">
                <span>Subtotal:</span>
                <span>\${{ formatearPrecio(orden?.subtotal) }}</span>
              </div>
            }
            @if ((orden?.descuento ?? 0) > 0) {
              <div class="flex justify-between text-black/80">
                <span>Descuento:</span>
                <span>-\${{ formatearPrecio(orden?.descuento) }}</span>
              </div>
            }
            @if (orden?.impuestos !== undefined && orden?.impuestos !== null) {
              <div class="flex justify-between text-black/80">
                <span>IVA ({{ porcentajeIvaFactura() }}%):</span>
                <span>\${{ formatearPrecio(orden?.impuestos) }}</span>
              </div>
            }
            <div class="flex justify-between font-extrabold text-xs pt-1 border-t border-dotted border-black/60">
              <span>TOTAL PAGADO</span>
              <span>\${{ formatearPrecio(orden?.granTotal) }} COP</span>
            </div>
            <div class="flex justify-between text-black/85 pt-0.5">
              <span>Medio de Pago:</span>
              <span class="font-bold">{{ orden?.metodoPago }}</span>
            </div>
            @if (orden?.montoRecibido !== undefined && orden?.montoRecibido !== null) {
              <div class="flex justify-between text-black/80">
                <span>Recibido:</span>
                <span>\${{ formatearPrecio(orden?.montoRecibido) }}</span>
              </div>
              <div class="flex justify-between font-bold">
                <span>Cambio:</span>
                <span>\${{ formatearPrecio(calcularCambioOrden(orden)) }}</span>
              </div>
            }
          </section>

          <div class="ticket-print-footer pt-1 text-center space-y-1 text-[8.5px] leading-tight" data-testid="print-invoice-pie">
            @if (datosParque().politicasSeguridad) {
              <p class="font-bold uppercase tracking-wider text-[9px]">Normas de Seguridad</p>
              <p class="text-justify whitespace-pre-line text-black/90">
                {{ datosParque().politicasSeguridad }}
              </p>
            }
            @if (datosParque().mensajePie) {
              <p class="font-bold text-[9.5px] pt-1">
                {{ datosParque().mensajePie }}
              </p>
            }
          </div>
        </article>
      }

      @if (!soloFactura) {
        @for (boleta of boletasEfectivas(); track boleta.codigoBoleta || boleta.uuid || $index) {
          <article
            [attr.data-testid]="'print-ticket-sheet-' + $index"
            class="ticket-thermal-sheet">

            <!-- Encabezado Fiscal del Parque -->
            <div class="ticket-print-header text-center pb-2 mb-2 border-b border-dashed border-black/80" data-testid="print-parque-header">
              <div class="inline-block px-1.5 py-0.5 bg-black text-white text-[10px] font-bold rounded mb-1">
                {{ inicialesParque() }}
              </div>
              <h1 class="font-extrabold uppercase tracking-wide leading-tight text-xs">
                {{ datosParque().nombreComercial }}
              </h1>
              @if (datosParque().razonSocial) {
                <p class="text-[9px] leading-tight">
                  {{ datosParque().razonSocial }}
                </p>
              }
              @if (datosParque().nit) {
                <p class="text-[9px] leading-tight">NIT: {{ datosParque().nit }}</p>
              }
              @if (datosParque().direccion) {
                <p class="text-[9px] leading-tight">{{ datosParque().direccion }}</p>
              }
              @if (ubicacionYTelefono()) {
                <p class="text-[9px] leading-tight">{{ ubicacionYTelefono() }}</p>
              }

            <!-- Marca Visible de Reimpresión (HU-22.05 / Notion: CA-02) -->
            @if (boleta.esReimpresion || boleta.marcaImpresion) {
              <div
                data-testid="print-ticket-reimpresion-banner"
                class="mt-2 py-0.5 px-1.5 border-2 border-black bg-black text-white text-center font-extrabold uppercase tracking-widest text-[10px]">
                {{ boleta.marcaImpresion || '** REIMPRESIÓN **' }}
              </div>
            }
          </div>

          <!-- Metadatos de la Transacción y Boleta -->
          <section class="space-y-0.5 pb-2 mb-2 border-b border-dashed border-black/80 text-[10px]">
            <div class="flex justify-between font-bold">
              <span>BOLETA:</span>
              <span data-testid="print-ticket-codigo">{{ boleta.codigoBoleta }}</span>
            </div>
            @if (boleta.esReimpresion || boleta.marcaImpresion) {
              <div class="flex justify-between font-bold text-black" data-testid="print-ticket-reimpresion-tag">
                <span>ESTADO:</span>
                <span class="font-extrabold">{{ boleta.marcaImpresion || '** REIMPRESIÓN **' }}</span>
              </div>
            }
            @if (boleta.motivoUltimaReimpresion) {
              <div class="flex justify-between text-black/90 font-medium" data-testid="print-ticket-motivo-reimpresion">
                <span>MOTIVO:</span>
                <span class="truncate max-w-[150px]">{{ boleta.motivoUltimaReimpresion }}</span>
              </div>
            }
            <div class="flex justify-between text-black/80">
              <span>ORDEN:</span>
              <span>#{{ boleta.idOrden || orden?.idOrden || 'POS' }}</span>
            </div>
            <div class="flex justify-between text-black/80">
              <span>EMISIÓN:</span>
              <span>{{ formatearFecha(boleta.fechaEmision || orden?.fechaEmision) }}</span>
            </div>
            <div class="flex justify-between text-black/80">
              <span>TITULAR:</span>
              <span class="truncate max-w-[170px]">{{ boleta.clienteNombre || orden?.clienteNombre || 'Cliente de Mostrador' }}</span>
            </div>
            @if (boleta.clienteDocumento || orden?.clienteDocumento) {
              <div class="flex justify-between text-black/80">
                <span>DOC:</span>
                <span>{{ boleta.clienteDocumento || orden?.clienteDocumento }}</span>
              </div>
            }
            <div class="flex justify-between font-bold pt-1 border-t border-dotted border-black/40 text-[11px]">
              <span>MENOR:</span>
              <span data-testid="print-ticket-menor" class="truncate max-w-[170px]">{{ formatearMenor(boleta) }}</span>
            </div>
          </section>

          <!-- Detalle de Atracción y Tarifa -->
          <section class="pb-2 mb-2 border-b border-dashed border-black/80 space-y-1" data-testid="print-ticket-atraccion">
            <div class="flex justify-between font-extrabold text-xs">
              <span class="uppercase">{{ boleta.atraccionNombre }}</span>
              <span data-testid="print-ticket-total">\${{ formatearPrecio(boleta.precioUnitario) }}</span>
            </div>
            <div class="flex justify-between text-[10px] text-black/80">
              <span>Modalidad / Duración:</span>
              <span class="font-bold">{{ boleta.modalidadEtiqueta }}</span>
            </div>
            <div
              class="flex justify-between font-bold text-[11px]"
              [class.px-1.5]="esIngresoDiferido(boleta)"
              [class.py-0.5]="esIngresoDiferido(boleta)"
              [class.border]="esIngresoDiferido(boleta)"
              [class.border-black]="esIngresoDiferido(boleta)"
              [class.font-extrabold]="esIngresoDiferido(boleta)"
              data-testid="print-ticket-ingreso">
              <span>{{ esIngresoDiferido(boleta) ? 'INGRESO APROX. :' : 'Ingreso :' }}</span>
              <span>{{ textoIngreso(boleta) }}</span>
            </div>
            <div class="flex justify-between text-[10px] text-black/80">
              <span>Medio de Pago:</span>
              <span>{{ boleta.metodoPago || orden?.metodoPago || 'PAGO POS' }}</span>
            </div>
            <div class="flex justify-between font-extrabold text-xs pt-1 border-t border-dotted border-black/60">
              <span>VALOR BOLETA</span>
              <span>\${{ formatearPrecio(boleta.precioUnitario) }} COP</span>
            </div>
          </section>

          <!-- Código QR Vectorial de Validación (HU-20.05 / HU-20.06 / HU-21.05) -->
          <section class="flex flex-col items-center justify-center my-2" data-testid="print-ticket-qr">
            <app-qr-viewer
              [value]="boleta.uuidCodigo || boleta.codigoQr || boleta.uuid || ''"
              [uuid]="boleta.uuid || boleta.uuidCodigo || ''"
              [codigoVisible]="boleta.codigoBoleta"
              [size]="anchoPapelEfectivo() === 58 ? 116 : 140"
              [margin]="4"
              errorCorrectionLevel="M"
              [mostrarLeyenda]="true">
            </app-qr-viewer>
          </section>

          <!-- Normas de Seguridad y Mensaje de Pie Legal -->
          <div class="ticket-print-footer pt-2 border-t border-dashed border-black/80 text-center space-y-1 text-[8.5px] leading-tight" data-testid="print-ticket-pie">
            @if (datosParque().politicasSeguridad) {
              <p class="font-bold uppercase tracking-wider text-[9px]">Normas de Seguridad</p>
              <p class="text-justify whitespace-pre-line text-black/90">
                {{ datosParque().politicasSeguridad }}
              </p>
            }
            @if (datosParque().mensajePie) {
              <p class="font-bold text-[9.5px] pt-1">
                {{ datosParque().mensajePie }}
              </p>
            }
          </div>
        </article>
      }
      }

      @if (modoPreview) {
        <!-- Dientes de corte de papel (CSS Sawtooth) en preview -->
        <div class="absolute -bottom-2 left-0 right-0 h-2 bg-transparent overflow-hidden flex no-print">
          @for (item of teeth; track $index) {
            <div class="w-2.5 h-2.5 bg-white transform rotate-45 -translate-y-1.5 shrink-0 border-r border-b border-slate-200"></div>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
    }

    .ticket-print-root {
      margin: 0 auto;
      background: #ffffff;
      color: #000000;
      box-sizing: border-box;
    }

    /* Formato de Rollo Térmico 80mm */
    .print-roll-80mm {
      width: 80mm;
      max-width: 80mm;
      padding: 3mm 4mm;
      font-size: 11px;
    }

    /* Formato de Rollo Térmico 58mm */
    .print-roll-58mm {
      width: 58mm;
      max-width: 58mm;
      padding: 2mm 2.5mm;
      font-size: 9.5px;
    }

    .ticket-thermal-sheet {
      background: #ffffff;
      color: #000000;
      padding-bottom: 6mm;
      margin-bottom: 6mm;
      page-break-after: always;
      break-after: page;
    }

    .ticket-thermal-sheet:last-child {
      page-break-after: auto;
      break-after: auto;
      margin-bottom: 0;
      padding-bottom: 2mm;
    }

    /* Estilos para el modo preview visual (Ajustes de Administrador) */
    .ticket-preview-wrapper {
      background: #ffffff;
      color: #0f172a;
      border: 1px solid #e2e8f0;
      border-top-left-radius: 0.5rem;
      border-top-right-radius: 0.5rem;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
      position: relative;
      min-height: 440px;
      padding: 1rem;
      transition: all 0.3s ease;
    }

    .ticket-preview-wrapper.print-roll-80mm {
      width: 330px !important;
      max-width: 330px !important;
    }

    .ticket-preview-wrapper.print-roll-58mm {
      width: 260px !important;
      max-width: 260px !important;
    }

    @media print {
      .ticket-preview-wrapper {
        border: none !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        min-height: 0 !important;
        padding: 0 !important;
      }

      .ticket-print-root {
        box-sizing: border-box !important;
        margin: 0 !important;
      }

      .print-roll-80mm {
        max-width: 80mm !important;
        width: 80mm !important;
        padding: 2mm 3mm !important;
      }

      .print-roll-58mm {
        max-width: 58mm !important;
        width: 58mm !important;
        padding: 1.5mm 2mm !important;
      }

      .ticket-thermal-sheet {
        page-break-after: always !important;
        break-after: page !important;
      }

      .ticket-thermal-sheet:last-child {
        page-break-after: auto !important;
        break-after: auto !important;
      }
    }
  `]
})
export class TicketPrintTemplateComponent {
  private readonly _orden = signal<OrdenEmisionFisica | null>(null);
  private readonly _boletas = signal<Ticket[]>([]);
  private readonly _paperWidthExplicit = signal<58 | 80 | null>(null);
  private readonly _config = signal<Partial<ConfiguracionParque> | null>(null);
  private readonly _modoPreview = signal<boolean>(false);
  private readonly _incluirFactura = signal<boolean>(true);
  private readonly _soloFactura = signal<boolean>(false);

  readonly teeth = Array.from({ length: 35 });

  @Input()
  set incluirFactura(val: boolean) {
    this._incluirFactura.set(val);
  }

  @Input()
  set soloFactura(val: boolean) {
    this._soloFactura.set(!!val);
  }
  get soloFactura(): boolean {
    return this._soloFactura();
  }

  @Input()
  set modoPreview(val: boolean) {
    this._modoPreview.set(!!val);
  }
  get modoPreview(): boolean {
    return this._modoPreview();
  }

  @Input()
  set orden(val: OrdenEmisionFisica | null) {
    this._orden.set(val);
  }
  get orden(): OrdenEmisionFisica | null {
    return this._orden();
  }

  @Input()
  set boletas(val: Ticket[]) {
    this._boletas.set(val || []);
  }
  get boletas(): Ticket[] {
    return this._boletas();
  }

  @Input()
  set paperWidthMm(val: 58 | 80) {
    this._paperWidthExplicit.set(val === 58 ? 58 : 80);
  }
  get paperWidthMm(): 58 | 80 {
    return this.anchoPapelEfectivo();
  }

  @Input()
  set config(val: Partial<ConfiguracionParque> | null) {
    this._config.set(val);
  }
  get config(): Partial<ConfiguracionParque> | null {
    return this._config();
  }

  readonly anchoPapelEfectivo = computed<58 | 80>(
    () => this._paperWidthExplicit() ?? (this._config()?.anchoPapelMm === 58 ? 58 : 80)
  );

  readonly boletasEfectivas = computed<Ticket[]>(() => {
    const b = this._boletas();
    if (b && b.length > 0) {
      return b;
    }
    const ordenBoletas = this._orden()?.boletas;
    if (ordenBoletas && ordenBoletas.length > 0) {
      return ordenBoletas;
    }
    if (this._modoPreview()) {
      return [BOLETA_DEMO_PREVIEW];
    }
    return [];
  });

  readonly datosParque = computed(() => {
    const c = this._config();
    return {
      nombreComercial: c?.nombreComercial?.trim() || c?.nombreParque?.trim() || CONFIG_PARQUE_DEFAULT.nombreComercial,
      razonSocial: c?.razonSocial !== undefined ? c.razonSocial : CONFIG_PARQUE_DEFAULT.razonSocial,
      nit: c?.nit !== undefined ? c.nit : CONFIG_PARQUE_DEFAULT.nit,
      direccion: c?.direccion !== undefined ? c.direccion : CONFIG_PARQUE_DEFAULT.direccion,
      telefono: c?.telefono !== undefined ? c.telefono : CONFIG_PARQUE_DEFAULT.telefono,
      ciudad: c?.ciudad !== undefined ? c.ciudad : CONFIG_PARQUE_DEFAULT.ciudad,
      politicasSeguridad:
        c?.politicasSeguridad?.trim() ||
        c?.pieTicketLegal?.trim() ||
        (c?.politicasSeguridad !== undefined || c?.pieTicketLegal !== undefined
          ? ''
          : CONFIG_PARQUE_DEFAULT.politicasSeguridad),
      mensajePie: c?.mensajePie !== undefined ? c.mensajePie : CONFIG_PARQUE_DEFAULT.mensajePie,
      aplicaImpuesto: c?.aplicaImpuesto ?? CONFIG_PARQUE_DEFAULT.aplicaImpuesto ?? true,
      porcentajeImpuesto: Number(c?.porcentajeImpuesto ?? CONFIG_PARQUE_DEFAULT.porcentajeImpuesto ?? 0)
    };
  });

  readonly inicialesParque = computed(() => {
    const nombre = (this.datosParque().nombreComercial || '').trim();
    if (!nombre) return 'TDN';
    const palabras = nombre.split(/\s+/).filter(Boolean);
    const sig = palabras
      .map(p => p[0].toUpperCase())
      .join('')
      .slice(0, 3);
    return sig || 'TDN';
  });

  readonly ubicacionYTelefono = computed(() => {
    const ciudad = (this.datosParque().ciudad || '').trim();
    const tel = (this.datosParque().telefono || '').trim();
    const partes: string[] = [];
    if (ciudad) partes.push(ciudad);
    if (tel) partes.push(`Tel: ${tel}`);
    return partes.join(' · ');
  });

  readonly porcentajeIvaFactura = computed(() => {
    const ord = this._orden();
    const cfg = this.datosParque();
    if (
      ord?.impuestos !== undefined &&
      ord?.impuestos !== null &&
      Number(ord.impuestos) === 0 &&
      (cfg.aplicaImpuesto === false || cfg.porcentajeImpuesto === 0)
    ) {
      return 0;
    }
    if (ord?.porcentajeIva !== undefined && ord?.porcentajeIva !== null) {
      return ord.porcentajeIva;
    }
    return cfg.aplicaImpuesto === false ? 0 : cfg.porcentajeImpuesto;
  });

  readonly mostrarFactura = computed<boolean>(() => {
    if (!this._incluirFactura()) return false;
    const ord = this._orden();
    const boletas = this.boletasEfectivas();
    if (!ord || boletas.length === 0) return false;
    if (boletas.every(b => b.esReimpresion)) return false;
    return true;
  });

  readonly tieneIngresoDiferido = computed<boolean>(() =>
    this.boletasEfectivas().some(b => this.esIngresoDiferido(b))
  );

  formatearMenor(boleta: Partial<Ticket> | Ticket | null | undefined): string {
    const nombre = boleta?.menorNombre?.trim() || 'Sin menor asignado';
    const edad = boleta?.menorEdad;
    if (edad !== undefined && edad !== null && !nombre.includes('(')) {
      return `${nombre} (${edad} años)`;
    }
    return nombre;
  }

  esIngresoDiferido(boleta: Partial<Ticket> | Ticket | null | undefined): boolean {
    if (!boleta) return false;
    const txt = (boleta.ingresoTexto || '').trim();
    return Boolean(boleta.horaIngresoEstimada) || (txt.length > 0 && txt.toUpperCase() !== 'AHORA');
  }

  textoIngreso(boleta: Partial<Ticket> | Ticket | null | undefined): string {
    const txt = boleta?.ingresoTexto?.trim();
    if (txt) return txt;
    if (boleta?.horaIngresoEstimada) return String(boleta.horaIngresoEstimada);
    return 'AHORA';
  }

  calcularCambioOrden(orden: OrdenEmisionFisica | null | undefined): number {
    if (!orden) return 0;
    if (orden.cambio !== undefined && orden.cambio !== null) {
      return Math.max(0, orden.cambio);
    }
    return Math.max(0, (orden.montoRecibido ?? 0) - (orden.granTotal ?? 0));
  }

  formatearPrecio(precio?: number | null): string {
    const val = typeof precio === 'number' && !isNaN(precio) ? precio : 0;
    return val.toLocaleString('es-CO');
  }

  formatearFecha(fecha?: Date | string | null): string {
    const f = fecha ? new Date(fecha) : new Date();
    if (isNaN(f.getTime())) {
      return new Date().toLocaleDateString('es-CO');
    }
    return f.toLocaleString('es-CO', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }
}
