import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AuditoriaTicket,
  IncidenteOperativo,
  ResumenInactividadDTO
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

    return this.http.get<AuditoriaTicket>(`${this.apiUrl}/tickets/${encodeURIComponent(termino.trim())}`);
  }

  /**
   * Consulta el registro de incidentes y pausas operativas (HU-41.05..07).
   */
  obtenerIncidentesYPausas(): Observable<IncidenteOperativo[]> {
    return this.http.get<IncidenteOperativo[]>(`${this.apiUrl}/incidentes`);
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
