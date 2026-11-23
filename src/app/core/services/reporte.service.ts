import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { catchError, finalize, map, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  BoletaVendidaTurno,
  DatosGraficosReporte,
  DetalleConciliacionTurno,
  FiltroPeriodoReporte,
  ReporteTurno,
  RotacionAtraccion
} from '../models/reporte.model';
import { MetodoPagoPOS } from '../models/enums';
import { getLocalDateIso, toStartOfDayIso, toEndOfDayIso } from '../utils/date.util';
import { NotificationService } from './notification.service';
import { CajaService } from './caja.service';

interface RawReporteTurnoDTO {
  turnoId?: number;
  id?: number;
  usuarioId?: number;
  idUsuario?: number;
  nombreCajero?: string;
  cajero?: string;
  rol?: string;
  fechaApertura?: string;
  apertura?: string;
  fechaCierre?: string;
  cierre?: string;
  baseInicial?: number;
  base?: number;
  ventasEfectivoSistema?: number;
  efectivo?: number;
  ventasElectronicoSistema?: number;
  electronico?: number;
  totalFacturado?: number;
  ventas?: number;
  totalEsperadoEfectivo?: number;
  esperado?: number;
  montoFisicoDeclarado?: number;
  fisico?: number;
  diferencia?: number;
  tieneDescuadre?: boolean;
  estadoConciliacion?: string;
  estadoTurno?: string;
  totalTransacciones?: number;
  tiquetes?: number;
  activo?: boolean;
}

interface RawRotacionAtraccionDTO {
  atraccionId?: number;
  id?: number;
  nombre?: string;
  nombreAtraccion?: string;
  tipo?: string;
  tipoAtraccion?: string;
  volumenVisitas?: number;
  cantidadTotalUsos?: number;
  ocupacionPromedioPorcentaje?: number;
  porcentajeOcupacion?: number;
  ingresosBrutos?: number;
  tiempoPromedioMinutos?: number;
  tendenciaPorcentaje?: number;
}

interface RawDetalleTurnoDTO {
  boletasVendidas?: BoletaVendidaTurno[];
  turno?: {
    turnoId?: number;
    usuarioId?: number;
    nombreCajero?: string;
    cajaNombre?: string;
    fechaApertura?: string;
    fechaCierre?: string;
    baseInicial?: number;
    ventasEfectivoSistema?: number;
    ventasElectronicoSistema?: number;
    totalFacturado?: number;
    totalEsperadoEfectivo?: number;
    montoFisicoDeclarado?: number;
    diferencia?: number;
    estadoConciliacion?: string;
    observaciones?: string;
  };
  ventas?: Array<{
    ventaId?: number;
    fechaVenta?: string;
    clienteNombre?: string;
    metodoPago?: string;
    lineas?: Array<{
      lineaId?: number;
      atraccionNombre?: string;
      menorNombre?: string;
      precioUnitario?: number;
      subtotal?: number;
      boletas?: Array<{ uuidCodigo?: string }>;
    }>;
  }>;
}

@Injectable({
  providedIn: 'root'
})
export class ReporteService {
  private http = inject(HttpClient);
  private cajaService = inject(CajaService);
  private notificationService = inject(NotificationService);

  private readonly apiUrl = `${environment.apiUrl}/reportes`;

  readonly descargandoArchivo = signal<boolean>(false);
  readonly formatoDescargaActivo = signal<'csv' | 'pdf' | null>(null);

