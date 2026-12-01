import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ColaEmisionService } from './cola-emision.service';
import { ResumenLiquidacionPOS, SeleccionCatalogoPOS } from '../models/atraccion.model';
import { VentaResponseDTO } from '../models/ticket.model';

describe('ColaEmisionService', () => {
  let service: ColaEmisionService;
  let httpMock: HttpTestingController;

  const mockItem1: SeleccionCatalogoPOS = {
    atraccion: {
      id: 1,
      nombre: 'Inflable Gigante',
      tipo: 'TEMPORIZADA',
      tarifaMinuto: 600,
      capacidadMaxima: 10,
      ninosActivos: 2,
      duracionMinutosBase: 15
    },
    modalidad: {
      tipo: 'TEMPORIZADA',
      etiqueta: '15 min',
      valor: 15,
      precio: 9000
    },
    cantidad: 2,
    menorAsignado: { idMenor: 1, nombreCompleto: 'Lucas Gómez', edad: 5 }
  };

  const mockItem2: SeleccionCatalogoPOS = {
    atraccion: {
      id: 2,
      nombre: 'Toro Mecánico',
      tipo: 'EVENTOS_CAIDAS',
      tarifaMinuto: 10000,
      capacidadMaxima: 5,
      ninosActivos: 1,
      duracionMinutosBase: 0,
      caidasLimite: 3
    },
    modalidad: {
      tipo: 'EVENTOS_CAIDAS',
      etiqueta: '3 caídas',
      valor: 3,
      precio: 10000
    },
    cantidad: 1,
    menorAsignado: null
  };

  const mockResumen: ResumenLiquidacionPOS = {
    items: [mockItem1, mockItem2],
    totalBoletas: 3,
    subtotal: 23529,
    porcentajeIva: 19,
    impuestos: 4471,
    granTotal: 28000,
    metodoPago: 'EFECTIVO',
    montoRecibido: 30000,
    cambio: 2000,
    fecha: new Date('2026-11-01T10:00:00Z')
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(ColaEmisionService);
    httpMock = TestBed.inject(HttpTestingController);
    service.limpiarTodo();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should be created and start with empty queue and empty ticket state', () => {
    expect(service).toBeTruthy();
    expect(service.ordenes().length).toBe(0);
    expect(service.cantidadOrdenesPendientes()).toBe(0);
    expect(service.totalBoletasPendientes()).toBe(0);
    expect(service.ordenReciente()).toBeNull();
    expect(service.boletasGeneradas().length).toBe(0);
    expect(service.historialTicketsTurno().length).toBe(0);
    expect(service.totalBoletasGeneradas()).toBe(0);
    expect(service.cantidadBoletasTurno()).toBe(0);
  });

  it('should enqueue sale and expand items into individual physical tickets', () => {
    const orden = service.encolarVenta(mockResumen, 'Carlos Gómez');

    expect(orden).toBeTruthy();
    expect(orden.clienteNombre).toBe('Carlos Gómez');
    expect(orden.metodoPago).toBe('EFECTIVO');
    expect(orden.granTotal).toBe(28000);
    expect(orden.estado).toBe('PENDIENTE');

    // 2 tickets from mockItem1 + 1 ticket from mockItem2 = 3 physical tickets
    expect(orden.boletas.length).toBe(3);
    expect(orden.totalBoletas).toBe(3);

    // Verify first two tickets are for Inflable Gigante, assigned to Lucas Gómez
    expect(orden.boletas[0].atraccionNombre).toBe('Inflable Gigante');
    expect(orden.boletas[0].menorNombre).toBe('Lucas Gómez');
    expect(orden.boletas[0].codigoBoleta).toContain('TDN-1-');
    expect(orden.boletas[0].uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(orden.boletas[0].codigoQr).toBe(orden.boletas[0].uuid);
    expect(orden.boletas[0].estado).toBe('PENDIENTE');

    expect(orden.boletas[1].atraccionNombre).toBe('Inflable Gigante');
    expect(orden.boletas[1].menorNombre).toBe('Lucas Gómez');

    // Third ticket has no minor assigned -> fallback
    expect(orden.boletas[2].atraccionNombre).toBe('Toro Mecánico');
    expect(orden.boletas[2].menorNombre).toBe('Sin menor asignado');

    // Verify reactive signals
    expect(service.cantidadOrdenesPendientes()).toBe(1);
    expect(service.totalBoletasPendientes()).toBe(3);
    expect(service.ordenReciente()?.idOrden).toBe(orden.idOrden);

    // HU-19.09: Boletas generadas en estado reactivo
    expect(service.boletasGeneradas().length).toBe(3);
    expect(service.totalBoletasGeneradas()).toBe(3);
    expect(service.boletasGeneradasPendientes().length).toBe(3);
  });

  it('should mark an order and all its physical tickets as EMITIDA', () => {
    const orden = service.encolarVenta(mockResumen, 'Laura Restrepo');
    expect(service.cantidadOrdenesPendientes()).toBe(1);

    service.marcarOrdenEmitida(orden.idOrden);

    expect(service.cantidadOrdenesPendientes()).toBe(0);
    expect(service.totalBoletasPendientes()).toBe(0);

    const ordenActualizada = service.ordenes().find(o => o.idOrden === orden.idOrden);
    expect(ordenActualizada?.estado).toBe('EMITIDA');
    expect(ordenActualizada?.boletas.every(b => b.estado === 'EMITIDA')).toBe(true);
    expect(service.ordenReciente()?.estado).toBe('EMITIDA');

    // HU-19.09: Verificar actualización en boletasGeneradas e historial
    expect(service.boletasGeneradas().every(b => b.estado === 'EMITIDA')).toBe(true);
    expect(service.boletasGeneradasPendientes().length).toBe(0);
  });

  it('should clean emitted orders from queue while keeping pending ones', () => {
    const orden1 = service.encolarVenta(mockResumen, 'Cliente 1');
    const orden2 = service.encolarVenta(mockResumen, 'Cliente 2');

    expect(service.ordenes().length).toBe(2);

    service.marcarOrdenEmitida(orden1.idOrden);
    expect(service.cantidadOrdenesPendientes()).toBe(1);

    service.limpiarEmitidas();

    expect(service.ordenes().length).toBe(1);
    expect(service.ordenes()[0].idOrden).toBe(orden2.idOrden);
  });

  it('should use default customer name when not provided', () => {
    const orden = service.encolarVenta(mockResumen);
    expect(orden.clienteNombre).toBe('Cliente de Mostrador');
  });

  describe('HU-19.09: Mapeo de boletas en el estado de la aplicación', () => {
    it('should map tickets directly from VentaResponseDTO backend response', () => {
      const responseDTO: VentaResponseDTO = {
        idVenta: 105,
        idOrden: 'ORD-SRV-999',
        numeroFactura: 'FAC-2026-0012',
        clienteNombre: 'Andrea Rincón',
        clienteDocumento: '1094901234',
        clienteId: 42,
        metodoPago: 'TARJETA_CREDITO',
        totalVenta: 25000,
        boletas: [
          {
            id: 881,
            codigoBoleta: 'TDN-SRV-001',
            codigoQr: 'TDN-QR:TDN-SRV-001',
            atraccionId: 3,
            atraccionNombre: 'Laberinto Láser',
            tipoAtraccion: 'TEMPORIZADA',
            modalidadEtiqueta: '20 min',
            duracionMinutos: 20,
            menorId: 10,
            menorNombre: 'Martina Rincón',
            menorEdad: 7,
            precioUnitario: 15000,
            estado: 'GENERADO'
          },
          {
            id: 882,
            codigoBoleta: 'TDN-SRV-002',
            atraccionId: 4,
            atraccionNombre: 'Muro de Escalar',
            tipoAtraccion: 'EVENTOS_CAIDAS',
            modalidadEtiqueta: '3 intentos',
            caidasPermitidas: 3,
            menorId: 10,
            menorNombre: 'Martina Rincón',
            menorEdad: 7,
            precioUnitario: 10000,
            estado: 'GENERADO'
          }
        ]
      };

      const boletas = service.mapearBoletasDesdeRespuestaVenta(responseDTO);

      expect(boletas.length).toBe(2);
      expect(service.boletasGeneradas().length).toBe(2);
      expect(service.cantidadBoletasTurno()).toBe(2);

      // Primer ticket
      const ticket1 = boletas[0];
      expect(ticket1.codigoBoleta).toBe('TDN-SRV-001');
      expect(ticket1.codigoQr).toBe('TDN-QR:TDN-SRV-001');
      expect(ticket1.atraccionNombre).toBe('Laberinto Láser');
      expect(ticket1.tipoAtraccion).toBe('TEMPORIZADA');
      expect(ticket1.duracionMinutos).toBe(20);
      expect(ticket1.menorNombre).toBe('Martina Rincón');
      expect(ticket1.clienteNombre).toBe('Andrea Rincón');
      expect(ticket1.clienteDocumento).toBe('1094901234');
      expect(ticket1.metodoPago).toBe('TARJETA_CREDITO');
      expect(ticket1.estado).toBe('GENERADO');

      // Segundo ticket con QR autogenerado y modalidad caídas
      const ticket2 = boletas[1];
      expect(ticket2.codigoBoleta).toBe('TDN-SRV-002');
      expect(ticket2.uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(ticket2.codigoQr).toBe(ticket2.uuid);
      expect(ticket2.atraccionNombre).toBe('Muro de Escalar');
      expect(ticket2.caidasPermitidas).toBe(3);
    });

    it('should support tickets field alternative in VentaResponseDTO', () => {
      const responseDTO: VentaResponseDTO = {
        idVenta: 201,
        clienteNombre: 'Pedro Pérez',
        tickets: [
          {
            codigoBoleta: 'TK-ALT-10',
            atraccionId: 1,
            atraccionNombre: 'Camas Elásticas',
            modalidadEtiqueta: '15 min',
            precioUnitario: 8000,
            estado: 'GENERADO'
          }
        ]
      };

      const boletas = service.mapearBoletasDesdeRespuestaVenta(responseDTO);
      expect(boletas.length).toBe(1);
      expect(boletas[0].codigoBoleta).toBe('TK-ALT-10');
      expect(service.boletasGeneradas()[0].atraccionNombre).toBe('Camas Elásticas');
    });

    it('should support encolarVenta with ContextoVentaTicket containing document and id', () => {
      const orden = service.encolarVenta(mockResumen, {
        clienteNombre: 'Valentina Duque',
        clienteDocumento: '1094888777',
        clienteId: 99
      });

      expect(orden.clienteNombre).toBe('Valentina Duque');
      expect(service.boletasGeneradas().length).toBe(3);

      const boleta1 = service.boletasGeneradas()[0];
      expect(boleta1.clienteNombre).toBe('Valentina Duque');
      expect(boleta1.clienteDocumento).toBe('1094888777');
      expect(boleta1.clienteId).toBe(99);
      expect(boleta1.metodoPago).toBe('EFECTIVO');
      expect(boleta1.idOrden).toBe(orden.idOrden);
    });

    it('should accumulate tickets into historialTicketsTurno across multiple sales', () => {
      service.encolarVenta(mockResumen, 'Cliente Venta 1');
      expect(service.boletasGeneradas().length).toBe(3);
      expect(service.cantidadBoletasTurno()).toBe(3);

      // Segunda venta con 1 ítem de 1 boleta
      const resumen2: ResumenLiquidacionPOS = {
        items: [mockItem2],
        subtotal: 8403,
        porcentajeIva: 19,
        impuestos: 1597,
        granTotal: 10000,
        metodoPago: 'TRANSFERENCIA',
        montoRecibido: 10000,
        cambio: 0
      };

      service.encolarVenta(resumen2, 'Cliente Venta 2');

      // boletasGeneradas solo contiene las de la última venta
      expect(service.boletasGeneradas().length).toBe(1);
      expect(service.totalBoletasGeneradas()).toBe(1);

      // historialTicketsTurno contiene el acumulado de ambas ventas (3 + 1 = 4)
      expect(service.cantidadBoletasTurno()).toBe(4);
      expect(service.historialTicketsTurno().length).toBe(4);
    });

    it('should reset boletasGeneradas using limpiarBoletasGeneradas', () => {
      service.encolarVenta(mockResumen, 'Cliente X');
      expect(service.boletasGeneradas().length).toBe(3);

      service.limpiarBoletasGeneradas();
      expect(service.boletasGeneradas().length).toBe(0);
      expect(service.totalBoletasGeneradas()).toBe(0);
      // El historial debe conservarse
      expect(service.cantidadBoletasTurno()).toBe(3);
    });

    it('should reset all state including tickets on limpiarTodo', () => {
      service.encolarVenta(mockResumen, 'Cliente X');
      expect(service.boletasGeneradas().length).toBe(3);
      expect(service.historialTicketsTurno().length).toBe(3);

      service.limpiarTodo();

      expect(service.ordenes().length).toBe(0);
      expect(service.ordenReciente()).toBeNull();
      expect(service.boletasGeneradas().length).toBe(0);
      expect(service.historialTicketsTurno().length).toBe(0);
    });

    it('[SCRUM-372] HU-20.06: should generate unique UUID v4 and link it as QR payload for optical camera compatibility', () => {
      const uuid1 = service.generarUuidTicket();
      const uuid2 = service.generarUuidTicket();

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      expect(uuid1).toMatch(uuidRegex);
      expect(uuid2).toMatch(uuidRegex);
      expect(uuid1).not.toBe(uuid2);

      const orden = service.encolarVenta(mockResumen, 'Cliente Óptico');
      for (const boleta of orden.boletas) {
        expect(boleta.uuid).toMatch(uuidRegex);
        expect(boleta.codigoQr).toBe(boleta.uuid);
      }
    });

    it('[SCRUM-383] HU-22.07: should compute ultimaBoletaEmitida correctly from tickets history', () => {
      expect(service.ultimaBoletaEmitida()).toBeNull();

      const orden = service.encolarVenta(mockResumen, 'Cliente Test');
      expect(service.ultimaBoletaEmitida()).toBeTruthy();
      expect(service.ultimaBoletaEmitida()?.codigoBoleta).toBe(service.historialTicketsTurno()[0].codigoBoleta);
    });

    it('should update reprinted ticket reactively across boletasGeneradas, historial and ordenes', () => {
      const orden = service.encolarVenta(mockResumen, 'Cliente Reimpresion');
      const ticketObjetivo = orden.boletas[0];
      const uuid = ticketObjetivo.uuid!;

      const actualizado = service.actualizarBoletaReimpresa(uuid, {
        motivoUltimaReimpresion: 'Atasco de papel'
      });

      expect(actualizado).toBeTruthy();
      expect(actualizado?.esReimpresion).toBe(true);
      expect(actualizado?.marcaImpresion).toBe('** REIMPRESIÓN **');
      expect(actualizado?.motivoUltimaReimpresion).toBe('Atasco de papel');
      expect(actualizado?.totalReimpresiones).toBe(1);

      // Verify reactive signals
      const enGeneradas = service.boletasGeneradas().find(b => b.uuid === uuid);
      expect(enGeneradas?.esReimpresion).toBe(true);

      const enHistorial = service.historialTicketsTurno().find(b => b.uuid === uuid);
      expect(enHistorial?.esReimpresion).toBe(true);
      expect(enHistorial?.marcaImpresion).toBe('** REIMPRESIÓN **');
    });

    it('should send VentaProcesarRequestDTO with montoRecibido and items on sincronizarVentaBackend and reconcile server UUIDs', () => {
      const orden = service.encolarVenta(mockResumen, {
        clienteNombre: 'Carlos Gómez',
        clienteId: 12,
        clienteDocumento: '1094000111'
      });

      service.sincronizarVentaBackend(orden, 12, '1094000111', 30000).subscribe();

      const req = httpMock.expectOne(r => r.url.includes('/ventas'));
      expect(req.request.method).toBe('POST');
      expect(req.request.body.clienteId).toBe(12);
      expect(req.request.body.montoRecibido).toBe(30000);
      expect(req.request.body.items.length).toBe(3);
      expect(req.request.body.items[0].atraccionId).toBe(1);
      expect(req.request.body.items[0].tipoTarifa).toBe('TIEMPO');
      expect(req.request.body.items[2].tipoTarifa).toBe('EVENTO');

      req.flush({
        idVenta: 500,
        idOrden: orden.idOrden,
        subtotal: 21849,
        impuestos: 4151,
        montoTotal: 26000,
        montoRecibido: 30000,
        cambio: 4000,
        fechaVenta: '2026-06-01T14:20:00',
        boletas: [
          {
            uuid: '11111111-1111-4111-8111-111111111111',
            codigoBoleta: 'SRV-001',
            horaIngresoEstimada: '2026-06-01T14:35:00',
            ingresoTexto: '14:35 (aprox.)'
          },
          {
            uuid: '22222222-2222-4222-8222-222222222222',
            codigoBoleta: 'SRV-002',
            horaIngresoEstimada: '2026-06-01T14:40:00',
            ingresoTexto: '14:40 (aprox.)'
          },
          {
            uuid: '33333333-3333-4333-8333-333333333333',
            codigoBoleta: 'SRV-003',
            horaIngresoEstimada: null,
            ingresoTexto: 'AHORA'
          }
        ]
      });

      expect(service.boletasGeneradas()[0].uuid).toBe('11111111-1111-4111-8111-111111111111');
      expect(service.boletasGeneradas()[0].codigoBoleta).toBe('SRV-001');
      expect(service.boletasGeneradas()[0].horaIngresoEstimada).toBe('2026-06-01T14:35:00');
      expect(service.boletasGeneradas()[0].ingresoTexto).toBe('14:35 (aprox.)');
      expect(service.boletasGeneradas()[2].horaIngresoEstimada).toBeNull();
      expect(service.boletasGeneradas()[2].ingresoTexto).toBe('AHORA');

      const reciente = service.ordenReciente();
      expect(reciente?.ventaId).toBe(500);
      expect(reciente?.subtotal).toBe(21849);
      expect(reciente?.impuestos).toBe(4151);
      expect(reciente?.granTotal).toBe(26000);
      expect(reciente?.cambio).toBe(4000);
      expect(reciente?.boletas[0].ingresoTexto).toBe('14:35 (aprox.)');
    });

    it('should reconcile orden1 tickets accurately in historialTicketsTurno even when orden2 is queued before orden1 sync finishes', () => {
      const orden1 = service.encolarVenta(mockResumen, {
        clienteNombre: 'Cliente Concurrente 1',
        clienteId: 10
      });

      service.sincronizarVentaBackend(orden1, 10).subscribe();

      // Segunda venta encolada antes de que responda el POST /ventas de orden1 (desplaza índices en historialTicketsTurno)
      const resumen2: ResumenLiquidacionPOS = {
        items: [mockItem2],
        subtotal: 8403,
        porcentajeIva: 19,
        impuestos: 1597,
        granTotal: 10000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 0
      };
      const orden2 = service.encolarVenta(resumen2, 'Cliente Concurrente 2');
      const uuidOrden2Original = orden2.boletas[0].uuid;

      const req = httpMock.expectOne(r => r.url.includes('/ventas'));
      req.flush({
        idVenta: 901,
        idOrden: orden1.idOrden,
        boletas: [
          {
            idTicket: 7001,
            uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
            codigoBoleta: 'SRV-C1',
            horaIngresoEstimada: '2026-06-01T16:00:00',
            ingresoTexto: '16:00 (aprox.)'
          },
          {
            idTicket: 7002,
            uuid: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
            codigoBoleta: 'SRV-C2',
            horaIngresoEstimada: null,
            ingresoTexto: 'AHORA'
          },
          {
            idTicket: 7003,
            uuid: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
            codigoBoleta: 'SRV-C3',
            horaIngresoEstimada: '2026-06-01T16:10:00',
            ingresoTexto: '16:10 (aprox.)'
          }
        ]
      });

      const boletasOrden1EnHistorial = service.historialTicketsTurno().filter(b => b.idOrden === orden1.idOrden);
      expect(boletasOrden1EnHistorial.length).toBe(3);
      expect(boletasOrden1EnHistorial[0].uuid).toBe('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa');
      expect(boletasOrden1EnHistorial[0].idTicket).toBe(7001);
      expect(boletasOrden1EnHistorial[0].ingresoTexto).toBe('16:00 (aprox.)');
      expect(boletasOrden1EnHistorial[2].uuid).toBe('cccccccc-cccc-4ccc-8ccc-cccccccccccc');
      expect(boletasOrden1EnHistorial[2].idTicket).toBe(7003);
      expect(boletasOrden1EnHistorial[2].ingresoTexto).toBe('16:10 (aprox.)');

      const boletaOrden2EnHistorial = service.historialTicketsTurno().find(b => b.idOrden === orden2.idOrden);
      expect(boletaOrden2EnHistorial?.uuid).toBe(uuidOrden2Original);
      expect(boletaOrden2EnHistorial?.idTicket).toBeUndefined();
    });

    it('should reconcile porcentajeIva to 0 and enrich clienteDocumento and menorNombre when backend returns zero-tax sale', () => {
      const orden = service.encolarVenta(mockResumen, {
        clienteNombre: 'Andrea Silva',
        clienteId: 21
      });

      service.sincronizarVentaBackend(orden, 21).subscribe();
      const req = httpMock.expectOne(r => r.url.includes('/ventas'));
      req.flush({
        idVenta: 777,
        idOrden: orden.idOrden,
        clienteDocumento: '1094777888',
        subtotal: 26000,
        impuestos: 0,
        montoTotal: 26000,
        montoRecibido: 30000,
        cambio: 4000,
        boletas: [
          {
            uuid: orden.boletas[0].uuid,
            codigoBoleta: 'TDN-777-1',
            menorNombre: 'Mateo Silva'
          }
        ]
      });

      const actualizada = service.ordenReciente();
      expect(actualizada?.porcentajeIva).toBe(0);
      expect(actualizada?.impuestos).toBe(0);
      expect(actualizada?.clienteDocumento).toBe('1094777888');
      expect(actualizada?.boletas[0].clienteDocumento).toBe('1094777888');
      expect(actualizada?.boletas[0].menorNombre).toBe('Mateo Silva');
    });
  });
});
