import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { EstadoVisualTicket, Ticket, TiempoRestanteInfo } from '../models/ticket.model';
import { ColaEmisionService } from './cola-emision.service';

@Injectable({
  providedIn: 'root'
})
export class TicketConsultaService {
  private readonly http = inject(HttpClient);
  private readonly colaEmisionService = inject(ColaEmisionService);

  private readonly apiUrl = `${environment.apiUrl}/tickets`;

  /**
   * Determina el estado visual normalizado (Pills: PAGADO, EN_USO, CONSUMIDO) para un ticket (HU-23.05 / SCRUM-387).
   */
  obtenerEstadoVisual(ticket: Ticket): EstadoVisualTicket {
    if (!ticket) return 'PAGADO';

    const estado = (ticket.estado || ticket.estadoTicket || ticket.estadoActual || '')
      .toString()
      .trim()
      .toUpperCase();
    if (estado === 'CONSUMIDO' || estado === 'FINALIZADO' || estado === 'ANULADO' || estado === 'VENCIDO') {
      return 'CONSUMIDO';
    }

    if (estado === 'EN_USO' || estado === 'PAUSADO') {
      return 'EN_USO';
    }

    // Por defecto 'PAGADO' para boletas activas/emitidas listas para disfrute
    return 'PAGADO';
  }

  /**
   * Calcula el tiempo o caídas restantes con metadatos para la barra de progreso (HU-23.05 / SCRUM-387).
   */
  calcularTiempoRestanteInfo(ticket: Ticket): TiempoRestanteInfo {
    if (!ticket) {
      return {
        etiqueta: 'Sin información',
        minutosRestantes: 0,
        porcentaje: 0,
        agotado: true
      };
    }

    const estadoVisual = this.obtenerEstadoVisual(ticket);

    // Modalidad por eventos / caídas
    if (ticket.tipoAtraccion === 'EVENTOS_CAIDAS') {
      const caidasTotal = ticket.caidasPermitidas || 3;
      let caidasRestantes = ticket.caidasRestantes !== undefined
        ? ticket.caidasRestantes
        : (estadoVisual === 'CONSUMIDO' ? 0 : caidasTotal);

      if (estadoVisual === 'CONSUMIDO') {
        caidasRestantes = 0;
      }

      const agotado = caidasRestantes <= 0 || estadoVisual === 'CONSUMIDO';
      const porcentaje = Math.max(0, Math.min(100, Math.round((caidasRestantes / caidasTotal) * 100)));

      return {
        etiqueta: agotado ? 'Caídas agotadas (0 restantes)' : `${caidasRestantes} de ${caidasTotal} caídas restantes`,
        minutosRestantes: 0,
        caidasRestantes,
        porcentaje,
        agotado
      };
    }

    // Modalidad temporizada (por minutos)
    const duracionBase = ticket.duracionMinutos || 15;

    if (estadoVisual === 'CONSUMIDO') {
      return {
        etiqueta: 'Tiempo agotado (0 min)',
        minutosRestantes: 0,
        segundosRestantes: 0,
        porcentaje: 0,
        agotado: true
      };
    }

    if (estadoVisual === 'EN_USO') {
      let restantes = ticket.tiempoRestanteMinutos !== undefined
        ? ticket.tiempoRestanteMinutos
        : Math.round(duracionBase * 0.6); // Fallback razonable si está en uso

      if (restantes < 0) restantes = 0;
      const agotado = restantes <= 0;
      const porcentaje = Math.max(0, Math.min(100, Math.round((restantes / duracionBase) * 100)));

      return {
        etiqueta: agotado ? 'Tiempo por vencer (0 min)' : `${restantes} min restantes de ${duracionBase} min`,
        minutosRestantes: restantes,
        segundosRestantes: ticket.tiempoRestanteSegundos ?? restantes * 60,
        porcentaje,
        agotado
      };
    }

    // Estado 'PAGADO' (Listo para activar)
    return {
      etiqueta: `${duracionBase} min disponibles`,
      minutosRestantes: duracionBase,
      segundosRestantes: duracionBase * 60,
      porcentaje: 100,
      agotado: false
    };
  }