  /**
   * Consulta los turnos con detalle contable de conciliación y arqueo (HU-36.08, HU-36.10).
   */
  consultarTurnosConciliacion(filtros?: {
    fecha?: string;
    fechaInicio?: string;
    fechaFin?: string;
    cajero?: string;
  }): Observable<ReporteTurno[]> {
    let params = new HttpParams();
    const inicioIso = toStartOfDayIso(filtros?.fechaInicio);
    const finIso = toEndOfDayIso(filtros?.fechaFin);
    if (inicioIso) params = params.set('fechaInicio', inicioIso);
    if (finIso) params = params.set('fechaFin', finIso);

    return this.http.get<RawReporteTurnoDTO[]>(`${this.apiUrl}/turnos`, { params }).pipe(
      map(items => (items || []).map(item => this.mapearReporteTurno(item))),
      catchError(() => {
        // Fallback robusto combinando con CajaService
        const fechaHistorial = (filtros?.fecha && filtros.fecha.trim() !== '')
          ? filtros.fecha.trim()
          : (filtros?.fechaInicio && filtros.fechaInicio.trim() !== '')
            ? filtros.fechaInicio.trim()
            : undefined;

        return this.cajaService.getHistorial(fechaHistorial).pipe(
          map(turnosCaja => {
            return (turnosCaja || []).map(t => {
              const base = t.montoInicial || 0;
              const ventas = t.totalVentas || 0;
              const efectivo = t.totalEfectivo ?? 0;
              const electronico = t.totalOtrosMedios ?? 0;
              const esperado = base + efectivo;
              const fisico = t.montoFinal !== undefined ? t.montoFinal : esperado;
              const diferencia = fisico - esperado;
              const tieneDescuadre = Math.abs(diferencia) > 0;

              return {
                id: t.id,
                idUsuario: t.idUsuario,
                cajero: t.nombreCajero || `Cajero #${t.idUsuario}`,
                rol: 'Taquillero',
                apertura: t.fechaApertura,
                cierre: t.fechaCierre,
                base,
                efectivo,
                electronico,
                ventas,
                esperado,
                fisico,
                diferencia,
                tieneDescuadre,
                tiquetes: 0,
                activo: t.estado === 'ABIERTO'
              };
            });
          }),
          catchError(() => of([]))
        );
      })
    );
  }

  /**
   * Obtiene la conciliación y listado de boletas vendidas durante el turno (HU-36.11 / CA-04).
   */
  obtenerDetalleConciliacionTurno(turnoId: number): Observable<DetalleConciliacionTurno> {
    return this.http.get<RawDetalleTurnoDTO>(`${this.apiUrl}/turnos/${turnoId}/detalle`).pipe(
      map(raw => this.mapearDetalleTurno(raw, turnoId)),
      catchError(err => {
        this.notificationService.error(
          'No fue posible cargar el detalle contable del turno. Intenta nuevamente.',
          'Error al Consultar Turno'
        );
        return throwError(() => err);
      })
    );
  }

  /**
   * Obtiene métricas de rotación y rentabilidad por atracción (HU-37.05, HU-37.06).
   */
  obtenerRotacionAtracciones(filtro?: FiltroPeriodoReporte): Observable<RotacionAtraccion[]> {
    let params = new HttpParams();
    if (filtro?.periodo) params = params.set('periodo', filtro.periodo);
    const inicioIso = toStartOfDayIso(filtro?.fechaInicio);
    const finIso = toEndOfDayIso(filtro?.fechaFin);
    if (inicioIso) params = params.set('fechaInicio', inicioIso);
    if (finIso) params = params.set('fechaFin', finIso);

    return this.http.get<RawRotacionAtraccionDTO[]>(`${this.apiUrl}/rotacion-atracciones`, { params }).pipe(
      map(data => {
        if (!Array.isArray(data)) {
          throw new Error('Estructura de rotación vacía o inválida');
        }
        return data.map((item) => ({
          atraccionId: item.atraccionId ?? item.id ?? 0,
          nombre: item.nombre || item.nombreAtraccion || 'Atracción',
          tipo: (item.tipo || item.tipoAtraccion || 'TEMPORIZADA') as RotacionAtraccion['tipo'],
          volumenVisitas: Number(item.volumenVisitas ?? item.cantidadTotalUsos ?? 0),
          ocupacionPromedioPorcentaje: Number(item.ocupacionPromedioPorcentaje ?? item.porcentajeOcupacion ?? 0),
          ingresosBrutos: Number(item.ingresosBrutos ?? 0),
          tiempoPromedioMinutos: Number(item.tiempoPromedioMinutos ?? 0),
          tendenciaPorcentaje: Number(item.tendenciaPorcentaje ?? 0)
        }));
      }),
      catchError(err => {
        this.notificationService.error(
          'No fue posible cargar las métricas de rotación de atracciones.',
          'Error de Reportes'
        );
        return throwError(() => err);
      })
    );
  }

