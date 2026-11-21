import { describe, it, expect } from 'vitest';
import { getLocalDateIso, toStartOfDayIso, toEndOfDayIso } from './date.util';

describe('date.util', () => {
  it('should format local date as YYYY-MM-DD without UTC shift', () => {
    // Fecha local 2026-11-20 a las 22:30:00 hora local (en UTC-5 sería 2026-11-21 en toISOString)
    const localLateNight = new Date(2026, 10, 20, 22, 30, 0);
    expect(getLocalDateIso(localLateNight)).toBe('2026-11-20');
  });

  it('should normalize YYYY-MM-DD to start and end of day ISO strings', () => {
    expect(toStartOfDayIso('2026-11-20')).toBe('2026-11-20T00:00:00');
    expect(toEndOfDayIso('2026-11-20')).toBe('2026-11-20T23:59:59');
  });

  it('should keep already-ISO strings intact and return null for empty values', () => {
    expect(toStartOfDayIso('2026-11-20T08:15:00')).toBe('2026-11-20T08:15:00');
    expect(toEndOfDayIso('2026-11-20T18:45:00')).toBe('2026-11-20T18:45:00');
    expect(toStartOfDayIso('')).toBeNull();
    expect(toStartOfDayIso('   ')).toBeNull();
    expect(toEndOfDayIso(null)).toBeNull();
    expect(toEndOfDayIso(undefined)).toBeNull();
  });
});