  /**
   * Busca tickets por número de documento/cédula, UUID o código de boleta con filtrado opcional por estado (HU-23.04).
   */
  buscarTickets(
    termino: string,
    filtroEstado: 'TODOS' | EstadoVisualTicket = 'TODOS'
  ): Observable<Ticket[]> {
    const termLimpio = (termino || '').trim().toLowerCase();

    const fuente$ = !termLimpio
      ? of(this.filtrarLocales(''))
      : this.http.get<Ticket[]>(`${this.apiUrl}/buscar`, {
          params: new HttpParams().set('criterio', termLimpio)
        }).pipe(
          map(remotos => {
            const normalizados = (remotos || []).map(r => {
              const u = r.uuid || r.uuidCodigo || (typeof r.id === 'string' ? r.id : undefined);
              const estado = (r.estado || r.estadoTicket || r.estadoActual || 'PAGADO') as Ticket['estado'];
              const duracionMinutos = r.duracionMinutos ?? r.minutosContratados ?? undefined;
              const tipoAtraccion =
                r.tipoAtraccion ??
                (r.tipoTarifa === 'EVENTO' ? 'EVENTOS_CAIDAS' : r.tipoTarifa ? 'TEMPORIZADA' : undefined);
              const modalidadEtiqueta =
                r.modalidadEtiqueta ||
                (r.tipoTarifa === 'EVENTO'
                  ? 'Por caídas / evento'
                  : duracionMinutos
                    ? `${duracionMinutos} min`
                    : 'Estándar');

              return {
                ...r,
                uuid: u,
                uuidCodigo: u,
                codigoQr: r.codigoQr || u,
                codigoBoleta: r.codigoBoleta || (u ? `BOL-${u.substring(0, 6).toUpperCase()}` : ''),
                estado,
                estadoTicket: r.estadoTicket ?? estado,
                estadoActual: r.estadoActual ?? estado,
                duracionMinutos,
                tipoAtraccion,
                modalidadEtiqueta,
                horaCompra: r.horaCompra || r.fechaEmision,
                idVenta: r.idVenta ?? r.ventaId,
                horaIngresoEstimada: r.horaIngresoEstimada ?? null,
                ingresoTexto: r.ingresoTexto?.trim() || 'AHORA',
                tiempoRestanteMinutos: r.tiempoRestanteMinutos ?? undefined,
                tiempoRestanteSegundos: r.tiempoRestanteSegundos ?? undefined,
                caidasPermitidas: r.caidasPermitidas ?? undefined,
                caidasRestantes: r.caidasRestantes ?? undefined
              };
            });
            return this.combinarConLocales(normalizados, termLimpio);
          })
        );

    return fuente$.pipe(
      map(tickets => {
        if (filtroEstado === 'TODOS') return tickets;
        return tickets.filter(t => this.obtenerEstadoVisual(t) === filtroEstado);
      })
    );
  }

  /**
   * Consulta un ticket específico por su UUID.
   */
  obtenerTicketPorUuid(uuid: string): Observable<Ticket | null> {
    const uuidLimpio = (uuid || '').trim();
    if (!uuidLimpio) return of(null);

    return this.buscarTickets(uuidLimpio).pipe(
      map(lista => {
        const exacto = lista.find(t => (t.uuid || t.uuidCodigo)?.toLowerCase() === uuidLimpio.toLowerCase() || t.codigoBoleta === uuidLimpio);
        return exacto || (lista.length > 0 ? lista[0] : null);
      })
    );
  }

  private normalizarClaveTicket(t: Ticket): string {
    return (t.uuid || t.uuidCodigo || t.idTicket || t.id || t.codigoBoleta || '')
      .toString()
      .trim()
      .toLowerCase();
  }

