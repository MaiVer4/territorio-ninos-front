import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  AuditoriaTicket,
  IncidenteOperativo,
  ResumenInactividadDTO,
  TimelineEventoTicket,
  TipoHitoTimeline
} from '../models/auditoria.model';

export interface ResultadoValidacionFormatoBusqueda {
  esValido: boolean;
  tipo: 'UUID_V4' | 'CEDULA' | 'CODIGO_BOLETA' | 'INVALIDO';
  terminoSanitizado?: string;
  mensajeError?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuditoriaService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/auditoria`;

  /**
   * Valida estrictamente el formato de búsqueda: UUID v4 o Documento de Identidad / Cédula (HU-38.08).
   */
  validarFormatoBusqueda(termino: string): ResultadoValidacionFormatoBusqueda {
    const limpio = (termino || '').trim();
    if (!limpio) {
      return { esValido: false, tipo: 'INVALIDO', terminoSanitizado: '', mensajeError: 'Ingresa un UUID v4 o documento de identidad.' };
    }

    // Expresión regular estándar para UUID v4
    const uuidV4Regex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (uuidV4Regex.test(limpio)) {
      return { esValido: true, tipo: 'UUID_V4', terminoSanitizado: limpio };
    }

    // Expresión regular para documento de identidad (cédula colombiana 5 a 12 dígitos)
    const cedulaRegex = /^\d{5,12}$/;
    if (cedulaRegex.test(limpio)) {
      return { esValido: true, tipo: 'CEDULA', terminoSanitizado: limpio };
    }

    // Código legible de boleta
    const codigoBoletaRegex = /^BOL-[A-Z0-9-]{3,15}$/i;
    if (codigoBoletaRegex.test(limpio)) {
      return { esValido: true, tipo: 'CODIGO_BOLETA', terminoSanitizado: limpio.toUpperCase() };
    }

    return {
      esValido: false,
      tipo: 'INVALIDO',
      terminoSanitizado: limpio,
      mensajeError: 'Formato inválido. Debe ser un UUID v4 (ej. 12345678-1234-4234-8234-123456789abc) o cédula numérica (5-12 dígitos).'
    };
  }

  /**
   * Localiza el expediente técnico completo de una boleta con su timeline cronológico (HU-38.08..10).
   */
  buscarExpedienteTicket(termino: string): Observable<AuditoriaTicket | null> {
    const validacion = this.validarFormatoBusqueda(termino);
    if (!validacion.esValido) {
      return of(null);
    }

    const criterio = termino.trim();
    return this.http
      .get<unknown>(`${this.apiUrl}/tickets/${encodeURIComponent(criterio)}`)
      .pipe(map(raw => this.normalizarExpediente(raw, criterio)));
  }

  /**
   * Consulta el registro de incidentes y pausas operativas (HU-41.05..07).
   */
  obtenerIncidentesYPausas(): Observable<IncidenteOperativo[]> {
    return this.http
      .get<unknown>(`${this.apiUrl}/incidentes`)
      .pipe(map(raw => this.normalizarIncidentes(raw)));
  }

  private normalizarExpediente(raw: unknown, criterio: string): AuditoriaTicket | null {
    if (!raw) return null;
    const item = Array.isArray(raw)
      ? (raw.find(
          r =>
            r &&
            typeof r === 'object' &&
            String((r as Record<string, unknown>)['ticketUuid'] ?? '').toLowerCase() ===
              criterio.toLowerCase()
        ) ?? raw[0])
      : raw;

    if (!item || typeof item !== 'object') return null;
    const dto = item as Record<string, unknown>;
    const ticketUuid = String(dto['ticketUuid'] ?? '');
    const codigoBoleta = String(
      dto['codigoBoleta'] ??
        dto['codigoTicket'] ??
        (ticketUuid ? `BOL-${ticketUuid.substring(0, 6).toUpperCase()}` : '')
    );

    const eventosRaw = Array.isArray(dto['eventos']) ? dto['eventos'] : [];
    const eventos: TimelineEventoTicket[] = eventosRaw.map((ev, idx) =>
      this.normalizarEventoTimeline(ev as Record<string, unknown>, String(dto['atraccionNombre'] ?? ''), idx)
    );

    return {
      ...(dto as Partial<AuditoriaTicket>),
      ticketUuid,
      codigoBoleta,
      clienteNombre: (dto['clienteNombre'] ?? dto['nombreCliente']) as string | undefined,
      clienteDocumento: (dto['clienteDocumento'] ?? dto['documentoCliente']) as string | undefined,
      menorNombre: String(dto['menorNombre'] ?? dto['nombreMenor'] ?? 'Sin menor asignado'),
      atraccionNombre: String(dto['atraccionNombre'] ?? dto['nombreAtraccion'] ?? 'Atracción'),
      estadoActual: String(dto['estadoActual'] ?? dto['estadoTicket'] ?? 'PAGADO'),
      fechaCompra: (dto['fechaCompra'] ?? dto['fechaEmision']) as string | undefined,
      eventos
    };
  }

  private normalizarEventoTimeline(
    ev: Record<string, unknown>,
    atraccionNombre: string,
    idx: number
  ): TimelineEventoTicket {
    const estadoOrigen = (ev['estadoOrigen'] as string | undefined) || '';
    const estadoDestino = (ev['estadoDestino'] as string | undefined) || '';
    const motivo = (ev['motivo'] as string | undefined) || '';
    const usuarioNombre = (ev['usuarioNombre'] as string | undefined) || undefined;
    const dispositivoInfo = (ev['dispositivoInfo'] as string | undefined) || '';
    const tipoHitoExistente = ev['tipoHito'] as TipoHitoTimeline | undefined;
    const tipoHito =
      tipoHitoExistente ?? this.inferirTipoHito(estadoOrigen, estadoDestino, motivo, dispositivoInfo);

    const metadatosExistentes =
      ev['metadatos'] && typeof ev['metadatos'] === 'object'
        ? (ev['metadatos'] as Record<string, unknown>)
        : {};

    const esTaquilla = tipoHito === 'VENTA_CAJA' || tipoHito === 'REIMPRESION_TAQUILLA';

    return {
      ...(ev as Partial<TimelineEventoTicket>),
      idEvento: String(ev['idEvento'] ?? ev['id'] ?? `ev-${idx}`),
      tipoHito,
      titulo:
        (ev['titulo'] as string | undefined) ||
        (ev['tituloHito'] as string | undefined) ||
        this.obtenerTituloHitoPorDefecto(tipoHito, estadoDestino),
      descripcion:
        (ev['descripcion'] as string | undefined) ||
        motivo ||
        `${estadoOrigen ? `${estadoOrigen} → ` : ''}${estadoDestino || 'Evento registrado'}`,
      fechaHora:
        (ev['fechaHora'] as string | undefined) ||
        (ev['timestamp'] as string | undefined) ||
        (ev['fechaEvento'] as string | undefined) ||
        (ev['fechaLegible'] as string | undefined),
      metadatos: {
        cajeroEmisor:
          (metadatosExistentes['cajeroEmisor'] as string | undefined) ??
          (esTaquilla ? usuarioNombre : undefined),
        operarioValidador:
          (metadatosExistentes['operarioValidador'] as string | undefined) ??
          (!esTaquilla ? usuarioNombre : undefined),
        estacionFisica: String(
          metadatosExistentes['estacionFisica'] ??
            (dispositivoInfo || atraccionNombre || 'Sistema Central')
        ),
        duracionMinutosJuego: metadatosExistentes['duracionMinutosJuego'] as number | undefined,
        direccionIpTerminal: String(metadatosExistentes['direccionIpTerminal'] ?? 'N/D'),
        dispositivoTerminal:
          (metadatosExistentes['dispositivoTerminal'] as string | undefined) ??
          (dispositivoInfo || undefined),
        motivoIncidente:
          (metadatosExistentes['motivoIncidente'] as string | undefined) ??
          (motivo || undefined)
      }
    };
  }

  private inferirTipoHito(
    estadoOrigen: string,
    estadoDestino: string,
    motivo: string,
    dispositivoInfo: string
  ): TipoHitoTimeline {
    const m = motivo.toLowerCase();
    const disp = dispositivoInfo.toLowerCase();
    if (m.includes('reimpres') || disp.includes('impres')) return 'REIMPRESION_TAQUILLA';
    if (estadoDestino === 'PAUSADO') return 'PAUSA_APLICADA';
    if (estadoOrigen === 'PAUSADO' && estadoDestino === 'EN_USO') return 'REANUDACION_JUEGO';
    if (estadoDestino === 'CONSUMIDO' || estadoDestino === 'FINALIZADO') return 'CONFIRMACION_SALIDA';
    if (estadoDestino === 'EN_USO') return 'ESCANEO_ACCESO';
    return 'VENTA_CAJA';
  }

  private obtenerTituloHitoPorDefecto(tipoHito: TipoHitoTimeline, estadoDestino: string): string {
    switch (tipoHito) {
      case 'VENTA_CAJA':
        return 'Emisión de Boleta';
      case 'REIMPRESION_TAQUILLA':
        return 'Reimpresión en Taquilla';
      case 'ESCANEO_ACCESO':
        return 'Ingreso a Atracción';
      case 'PAUSA_APLICADA':
        return 'Pausa Operativa';
      case 'REANUDACION_JUEGO':
        return 'Reanudación de Juego';
      case 'CONFIRMACION_SALIDA':
        return estadoDestino === 'ANULADO' ? 'Ticket Anulado' : 'Salida / Consumo Confirmado';
    }
  }

  private normalizarIncidentes(raw: unknown): IncidenteOperativo[] {
    const lista = Array.isArray(raw)
      ? raw
      : raw && typeof raw === 'object' && Array.isArray((raw as Record<string, unknown>)['incidentes'])
        ? ((raw as Record<string, unknown>)['incidentes'] as unknown[])
        : [];

    return lista
      .filter((item): item is Record<string, unknown> => !!item && typeof item === 'object')
      .map((inc, idx) => {
        const duracionMinutos = Number(inc['duracionMinutos'] ?? 0);
        const tipoPausa = String(inc['tipo'] ?? inc['tipoPausa'] ?? 'PAUSA_INDIVIDUAL');
        const severidad = String(
          inc['severidad'] ??
            (tipoPausa === 'EMERGENCIA'
              ? 'CRITICA'
              : duracionMinutos > 5
                ? 'ALTA'
                : 'MEDIA')
        );
        return {
          ...(inc as Partial<IncidenteOperativo>),
          idIncidente: String(inc['idIncidente'] ?? inc['incidenteId'] ?? inc['id'] ?? `inc-${idx}`),
          atraccionId: inc['atraccionId'] as number | string | undefined,
          atraccionNombre: String(inc['atraccionNombre'] ?? inc['atraccion'] ?? 'Atracción'),
          operarioNombre: String(inc['operarioNombre'] ?? inc['operario'] ?? 'Operario'),
          tipo: tipoPausa,
          severidad,
          motivoJustificado: String(inc['motivoJustificado'] ?? inc['motivo'] ?? 'Sin motivo registrado'),
          fechaHoraInicio: String(
            inc['fechaHoraInicio'] ?? inc['fechaInicioPausa'] ?? inc['fechaInicio'] ?? inc['timestamp'] ?? ''
          ),
          fechaHoraFin: (inc['fechaHoraFin'] ?? inc['fechaFinPausa'] ?? inc['fechaFin']) as string | undefined,
          duracionMinutos,
          superaUmbralCincoMinutos:
            typeof inc['superaUmbralCincoMinutos'] === 'boolean'
              ? inc['superaUmbralCincoMinutos']
              : duracionMinutos > 5
        };
      });
  }

  /**
   * Calcula los KPIs de inactividad, tiempo total y promedios de suspensión (HU-41.08 / CA-04).
   */
  obtenerResumenInactividad(incidentes: IncidenteOperativo[]): ResumenInactividadDTO {
    const lista = incidentes || [];
    const tiempoTotal = lista.reduce((acc, curr) => acc + (curr.duracionMinutos || 0), 0);
    const pausasMayores = lista.filter(i => i.duracionMinutos > 5).length;

    const atraccionesUnicas = new Set(lista.map(i => String(i.atraccionId)));
    const operariosUnicos = new Set(lista.map(i => String(i.operarioId)));

    const promJuego = atraccionesUnicas.size > 0 ? Math.round((tiempoTotal / atraccionesUnicas.size) * 10) / 10 : 0;
    const promOperario = operariosUnicos.size > 0 ? Math.round((tiempoTotal / operariosUnicos.size) * 10) / 10 : 0;

    const desgloseMap = new Map<string, { minutos: number; cantidad: number }>();
    lista.forEach(item => {
      const actual = desgloseMap.get(item.atraccionNombre) || { minutos: 0, cantidad: 0 };
      desgloseMap.set(item.atraccionNombre, {
        minutos: actual.minutos + item.duracionMinutos,
        cantidad: actual.cantidad + 1
      });
    });

    const desglose = Array.from(desgloseMap.entries()).map(([atraccionNombre, val]) => ({
      atraccionNombre,
      minutosPausados: val.minutos,
      cantidadPausas: val.cantidad
    }));

    return {
      tiempoTotalSuspensionMinutos: tiempoTotal,
      promedioMinutosPausadosPorJuego: promJuego,
      promedioMinutosPausadosPorOperario: promOperario,
      totalIncidentesRegistrados: lista.length,
      pausasMayoresACincoMinutos: pausasMayores,
      desglosePorAtraccion: desglose
    };
  }
}