  /**
   * Obtiene series estadísticas para gráficos de Chart.js según el período (HU-40.06..08).
   */
  obtenerDatosGraficos(filtro?: FiltroPeriodoReporte): Observable<DatosGraficosReporte> {
    const periodo = filtro?.periodo || 'HOY';
    let params = new HttpParams().set('periodo', periodo);
    if (filtro?.fechaInicio && filtro.fechaInicio.trim() !== '') {
      params = params.set('fechaInicio', filtro.fechaInicio.trim());
    }
    if (filtro?.fechaFin && filtro.fechaFin.trim() !== '') {
      params = params.set('fechaFin', filtro.fechaFin.trim());
    }

    return this.http.get<DatosGraficosReporte>(`${this.apiUrl}/graficos`, { params }).pipe(
      catchError(() => of<DatosGraficosReporte>({
        ventasPorHora: [],
        evolucionSemanal: [],
        distribucionMetodosPago: []
      }))
    );
  }

  /**
   * Descarga de respuesta binaria Blob (responseType: 'blob') con nombre fecheado (HU-39.06..08).
   */
  descargarReporteFinancieroBlob(formato: 'csv' | 'pdf', fechaReferencia?: string): Observable<Blob> {
    const fecha = fechaReferencia || getLocalDateIso();
    const nombreArchivo = `reporte_financiero_${fecha}.${formato}`;

    this.descargandoArchivo.set(true);
    this.formatoDescargaActivo.set(formato);

    return this.http
      .get(`${this.apiUrl}/exportar/${formato}`, {
        params: {
          fechaInicio: toStartOfDayIso(fecha) || fecha,
          fechaFin: toEndOfDayIso(fecha) || fecha
        },
        responseType: 'blob'
      })
      .pipe(
        tap(blob => {
          this.dispararDescargaBlobEnNavegador(blob, nombreArchivo);
          this.notificationService.success(`Reporte ${formato.toUpperCase()} descargado con éxito`, 'Descarga Completada');
        }),
        catchError(err => {
          this.notificationService.error(
            `No fue posible generar el reporte ${formato.toUpperCase()}. Intenta nuevamente.`,
            'Error de Exportación'
          );
          return throwError(() => err);
        }),
        finalize(() => {
          this.descargandoArchivo.set(false);
          this.formatoDescargaActivo.set(null);
        })
      );
  }

  private dispararDescargaBlobEnNavegador(blob: Blob, nombreArchivo: string): void {
    if (typeof window === 'undefined') return;

    try {
      const url = URL.createObjectURL(blob);
      const enlace = document.createElement('a');
      enlace.href = url;
      enlace.setAttribute('download', nombreArchivo);
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      URL.revokeObjectURL(url);
    } catch {
      // Ignorar errores en DOM virtual
    }
  }

  private mapearReporteTurno(raw: RawReporteTurnoDTO): ReporteTurno {
    const diferencia = Number(raw?.diferencia ?? 0);
    const tieneDescuadre = typeof raw?.tieneDescuadre === 'boolean'
      ? raw.tieneDescuadre
      : (raw?.estadoConciliacion ? raw.estadoConciliacion !== 'CUADRADO' : Math.abs(diferencia) > 0);
    const activo = typeof raw?.activo === 'boolean'
      ? raw.activo
      : raw?.estadoTurno === 'ABIERTO';

    return {
      id: Number(raw?.turnoId ?? raw?.id ?? 0),
      idUsuario: Number(raw?.usuarioId ?? raw?.idUsuario ?? 0),
      cajero: raw?.nombreCajero || raw?.cajero || `Cajero #${raw?.usuarioId ?? raw?.idUsuario ?? ''}`,
      rol: raw?.rol || 'Taquillero',
      apertura: raw?.fechaApertura || raw?.apertura || '',
      cierre: raw?.fechaCierre ?? raw?.cierre,
      base: Number(raw?.baseInicial ?? raw?.base ?? 0),
      efectivo: Number(raw?.ventasEfectivoSistema ?? raw?.efectivo ?? 0),
      electronico: Number(raw?.ventasElectronicoSistema ?? raw?.electronico ?? 0),
      ventas: Number(raw?.totalFacturado ?? raw?.ventas ?? 0),
      esperado: Number(raw?.totalEsperadoEfectivo ?? raw?.esperado ?? 0),
      fisico: Number(raw?.montoFisicoDeclarado ?? raw?.fisico ?? 0),
      diferencia,
      tieneDescuadre,
      tiquetes: Number(raw?.totalTransacciones ?? raw?.tiquetes ?? 0),
      activo
    };
  }