  /**
   * Combina resultados remotos con boletas emitidas en el turno actual en memoria.
   * Los resultados remotos tienen prioridad sobre el caché local del turno para reflejar
   * el estado real (ej. CONSUMIDO / EN_USO tras escaneo en atracciones).
   */
  private combinarConLocales(remotos: Ticket[], termLimpio: string): Ticket[] {
    const locales = this.filtrarLocales(termLimpio);
    const mapa = new Map<string, Ticket>();

    // Primero los locales de la sesión
    for (const t of locales) {
      const key = this.normalizarClaveTicket(t);
      if (key) mapa.set(key, t);
    }

    // Luego los remotos (el servidor es la fuente de verdad para estado, cupo y tiempos)
    for (const t of remotos) {
      const key = this.normalizarClaveTicket(t);
      if (!key) continue;
      const localPrevio = mapa.get(key);
      if (localPrevio) {
        const remoteGenericModalidad = !t.modalidadEtiqueta || t.modalidadEtiqueta === 'Estándar';
        const remoteGenericBoleta = !t.codigoBoleta || t.codigoBoleta.startsWith('BOL-');
        mapa.set(key, {
          ...localPrevio,
          ...t,
          codigoBoleta:
            remoteGenericBoleta && localPrevio.codigoBoleta
              ? localPrevio.codigoBoleta
              : t.codigoBoleta,
          modalidadEtiqueta:
            remoteGenericModalidad && localPrevio.modalidadEtiqueta
              ? localPrevio.modalidadEtiqueta
              : t.modalidadEtiqueta,
          precioUnitario: t.precioUnitario || localPrevio.precioUnitario,
          estado: t.estado,
          estadoTicket: t.estadoTicket ?? t.estado,
          estadoActual: t.estadoActual ?? t.estado,
          horaIngresoEstimada: t.horaIngresoEstimada ?? localPrevio.horaIngresoEstimada ?? null,
          ingresoTexto: t.ingresoTexto || localPrevio.ingresoTexto || 'AHORA',
          duracionMinutos: t.duracionMinutos ?? localPrevio.duracionMinutos,
          tiempoRestanteMinutos: t.tiempoRestanteMinutos ?? localPrevio.tiempoRestanteMinutos,
          tiempoRestanteSegundos: t.tiempoRestanteSegundos ?? localPrevio.tiempoRestanteSegundos,
          caidasPermitidas: t.caidasPermitidas ?? localPrevio.caidasPermitidas,
          caidasRestantes: t.caidasRestantes ?? localPrevio.caidasRestantes
        });
      } else {
        mapa.set(key, t);
      }
    }

    return Array.from(mapa.values());
  }

  /**
   * Filtra las boletas del turno activo que coincidan con la búsqueda.
   */
  private filtrarLocales(termLimpio: string): Ticket[] {
    const historial = this.colaEmisionService.historialTicketsTurno();
    const recientes = this.colaEmisionService.boletasGeneradas();
    const todasLocales = [...historial];

    for (const b of recientes) {
      if (!todasLocales.some(t => t.uuid === b.uuid || t.codigoBoleta === b.codigoBoleta)) {
        todasLocales.push(b);
      }
    }

    if (!termLimpio) {
      return todasLocales;
    }

    return todasLocales.filter(ticket => {
      const doc = (ticket.clienteDocumento || '').toLowerCase();
      const uuid = (ticket.uuid || '').toLowerCase();
      const codigo = (ticket.codigoBoleta || '').toLowerCase();
      const cliente = (ticket.clienteNombre || '').toLowerCase();
      const menor = (ticket.menorNombre || '').toLowerCase();
      const atraccion = (ticket.atraccionNombre || '').toLowerCase();

      return (
        doc.includes(termLimpio) ||
        uuid.includes(termLimpio) ||
        codigo.includes(termLimpio) ||
        cliente.includes(termLimpio) ||
        menor.includes(termLimpio) ||
        atraccion.includes(termLimpio)
      );
    });
  }
}
