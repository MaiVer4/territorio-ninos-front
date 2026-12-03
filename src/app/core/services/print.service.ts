import { ApplicationRef, Injectable, inject, signal } from '@angular/core';
import { Observable, of } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { OrdenEmisionFisica } from '../models/atraccion.model';
import { Ticket } from '../models/ticket.model';
import { ConfiguracionParque, CONFIG_PARQUE_DEFAULT } from '../models/configuracion.model';
import { ConfiguracionService } from './configuracion.service';

const STORAGE_KEY_INCLUIR_FACTURA = 'tdn_pos_incluir_factura';

@Injectable({
  providedIn: 'root'
})
export class PrintService {
  private readonly configuracionService = inject(ConfiguracionService, { optional: true });
  private readonly appRef = inject(ApplicationRef, { optional: true });

  readonly imprimiendo = signal<boolean>(false);
  readonly ordenEnImpresion = signal<OrdenEmisionFisica | null>(null);
  readonly boletasEnImpresion = signal<Ticket[]>([]);
  readonly anchoPapelMm = signal<58 | 80>(80);
  readonly incluirFactura = signal<boolean>(this.leerPreferenciaIncluirFactura());
  readonly configParque = signal<Partial<ConfiguracionParque> | null>(CONFIG_PARQUE_DEFAULT);
  readonly totalImpresionesSesion = signal<number>(0);

  /**
   * Refresca la configuración del parque desde el backend si está disponible.
   */
  refrescarConfiguracion(): Observable<ConfiguracionParque | null> {
    if (!this.configuracionService) {
      return of(this.configParque() as ConfiguracionParque | null);
    }
    return this.configuracionService.getConfiguracion().pipe(
      tap(cfg => {
        if (cfg) {
          this.aplicarConfiguracion(cfg);
        }
      }),
      catchError(() => of(this.configParque() as ConfiguracionParque | null))
    );
  }

  /**
   * Aplica la configuración completa recibida desde Administración sin conservar campos obsoletos.
   */
  aplicarConfiguracion(config: ConfiguracionParque): void {
    const nombreComercial =
      config.nombreComercial?.trim() || config.nombreParque?.trim() || CONFIG_PARQUE_DEFAULT.nombreComercial;
    const nombreParque =
      config.nombreParque?.trim() || config.nombreComercial?.trim() || CONFIG_PARQUE_DEFAULT.nombreComercial;
    const politicasSeguridad = config.politicasSeguridad?.trim() || config.pieTicketLegal?.trim() || '';
    const pieTicketLegal = config.pieTicketLegal?.trim() || config.politicasSeguridad?.trim() || '';
    const anchoPapelMm: 58 | 80 = config.anchoPapelMm === 58 ? 58 : 80;

    const normalizada: ConfiguracionParque = {
      id: config.id,
      nombreComercial,
      nombreParque,
      razonSocial: config.razonSocial ?? '',
      nit: config.nit ?? '',
      direccion: config.direccion ?? '',
      telefono: config.telefono ?? '',
      ciudad: config.ciudad ?? '',
      politicasSeguridad,
      pieTicketLegal,
      mensajePie: config.mensajePie ?? '',
      anchoPapelMm,
      tiempoGraciaGeneralSegundos: config.tiempoGraciaGeneralSegundos ?? 60,
      aplicaImpuesto: config.aplicaImpuesto ?? true,
      porcentajeImpuesto: Number(config.porcentajeImpuesto ?? 0),
      fechaActualizacion: config.fechaActualizacion
    };

    this.configParque.set(normalizada);
    this.anchoPapelMm.set(anchoPapelMm);
  }

  /**
   * Configura el formato de ancho de rollo térmico (80mm estándar POS o 58mm estrecho).
   */
  configurarAnchoPapel(ancho: 58 | 80): void {
    this.anchoPapelMm.set(ancho);
  }

  /**
   * Configura si se incluye la hoja de factura/comprobante de venta junto con las boletas QR en taquilla.
   */
  configurarIncluirFactura(incluir: boolean): void {
    const valor = !!incluir;
    this.incluirFactura.set(valor);
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY_INCLUIR_FACTURA, String(valor));
      }
    } catch {
      // Ignorar errores de almacenamiento en entornos restringidos
    }
  }

  private leerPreferenciaIncluirFactura(): boolean {
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(STORAGE_KEY_INCLUIR_FACTURA) === 'true';
      }
    } catch {
      // Ignorar errores de acceso a localStorage
    }
    return false;
  }

  /**
   * Carga una orden completa y dispara el comando de impresión nativo del navegador (HU-21.05 / HU-21.06).
   */
  imprimirOrden(orden: OrdenEmisionFisica, anchoPapel?: 58 | 80, incluirFactura?: boolean): boolean {
    if (anchoPapel) {
      this.anchoPapelMm.set(anchoPapel);
    }
    if (typeof incluirFactura === 'boolean') {
      this.configurarIncluirFactura(incluirFactura);
    }
    this.ordenEnImpresion.set(orden);
    this.boletasEnImpresion.set(orden.boletas ?? []);
    return this.ejecutarWindowPrint();
  }

  /**
   * Imprime un listado específico de boletas individuales.
   */
  imprimirBoletas(boletas: Ticket[], orden?: OrdenEmisionFisica | null, anchoPapel?: 58 | 80): boolean {
    if (anchoPapel) {
      this.anchoPapelMm.set(anchoPapel);
    }
    this.ordenEnImpresion.set(orden ?? null);
    this.boletasEnImpresion.set(boletas);
    return this.ejecutarWindowPrint();
  }

  /**
   * Dispara el diálogo de impresión nativo mediante window.print() (SCRUM-376 / HU-21.05 / Notion: CA-04).
   */
  ejecutarWindowPrint(): boolean {
    if (typeof window === 'undefined' || typeof window.print !== 'function') {
      return false;
    }

    this.imprimiendo.set(true);
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.add('pos-printing-active');
    }

    // Forzar sincronización inmediata del DOM de Angular antes de que window.print() congele el hilo principal
    try {
      this.appRef?.tick();
    } catch {
      // Ignorar si ya hay un ciclo de detección en curso en pruebas unitarias
    }

    try {
      this.actualizarEstiloPaginaImpresion();
      window.print();
      this.totalImpresionesSesion.update(c => c + 1);
      return true;
    } catch {
      return false;
    } finally {
      this.imprimiendo.set(false);
      if (typeof document !== 'undefined' && document.body) {
        document.body.classList.remove('pos-printing-active');
      }
    }
  }

  private actualizarEstiloPaginaImpresion(): void {
    if (typeof document === 'undefined' || !document.head) return;
    const styleId = 'tdn-thermal-page-style';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@page { size: ${this.anchoPapelMm()}mm auto; margin: 0; }`;
  }
}
