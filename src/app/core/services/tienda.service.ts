import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CatalogoAtraccionOnline,
  CompraOnlineRequest,
  CompraOnlineResponse,
  ItemCarritoOnline,
  PaqueteAlquiler,
  ReservaAlquilerRequest,
  ReservaAlquilerResponse,
  TIENDA_CONFIG_PUBLICA_DEFAULT,
  TarifaEventoItem,
  TarifaTiempoItem,
  TicketOnline,
  TiendaConfigPublica
} from '../models/tienda.model';
import { VentaCalculoService } from './venta-calculo.service';

interface RawCatalogoAtraccionOnline {
  id: number;
  nombre: string;
  descripcion: string;
  imagenUrl?: string | null;
  tipoAtraccion?: string;
  tipo?: string;
  estado?: string;
  disponibleParaCompra?: boolean;
  cuposLibres?: number;
  ocupacionActual?: number;
  capacidadMaxima?: number;
  edadMinima?: number;
  edadMaxima?: number;
  tarifaMinuto?: number | null;
  duracionMinutosBase?: number | null;
  duracionRecomendadaMinutos?: number | null;
  horaProximoIngreso?: string | null;
  ingresoTexto?: string | null;
  porcentajeImpuesto?: number | null;
  tarifasTiempo?: TarifaTiempoItem[];
  tarifasEvento?: TarifaEventoItem[];
}

const STORAGE_KEY_BOLETOS = 'tdn_boletos_recientes';
const STORAGE_KEY_ORDEN = 'tdn_ultima_orden';
const STORAGE_TTL_MS = 24 * 60 * 60 * 1000;

interface StoredWithTtl<T> {
  data: T;
  savedAt: number;
}

@Injectable({
  providedIn: 'root'
})
export class TiendaService {
  private http = inject(HttpClient);
  private readonly ventaCalculoService = inject(VentaCalculoService);
  private readonly baseUrl = `${environment.apiUrl}/tienda`;

  // Signals reactivos para el catálogo
  readonly catalogo = signal<CatalogoAtraccionOnline[]>([]);
  readonly cargandoCatalogo = signal<boolean>(false);
  readonly errorCatalogo = signal<string | null>(null);

  // Signals para configuración pública y catálogo de alquiler para fiestas
  readonly configPublica = signal<TiendaConfigPublica>({ ...TIENDA_CONFIG_PUBLICA_DEFAULT });
  readonly paquetesAlquiler = signal<PaqueteAlquiler[]>([]);
  readonly cargandoAlquileres = signal<boolean>(false);
  readonly errorAlquileres = signal<string | null>(null);

  // Signals reactivos para el carrito
  readonly carrito = signal<ItemCarritoOnline[]>([]);
  readonly carritoAbierto = signal<boolean>(false);

  // Signals para la orden activa o recién comprada
  readonly ordenReciente = signal<CompraOnlineResponse | null>(null);
  readonly boletosLocales = signal<TicketOnline[]>([]);

  // Cálculos reactivos de la cesta
  readonly totalItems = computed(() =>
    this.carrito().reduce((acc, item) => acc + item.cantidad, 0)
  );

  // Porcentaje de IVA sincronizado con ConfiguracionParque del backend (default 0% hasta recibir catálogo)
  readonly porcentajeImpuesto = signal<number>(0);

  readonly totalPagar = computed(() =>
    this.carrito().reduce((acc, item) => acc + item.subtotal, 0)
  );

  readonly subtotal = computed(() =>
    this.ventaCalculoService.calcularSubtotalBase(
      this.totalPagar(),
      this.porcentajeImpuesto(),
      'INCLUIDO'
    )
  );

  readonly impuestosEstimados = computed(() =>
    this.ventaCalculoService.calcularImpuestos(
      this.totalPagar(),
      this.porcentajeImpuesto(),
      'INCLUIDO'
    )
  );

  constructor() {
    this.cargarBoletosDesdeStorage();
  }

