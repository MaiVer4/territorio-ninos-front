import {
  CatalogoAtraccionOnline,
  TarifaEventoItem,
  TarifaTiempoItem
} from '../models/tienda.model';

export type FiltroCategoriaTienda = 'TODAS' | 'PEQUENOS' | 'GRANDES' | 'TIEMPO' | 'CAIDAS';

export interface FaqItemTienda {
  pregunta: string;
  respuesta: string;
  abierto: boolean;
}

/**
 * Determina si una atracción de la tienda opera por modalidad de tiempo.
 */
export function esAtraccionPorTiempo(atr: CatalogoAtraccionOnline | null | undefined): boolean {
  if (!atr) return true;
  const tipo = atr.tipoAtraccion || atr.tipo;
  return (
    tipo === 'TEMPORIZADA' ||
    ((atr.tarifasTiempo?.length ?? 0) > 0 && (!atr.tarifasEvento || atr.tarifasEvento.length === 0))
  );
}

/**
 * Determina si una atracción de la tienda opera por eventos o caídas.
 */
export function esAtraccionPorCaidas(atr: CatalogoAtraccionOnline | null | undefined): boolean {
  if (!atr) return false;
  const tipo = atr.tipoAtraccion || atr.tipo;
  return (
    tipo === 'EVENTOS_CAIDAS' ||
    ((atr.tarifasEvento?.length ?? 0) > 0 && (!atr.tarifasTiempo || atr.tarifasTiempo.length === 0))
  );
}

/**
 * Obtiene la tarifa seleccionada o, en su defecto, la primera tarifa disponible según modalidad.
 */
export function obtenerTarifaSeleccionadaAtraccion(
  atr: CatalogoAtraccionOnline,
  seleccionActual?: TarifaTiempoItem | TarifaEventoItem | null
): TarifaTiempoItem | TarifaEventoItem | null {
  if (seleccionActual) return seleccionActual;
  if (esAtraccionPorTiempo(atr) && atr.tarifasTiempo?.length) {
    return atr.tarifasTiempo[0];
  }
  if (!esAtraccionPorTiempo(atr) && atr.tarifasEvento?.length) {
    return atr.tarifasEvento[0];
  }
  return null;
}

/**
 * Devuelve las clases Tailwind de color para las tarjetas de atracciones en la vitrina.
 */
export function cardColorClass(idx: number): string {
  const colors = [
    'bg-[#ff6b47] text-white',
    'bg-[#28b5a5] text-white',
    'bg-[#f5c94f] text-slate-950',
    'bg-[#5266c6] text-white',
    'bg-[#e05638] text-white'
  ];
  return colors[idx % colors.length];
}

/**
 * Calcula la tarifa mínima de entrada ("Desde") para una atracción en la tienda pública.
 */
export function calcularPrecioDesde(atr: CatalogoAtraccionOnline | null | undefined): number {
  if (!atr) return 15000;
  if (esAtraccionPorTiempo(atr)) {
    if (atr.tarifasTiempo?.length) {
      return Math.min(...atr.tarifasTiempo.map((t) => t.precio));
    }
    return (atr.tarifaMinuto || 1000) * (atr.duracionRecomendadaMinutos || 15);
  }

  if (atr.tarifasEvento?.length) {
    return Math.min(...atr.tarifasEvento.map((t) => t.precio));
  }
  return 5000;
}
