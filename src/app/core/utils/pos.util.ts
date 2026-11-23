import { Menor } from '../models/cliente.model';

export interface IngresoTicketLike {
  ingresoTexto?: string | null;
  horaIngresoEstimada?: Date | string | null;
}

/**
 * Retorna una clave estable para identificar un menor (idMenor cuando existe o nombre completo).
 */
export function getClaveMenor(menor: Menor | null | undefined): string {
  if (!menor) return '';
  return menor.idMenor !== undefined ? String(menor.idMenor) : menor.nombreCompleto;
}

/**
 * Formatea un valor numérico en pesos colombianos ($ COP).
 */
export function formatearCOP(valor: number | null | undefined): string {
  return '$' + (valor || 0).toLocaleString('es-CO');
}

/**
 * Indica si un ticket o boleta tiene ingreso diferido por aforo completo.
 */
export function esIngresoDiferido(ticket: IngresoTicketLike | null | undefined): boolean {
  if (!ticket) return false;
  const txt = (ticket.ingresoTexto || '').trim();
  return Boolean(ticket.horaIngresoEstimada) || (txt.length > 0 && txt.toUpperCase() !== 'AHORA');
}

/**
 * Obtiene el texto visible del horario de ingreso de un ticket o boleta.
 */
export function obtenerIngresoTexto(ticket: IngresoTicketLike | null | undefined): string {
  const txt = ticket?.ingresoTexto?.trim();
  if (txt) return txt;
  if (ticket?.horaIngresoEstimada) return String(ticket.horaIngresoEstimada);
  return 'AHORA';
}