  /**
   * Consulta el catálogo de atracciones activas con sus tarifas vigentes desde el backend
   */
  obtenerCatalogo(): Observable<CatalogoAtraccionOnline[]> {
    this.cargandoCatalogo.set(true);
    this.errorCatalogo.set(null);
    return this.http.get<RawCatalogoAtraccionOnline[]>(`${this.baseUrl}/catalogo`).pipe(
      map((items) =>
        (items || []).map((raw) => {
          const tipo = raw.tipo || raw.tipoAtraccion || 'TEMPORIZADA';
          const tarifasT = (raw.tarifasTiempo || []).slice().sort((a, b) => a.duracionMinutos - b.duracionMinutos);
          const tarifasE = (raw.tarifasEvento || []).slice().sort((a, b) => a.intentos - b.intentos);
          return {
            id: raw.id,
            nombre: raw.nombre,
            descripcion: raw.descripcion,
            imagenUrl: raw.imagenUrl ?? null,
            tipoAtraccion: tipo,
            tipo: tipo,
            estado: raw.estado || 'ACTIVO',
            disponibleParaCompra: raw.disponibleParaCompra !== false,
            cuposLibres: raw.cuposLibres ?? raw.capacidadMaxima ?? 10,
            ocupacionActual: raw.ocupacionActual ?? 0,
            capacidadMaxima: raw.capacidadMaxima ?? 10,
            edadMinima: raw.edadMinima ?? 1,
            edadMaxima: raw.edadMaxima ?? 12,
            tarifaMinuto: raw.tarifaMinuto,
            duracionRecomendadaMinutos: raw.duracionMinutosBase || raw.duracionRecomendadaMinutos || 15,
            horaProximoIngreso: raw.horaProximoIngreso ?? null,
            ingresoTexto: raw.ingresoTexto ?? null,
            porcentajeImpuesto: raw.porcentajeImpuesto ?? null,
            tarifasTiempo: tarifasT,
            tarifasEvento: tarifasE
          } as CatalogoAtraccionOnline;
        })
      ),
      tap({
        next: (items) => {
          const impuestoServidor = items.find((it) => it.porcentajeImpuesto !== null && it.porcentajeImpuesto !== undefined)?.porcentajeImpuesto;
          if (impuestoServidor !== null && impuestoServidor !== undefined && !isNaN(Number(impuestoServidor))) {
            this.porcentajeImpuesto.set(Number(impuestoServidor));
          }
          this.catalogo.set(items);
          this.cargandoCatalogo.set(false);
        },
        error: (err) => {
          this.errorCatalogo.set(
            err.error?.detalles || err.error?.mensaje || 'Error al cargar las atracciones disponibles'
          );
          this.cargandoCatalogo.set(false);
        }
      })
    );
  }

  /**
   * Agrega un nuevo ítem de boleto configurado al carrito
   */
  agregarAlCarrito(item: ItemCarritoOnline): void {
    this.carrito.update((actual) => [...actual, item]);
  }

  /**
   * Elimina un ítem del carrito por su ID temporal
   */
  eliminarDelCarrito(id: string): void {
    this.carrito.update((actual) => actual.filter((it) => it.id !== id));
  }

  /**
   * Actualiza la cantidad de un ítem en el carrito
   */
  actualizarCantidad(id: string, delta: number): void {
    this.carrito.update((actual) =>
      actual
        .map((it) => {
          if (it.id === id) {
            const nuevaCantidad = Math.min(10, it.cantidad + delta);
            if (nuevaCantidad <= 0) return null;
            return {
              ...it,
              cantidad: nuevaCantidad,
              subtotal: nuevaCantidad * it.precioUnitario
            };
          }
          return it;
        })
        .filter((it): it is ItemCarritoOnline => it !== null)
    );
  }

  /**
   * Actualiza los datos del menor asociado a un ítem del carrito
   */
  actualizarDatosMenor(id: string, cambios: { nombreMenor?: string; edadMenor?: number }): void {
    this.carrito.update((actual) =>
      actual.map((it) => (it.id === id ? { ...it, ...cambios } : it))
    );
  }

  /**
   * Vacía todos los ítems del carrito
   */
  limpiarCarrito(): void {
    this.carrito.set([]);
  }

  /**
   * Control visual del drawer del carrito
   */
  abrirCarrito(): void {
    this.carritoAbierto.set(true);
  }

  cerrarCarrito(): void {
    this.carritoAbierto.set(false);
  }

