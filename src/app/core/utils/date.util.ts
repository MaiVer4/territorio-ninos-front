/**
 * Utilidades para manejo consistente de fechas locales y formateo ISO sin desfase por UTC.
 */

export function getLocalDateIso(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function toStartOfDayIso(fecha?: string | null): string | null {
  if (!fecha) return null;
  const v = fecha.trim();
  if (!v) return null;
  if (v.includes('T')) return v;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return `${v}T00:00:00`;
  return v;
}

export function toEndOfDayIso(fecha?: string | null): string | null {
  if (!fecha) return null;
  const v = fecha.trim();
  if (!v) return null;
  if (v.includes('T')) return v;
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return `${v}T23:59:59`;
  return v;
}