  private mapearDetalleTurno(raw: RawDetalleTurnoDTO, fallbackTurnoId: number): DetalleConciliacionTurno {
    if (Array.isArray(raw?.boletasVendidas)) {
      return raw as DetalleConciliacionTurno;
    }

    const t = raw?.turno || {};
    const diferencia = Number(t.diferencia ?? 0);
    const tieneDescuadre = t.estadoConciliacion ? t.estadoConciliacion !== 'CUADRADO' : Math.abs(diferencia) > 0;
    const boletasVendidas: BoletaVendidaTurno[] = [];

    for (const venta of raw?.ventas || []) {
      const horaVenta = this.formatearHoraVenta(venta?.fechaVenta);
      const metodoPago = (venta?.metodoPago || 'EFECTIVO') as MetodoPagoPOS;
      const lineas = Array.isArray(venta?.lineas) ? venta.lineas : [];

      for (let lineaIdx = 0; lineaIdx < lineas.length; lineaIdx++) {
        const linea = lineas[lineaIdx];
        const boletas = Array.isArray(linea?.boletas) ? linea.boletas : [];
        if (boletas.length > 0) {
          for (let idx = 0; idx < boletas.length; idx++) {
            const ticket = boletas[idx];
            const uuid = ticket?.uuidCodigo ? String(ticket.uuidCodigo) : '';
            boletasVendidas.push({
              idBoleta: uuid || `L-${linea?.lineaId ?? `${venta?.ventaId}-${lineaIdx}`}-${idx}`,
              codigoBoleta: uuid ? `BOL-${uuid.slice(0, 6).toUpperCase()}` : `VTA-${venta?.ventaId ?? ''}`,
              uuid,
              horaVenta,
              atraccionNombre: linea?.atraccionNombre || 'N/A',
              menorNombre: linea?.menorNombre || venta?.clienteNombre || 'Sin menor asociado',
              metodoPago,
              valor: Number(linea?.precioUnitario ?? linea?.subtotal ?? 0)
            });
          }
        } else {
          boletasVendidas.push({
            idBoleta: `L-${linea?.lineaId ?? `${venta?.ventaId}-${lineaIdx}`}`,
            codigoBoleta: `VTA-${venta?.ventaId ?? ''}`,
            uuid: '',
            horaVenta,
            atraccionNombre: linea?.atraccionNombre || 'N/A',
            menorNombre: linea?.menorNombre || venta?.clienteNombre || 'Sin menor asociado',
            metodoPago,
            valor: Number(linea?.subtotal ?? linea?.precioUnitario ?? 0)
          });
        }
      }
    }

    return {
      turnoId: Number(t.turnoId ?? fallbackTurnoId),
      cajeroId: Number(t.usuarioId ?? 0),
      cajeroNombre: t.nombreCajero || `Cajero #${t.usuarioId ?? ''}`,
      cajaNombre: t.cajaNombre || 'Caja Principal',
      fechaApertura: t.fechaApertura || '',
      fechaCierre: t.fechaCierre,
      montoBase: Number(t.baseInicial ?? 0),
      recaudoEfectivo: Number(t.ventasEfectivoSistema ?? 0),
      recaudoElectronico: Number(t.ventasElectronicoSistema ?? 0),
      totalVentas: Number(t.totalFacturado ?? 0),
      efectivoEsperado: Number(t.totalEsperadoEfectivo ?? 0),
      efectivoFisicoDeclarado: Number(t.montoFisicoDeclarado ?? 0),
      diferenciaArqueo: diferencia,
      tieneDescuadre,
      justificacionDescuadre: t.observaciones,
      boletasVendidas
    };
  }

  private formatearHoraVenta(fechaIso?: string | null): string {
    if (!fechaIso) return '';
    const d = new Date(fechaIso);
    if (Number.isNaN(d.getTime())) return String(fechaIso);
    return d.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  }
}