  private generarIdempotencyKey(explicitKey?: string): string {
    if (explicitKey && explicitKey.trim().length > 0) {
      return explicitKey.trim();
    }
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `tdn-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  }

  /**
   * Envía la solicitud de compra al backend público
   */
  procesarCompra(req: CompraOnlineRequest, idempotencyKey?: string): Observable<CompraOnlineResponse> {
    const headers = new HttpHeaders({ 'Idempotency-Key': this.generarIdempotencyKey(idempotencyKey) });
    return this.http.post<CompraOnlineResponse>(`${this.baseUrl}/comprar`, req, { headers }).pipe(
      tap((res) => {
        this.ordenReciente.set(res);
        const boletas = res.tickets || res.boletas || [];
        this.guardarBoletosEnStorage(boletas, res);
        this.limpiarCarrito();
        this.cerrarCarrito();
      })
    );
  }

  /**
   * Consulta los boletos vigentes del día verificando documento + correo o código de orden
   */
  consultarBoletos(documento: string, verificacion?: string): Observable<TicketOnline[]> {
    const doc = documento.trim();
    let params = new HttpParams()
      .set('documento', doc)
      .set('identificador', doc);

    const verif = (verificacion || '').trim();
    if (verif) {
      if (verif.includes('@')) {
        params = params.set('correo', verif.toLowerCase());
      } else {
        params = params.set('codigoOrden', verif.toUpperCase());
      }
    }

    return this.http.get<TicketOnline[]>(`${this.baseUrl}/mis-boletos`, { params }).pipe(
      tap((boletos) => {
        if (boletos && boletos.length > 0) {
          this.boletosLocales.set(boletos);
        }
      })
    );
  }

  /**
   * Carga la configuración comercial pública del parque (horarios, ubicación, redes, promo)
   */
  obtenerConfiguracionPublica(): Observable<TiendaConfigPublica> {
    return this.http.get<TiendaConfigPublica>(`${this.baseUrl}/configuracion`).pipe(
      tap((cfg) => {
        if (cfg) {
          this.configPublica.set(cfg);
        }
      })
    );
  }

  /**
   * Carga los paquetes activos de Alquiler para Fiestas
   */
  obtenerCatalogoAlquileres(): Observable<PaqueteAlquiler[]> {
    this.cargandoAlquileres.set(true);
    this.errorAlquileres.set(null);
    return this.http.get<PaqueteAlquiler[]>(`${this.baseUrl}/alquileres/catalogo`).pipe(
      tap({
        next: (paquetes) => {
          this.paquetesAlquiler.set(paquetes || []);
          this.cargandoAlquileres.set(false);
        },
        error: (err) => {
          this.errorAlquileres.set(
            err.error?.detalles || err.error?.mensaje || 'No se pudo cargar el catálogo de alquileres'
          );
          this.cargandoAlquileres.set(false);
        }
      })
    );
  }

  /**
   * Envía una reserva o solicitud de cotización de alquiler para fiestas
   */
  crearReservaAlquiler(req: ReservaAlquilerRequest, idempotencyKey?: string): Observable<ReservaAlquilerResponse> {
    const headers = new HttpHeaders({ 'Idempotency-Key': this.generarIdempotencyKey(idempotencyKey) });
    return this.http.post<ReservaAlquilerResponse>(`${this.baseUrl}/alquileres/reservar`, req, { headers });
  }

  /**
   * Consulta una reserva de alquiler por código y documento del cliente
   */
  consultarReservaAlquiler(codigoReserva: string, documento: string): Observable<ReservaAlquilerResponse> {
    const params = new HttpParams()
      .set('codigoReserva', codigoReserva.trim())
      .set('documento', documento.trim());
    return this.http.get<ReservaAlquilerResponse>(`${this.baseUrl}/alquileres/consultar`, { params });
  }

  /**
   * Carga boletos persistidos previamente en el navegador si no superan 24h de TTL
   */
  private cargarBoletosDesdeStorage(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const ahora = Date.now();
    try {
      const guardados = localStorage.getItem(STORAGE_KEY_BOLETOS);
      if (guardados) {
        const parsed = this.extraerConTtl<TicketOnline[]>(JSON.parse(guardados), ahora);
        if (parsed && Array.isArray(parsed)) {
          this.boletosLocales.set(parsed);
        } else {
          localStorage.removeItem(STORAGE_KEY_BOLETOS);
        }
      }
      const ordenRaw = localStorage.getItem(STORAGE_KEY_ORDEN);
      if (ordenRaw) {
        const parsedOrden = this.extraerConTtl<CompraOnlineResponse>(JSON.parse(ordenRaw), ahora);
        if (parsedOrden && typeof parsedOrden === 'object') {
          this.ordenReciente.set(parsedOrden);
        } else {
          localStorage.removeItem(STORAGE_KEY_ORDEN);
        }
      }
    } catch {
      // Ignorar errores de parseo en almacenamiento local
    }
  }

  private extraerConTtl<T>(valor: unknown, ahora: number): T | null {
    if (!valor || typeof valor !== 'object') return null;
    const envelope = valor as Partial<StoredWithTtl<T>>;
    if (typeof envelope.savedAt === 'number' && Number.isFinite(envelope.savedAt) && 'data' in envelope) {
      if (ahora - envelope.savedAt > STORAGE_TTL_MS) {
        return null;
      }
      return envelope.data ?? null;
    }
    return null;
  }

  /**
   * Guarda boletos en localStorage con TTL de 24h para acceso inmediato sin red
   */
  guardarBoletosEnStorage(boletos: TicketOnline[], orden?: CompraOnlineResponse): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const savedAt = Date.now();
    try {
      localStorage.setItem(STORAGE_KEY_BOLETOS, JSON.stringify({ data: boletos, savedAt }));
      if (orden) {
        localStorage.setItem(STORAGE_KEY_ORDEN, JSON.stringify({ data: orden, savedAt }));
      }
      this.boletosLocales.set(boletos);
    } catch {
      // Ignorar quota errors
    }
  }

  limpiarBoletosLocales(): void {
    if (typeof window !== 'undefined' && window.localStorage) {
      try {
        localStorage.removeItem(STORAGE_KEY_BOLETOS);
        localStorage.removeItem(STORAGE_KEY_ORDEN);
      } catch {
        // Ignorar errores de almacenamiento
      }
    }
    this.boletosLocales.set([]);
    this.ordenReciente.set(null);
  }
}
