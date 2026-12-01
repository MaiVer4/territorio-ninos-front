import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject, catchError, forkJoin, map, of, switchMap, takeUntil } from 'rxjs';
import { AlquilerAdminService } from './alquiler-admin.service';
import { ReporteAtraccionService } from './reporte-atraccion.service';
import { ReporteAtraccion, SeveridadReporte, TipoReporteAtraccion } from '../models/reporte-atraccion.model';
import { ReservaAlquilerResponse } from '../models/tienda.model';

export type TipoNotificacionAdmin = 'NOVEDAD' | 'RESERVA_FIESTA' | 'COTIZACION_FIESTA';

export interface AdminNotificacionItem {
  id: string;
  tipo: TipoNotificacionAdmin;
  titulo: string;
  detalle: string;
  etiqueta: string;
  urgente: boolean;
  fechaIso: string;
  ruta: string[];
  queryParams: Record<string, string>;
}

const STORAGE_KEY_LEIDAS = 'tdn_admin_notificaciones_leidas';
const MAX_IDS_LEIDAS = 200;

@Injectable({
  providedIn: 'root'
})
export class AdminNotificacionesService {
  private readonly reporteAtraccionService = inject(ReporteAtraccionService);
  private readonly alquilerAdminService = inject(AlquilerAdminService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly cargarTrigger$ = new Subject<void>();
  private readonly cancelar$ = new Subject<void>();

  private readonly _notificaciones = signal<AdminNotificacionItem[]>([]);
  private readonly _cargando = signal<boolean>(false);
  private readonly _error = signal<string | null>(null);
  private readonly _leidasIds = signal<Set<string>>(this.cargarLeidasDesdeStorage());

  readonly notificaciones = this._notificaciones.asReadonly();
  readonly cargando = this._cargando.asReadonly();
  readonly error = this._error.asReadonly();
  readonly leidasIds = this._leidasIds.asReadonly();

  readonly totalNoLeidas = computed(() => {
    const leidas = this._leidasIds();
    return this._notificaciones().filter((n) => !leidas.has(n.id)).length;
  });

  readonly hasUnread = computed(() => this.totalNoLeidas() > 0);

  readonly totalNovedades = computed(() =>
    this._notificaciones().filter((n) => n.tipo === 'NOVEDAD').length
  );

  readonly totalAlquileres = computed(() =>
    this._notificaciones().filter(
      (n) => n.tipo === 'RESERVA_FIESTA' || n.tipo === 'COTIZACION_FIESTA'
    ).length
  );

  constructor() {
    this.cargarTrigger$
      .pipe(
        switchMap(() => {
          this._cargando.set(true);
          this._error.set(null);

          let falloNovedades = false;
          let falloReservas = false;

          return forkJoin({
            novedades: this.reporteAtraccionService.listar().pipe(
              catchError(() => {
                falloNovedades = true;
                return of([] as ReporteAtraccion[]);
              })
            ),
            reservas: this.alquilerAdminService.listarReservas('PENDIENTE').pipe(
              catchError(() => {
                falloReservas = true;
                return of([] as ReservaAlquilerResponse[]);
              })
            )
          }).pipe(
            takeUntil(this.cancelar$),
            map(({ novedades, reservas }) => ({ novedades, reservas, falloNovedades, falloReservas })),
            catchError(() => {
              this._error.set('No se pudieron cargar las notificaciones del sistema.');
              this._cargando.set(false);
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(({ novedades, reservas, falloNovedades, falloReservas }) => {
        if (falloNovedades && falloReservas) {
          this._error.set('No se pudieron cargar las notificaciones del sistema.');
          this._cargando.set(false);
          return;
        }

        const itemsNovedades = (novedades || [])
          .filter((r) => r.estado !== 'RESUELTO')
          .map((r) => this.mapearNovedad(r));

        const itemsReservas = (reservas || [])
          .filter((r) => r.estado === 'PENDIENTE')
          .map((r) => this.mapearReserva(r));

        const combinadas = [...itemsNovedades, ...itemsReservas].sort((a, b) =>
          (b.fechaIso || '').localeCompare(a.fechaIso || '')
        );

        this._notificaciones.set(combinadas);
        if (falloNovedades || falloReservas) {
          this._error.set(
            falloNovedades
              ? 'No se pudieron consultar las novedades de atracciones.'
              : 'No se pudieron consultar las reservas de fiestas.'
          );
        }
        this._cargando.set(false);
      });
  }

  cargar(): void {
    this.cargarTrigger$.next();
  }

  limpiarEstado(): void {
    this.cancelar$.next();
    this._notificaciones.set([]);
    this._error.set(null);
    this._cargando.set(false);
  }

  marcarLeida(id: string): void {
    if (!id) return;
    this._leidasIds.update((prev) => {
      if (prev.has(id)) return prev;
      const next = new Set(prev);
      next.add(id);
      return this.recortarSet(next);
    });
    this.guardarLeidasEnStorage();
  }

  marcarTodasLeidas(): void {
    const items = this._notificaciones();
    if (!items.length) return;
    this._leidasIds.update((prev) => {
      const next = new Set(prev);
      for (const item of items) {
        next.add(item.id);
      }
      return this.recortarSet(next);
    });
    this.guardarLeidasEnStorage();
  }

  esLeida(id: string): boolean {
    return this._leidasIds().has(id);
  }

  private mapearNovedad(r: ReporteAtraccion): AdminNotificacionItem {
    const tipoLabel = this.formatearTipoReporte(r.tipoReporte);
    const severidadLabel = this.formatearSeveridad(r.severidad);
    const etiqueta = r.atraccionDesactivada
      ? `${tipoLabel} · Fuera de servicio`
      : `${tipoLabel} · ${severidadLabel}`;
    const autor = r.usuarioReportaNombre ? ` (${r.usuarioReportaNombre})` : '';

    return {
      id: `novedad-${r.id}-${r.estado}`,
      tipo: 'NOVEDAD',
      titulo: r.atraccionNombre,
      detalle: `${r.descripcion}${autor}`,
      etiqueta,
      urgente: r.severidad === 'CRITICA' || r.severidad === 'ALTA' || Boolean(r.atraccionDesactivada),
      fechaIso: r.fechaReporte || '',
      ruta: ['/admin/auditoria'],
      queryParams: { tab: 'novedades' }
    };
  }

  private mapearReserva(r: ReservaAlquilerResponse): AdminNotificacionItem {
    const esCotizacion =
      r.modalidadPago === 'POR_COTIZAR' ||
      Boolean(r.requiereCotizacionItems) ||
      Boolean(r.requiereCotizacionTransporte);

    const etiqueta = esCotizacion
      ? 'Cotización fiesta'
      : r.modalidadPago === 'TOTAL'
        ? 'Reserva pagada'
        : 'Reserva anticipo';

    const cantidadPaquetes = r.items?.length || 0;
    return {
      id: `alquiler-${r.id}-${r.estado}`,
      tipo: esCotizacion ? 'COTIZACION_FIESTA' : 'RESERVA_FIESTA',
      titulo: `${r.codigoReserva} · ${r.nombreCliente}`,
      detalle: `${r.fechaEvento} · ${r.municipio} · ${cantidadPaquetes} ${cantidadPaquetes === 1 ? 'paquete' : 'paquetes'}`,
      etiqueta,
      urgente: esCotizacion,
      fechaIso: r.fechaCreacion || r.fechaEvento || '',
      ruta: ['/admin/configuracion'],
      queryParams: { tab: 'tienda', subtab: 'reservas' }
    };
  }

  private formatearTipoReporte(tipo: TipoReporteAtraccion): string {
    switch (tipo) {
      case 'DANO':
        return 'Daño';
      case 'FALTA_SUPLEMENTOS':
        return 'Falta de insumos';
      case 'MANTENIMIENTO_PREVENTIVO':
        return 'Mantenimiento';
      default:
        return 'Novedad';
    }
  }

  private formatearSeveridad(sev: SeveridadReporte): string {
    switch (sev) {
      case 'CRITICA':
        return 'Crítica';
      case 'ALTA':
        return 'Alta';
      case 'MEDIA':
        return 'Media';
      default:
        return 'Baja';
    }
  }

  private recortarSet(set: Set<string>): Set<string> {
    if (set.size <= MAX_IDS_LEIDAS) return set;
    const arr = Array.from(set);
    return new Set(arr.slice(arr.length - MAX_IDS_LEIDAS));
  }

  private cargarLeidasDesdeStorage(): Set<string> {
    try {
      if (typeof localStorage === 'undefined') return new Set();
      const raw = localStorage.getItem(STORAGE_KEY_LEIDAS);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return new Set();
      return new Set(parsed.filter((x): x is string => typeof x === 'string'));
    } catch {
      return new Set();
    }
  }

  private guardarLeidasEnStorage(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(STORAGE_KEY_LEIDAS, JSON.stringify(Array.from(this._leidasIds())));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }
}
