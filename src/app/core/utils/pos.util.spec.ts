import {
  esIngresoDiferido,
  formatearCOP,
  getClaveMenor,
  obtenerIngresoTexto
} from './pos.util';

describe('pos.util', () => {
  it('getClaveMenor debe priorizar idMenor y usar nombreCompleto como respaldo', () => {
    expect(getClaveMenor(null)).toBe('');
    expect(getClaveMenor(undefined)).toBe('');
    expect(getClaveMenor({ idMenor: 7, nombreCompleto: 'Mateo', edad: 6 })).toBe('7');
    expect(getClaveMenor({ nombreCompleto: 'Sofía', edad: 5 })).toBe('Sofía');
  });

  it('formatearCOP debe formatear montos en pesos colombianos', () => {
    expect(formatearCOP(0)).toBe('$0');
    expect(formatearCOP(null)).toBe('$0');
    expect(formatearCOP(15000)).toContain('15');
    expect(formatearCOP(15000).startsWith('$')).toBe(true);
  });

  it('esIngresoDiferido y obtenerIngresoTexto deben distinguir ingreso inmediato y diferido', () => {
    expect(esIngresoDiferido(null)).toBe(false);
    expect(esIngresoDiferido({ ingresoTexto: 'AHORA', horaIngresoEstimada: null })).toBe(false);
    expect(esIngresoDiferido({ ingresoTexto: '15:30 (aprox.)' })).toBe(true);
    expect(esIngresoDiferido({ horaIngresoEstimada: '2026-06-01T15:30:00' })).toBe(true);

    expect(obtenerIngresoTexto(null)).toBe('AHORA');
    expect(obtenerIngresoTexto({ ingresoTexto: '  16:00 (aprox.)  ' })).toBe('16:00 (aprox.)');
    expect(obtenerIngresoTexto({ horaIngresoEstimada: '2026-06-01T16:10:00' })).toBe('2026-06-01T16:10:00');
  });
});
