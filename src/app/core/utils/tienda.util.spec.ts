import { calcularPrecioDesde } from './tienda.util';
import { CatalogoAtraccionOnline } from '../models/tienda.model';

describe('tienda.util', () => {
  it('calcularPrecioDesde debe obtener el menor precio de tarifasTiempo o calcular base por minuto', () => {
    const atrTiempo: CatalogoAtraccionOnline = {
      id: 1,
      nombre: 'Inflable',
      descripcion: '',
      tipoAtraccion: 'TEMPORIZADA',
      cuposLibres: 5,
      capacidadMaxima: 10,
      edadMinima: 2,
      edadMaxima: 10,
      tarifaMinuto: 1000,
      duracionRecomendadaMinutos: 15,
      tarifasTiempo: [
        { id: 1, duracionMinutos: 30, precio: 11000 },
        { id: 2, duracionMinutos: 15, precio: 6000 }
      ],
      tarifasEvento: []
    };
    expect(calcularPrecioDesde(atrTiempo)).toBe(6000);
    expect(calcularPrecioDesde({ ...atrTiempo, tarifasTiempo: [] })).toBe(15000);
  });

  it('calcularPrecioDesde debe obtener el menor precio de tarifasEvento o usar respaldo', () => {
    const atrEvento: CatalogoAtraccionOnline = {
      id: 2,
      nombre: 'Toro',
      descripcion: '',
      tipoAtraccion: 'EVENTOS_CAIDAS',
      cuposLibres: 3,
      capacidadMaxima: 5,
      edadMinima: 5,
      edadMaxima: 12,
      tarifasTiempo: [],
      tarifasEvento: [
        { id: 1, intentos: 5, precio: 14000 },
        { id: 2, intentos: 3, precio: 9000 }
      ]
    };
    expect(calcularPrecioDesde(atrEvento)).toBe(9000);
    expect(calcularPrecioDesde({ ...atrEvento, tarifasEvento: [] })).toBe(5000);
    expect(calcularPrecioDesde(null)).toBe(15000);
  });
});
