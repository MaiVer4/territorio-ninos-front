import { Component, Input, OnChanges, OnInit, SimpleChanges, computed, signal, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as QRCode from 'qrcode';
import { ConfiguracionParque } from '../../../../core/models/configuracion.model';
import { OrdenEmisionFisica } from '../../../../core/models/atraccion.model';
import { Ticket } from '../../../../core/models/ticket.model';
import { TicketPrintTemplateComponent } from '../../../../shared/components/ticket-print-template/ticket-print-template.component';

const BOLETA_DEMO_PREVIEW: Ticket = {
  idTicket: 10842,
  uuid: 'TDN-DEMO-TICKET-2026',
  codigoBoleta: 'TDN-2026-00842',
  codigoQr: 'TDN-DEMO-TICKET-2026',
  atraccionId: 1,
  atraccionNombre: 'PISCINA DE PELOTAS',
  modalidadEtiqueta: '30 minutos',
  menorNombre: 'Mateo',
  menorEdad: 6,
  clienteNombre: 'Acudiente Demo',
  clienteDocumento: '1094888777',
  precioUnitario: 15000,
  metodoPago: 'EFECTIVO',
  idOrden: '10842',
  estado: 'EMITIDA'
};

@Component({
  selector: 'app-ticket-preview',
  standalone: true,
  imports: [CommonModule, TicketPrintTemplateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col items-center">
      <!-- Switcher Factura de Venta / Boleta Térmica -->
      <div class="flex items-center gap-1.5 mb-2 bg-white border border-slate-200 rounded-xl p-1 shadow-xs" data-testid="preview-vista-switcher">
        <button type="button" (click)="setVistaActiva('FACTURA')" data-testid="btn-preview-factura"
          [class]="vistaActiva() === 'FACTURA' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'"
          class="px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer">
          Factura de Venta
        </button>
        <button type="button" (click)="setVistaActiva('BOLETA')" data-testid="btn-preview-boleta"
          [class]="vistaActiva() === 'BOLETA' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'"
          class="px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer">
          Boleta Térmica
        </button>
      </div>

      <!-- Selector de Ancho de Papel -->
      <div class="flex items-center gap-2 mb-3 bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
        <button type="button" (click)="setPaperWidth(58)"
          [class]="paperWidth() === 58 ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'"
          class="px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer">
          58 mm (Estrecho)
        </button>
        <button type="button" (click)="setPaperWidth(80)"
          [class]="paperWidth() === 80 ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-500 hover:text-slate-700'"
          class="px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer">
          80 mm (Estándar POS)
        </button>
      </div>

      <!-- Plantilla Unificada Compartida con Taquilla POS -->
      <app-ticket-print-template
        [modoPreview]="true"
        [incluirFactura]="vistaActiva() === 'FACTURA'"
        [soloFactura]="vistaActiva() === 'FACTURA'"
        [orden]="vistaActiva() === 'FACTURA' ? ordenDemoPreview() : null"
        [boletas]="vistaActiva() === 'FACTURA' ? ordenDemoPreview().boletas : []"
        [paperWidthMm]="paperWidth()"
        [config]="_config()">
      </app-ticket-print-template>
    </div>
  `
})
export class TicketPreviewComponent implements OnInit, OnChanges {
  readonly _config = signal<ConfiguracionParque | null>(null);

  @Input()
  set config(val: ConfiguracionParque | null) {
    this._config.set(val);
    if (val?.anchoPapelMm) {
      this.paperWidth.set(val.anchoPapelMm === 58 ? 58 : 80);
    }
  }
  get config(): ConfiguracionParque | null {
    return this._config();
  }

  readonly vistaActiva = signal<'FACTURA' | 'BOLETA'>('FACTURA');
  readonly paperWidth = signal<58 | 80>(80);
  readonly qrDataUrl = signal<string>('');
  readonly fechaHora = signal<string>('Hoy, ' + new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }));

  readonly ordenDemoPreview = computed<OrdenEmisionFisica>(() => {
    const cfg = this._config();
    const granTotal = 15000;
    const pct = cfg?.aplicaImpuesto === false ? 0 : Number(cfg?.porcentajeImpuesto ?? 0);
    const pctValid = Number.isFinite(pct) && pct > 0 ? pct : 0;
    const subtotal = pctValid > 0 ? Math.round(granTotal / (1 + pctValid / 100)) : granTotal;
    const impuestos = granTotal - subtotal;

    return {
      idOrden: 'ORD-DEMO-842',
      ventaId: 842,
      clienteNombre: 'Acudiente Demo',
      clienteDocumento: '1094888777',
      metodoPago: 'EFECTIVO',
      subtotal,
      porcentajeIva: pctValid,
      impuestos,
      granTotal,
      montoRecibido: 20000,
      cambio: 5000,
      totalBoletas: 1,
      fechaEmision: new Date(),
      estado: 'EMITIDA',
      boletas: [BOLETA_DEMO_PREVIEW]
    };
  });

  ngOnInit() {
    this.generateDemoQR();
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['config'] && this.config?.anchoPapelMm) {
      this.paperWidth.set(this.config.anchoPapelMm === 58 ? 58 : 80);
    }
  }

  setVistaActiva(vista: 'FACTURA' | 'BOLETA') {
    this.vistaActiva.set(vista);
  }

  setPaperWidth(w: 58 | 80) {
    this.paperWidth.set(w);
  }

  async generateDemoQR() {
    if (this.qrDataUrl()) return;
    try {
      const url = await QRCode.toDataURL('TDN-DEMO-TICKET-2026', {
        width: 120,
        margin: 1,
        color: { dark: '#000000', light: '#ffffff' }
      });
      this.qrDataUrl.set(url);
    } catch {
      this.qrDataUrl.set('');
    }
  }
}
