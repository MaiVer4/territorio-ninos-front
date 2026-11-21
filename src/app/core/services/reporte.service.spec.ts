import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ReporteService } from './reporte.service';
import { CajaService } from './caja.service';
import { NotificationService } from './notification.service';
import { of } from 'rxjs';

describe('ReporteService (HU-36.08, HU-37.06, HU-39.07, HU-40.06)', () => {
  let service: ReporteService;
  let httpMock: HttpTestingController;

  let cajaServiceSpy: {
    getHistorial: ReturnType<typeof vi.fn>;
  };
  let notificationServiceSpy: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    warn: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    cajaServiceSpy = {
      getHistorial: vi.fn().mockReturnValue(of([
        {
          id: 1,
          idUsuario: 10,
          nombreCajero: 'Carlos Gómez',
          montoInicial: 50000,
          montoFinal: 250000,
          totalVentas: 200000,
          fechaApertura: '2026-10-22T08:00:00Z',
          estado: 'CERRADO'
        }
      ]))
    };

    notificationServiceSpy = {
      success: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      info: vi.fn()
    };

    TestBed.configureTestingModule({
      providers: [
        ReporteService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: CajaService, useValue: cajaServiceSpy },
        { provide: NotificationService, useValue: notificationServiceSpy }
      ]
    });

    service = TestBed.inject(ReporteService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    vi.restoreAllMocks();
  });

  it('should be created and have initial idle signals', () => {
    expect(service).toBeTruthy();
    expect(service.descargandoArchivo()).toBe(false);
    expect(service.formatoDescargaActivo()).toBeNull();
  });

  it('should query turnos reconciliation with fallback to CajaService and compute balance difference', () => {
    let turnos: any[] = [];
    service.consultarTurnosConciliacion({ fecha: '2026-10-22' }).subscribe(res => {
      turnos = res;
    });

    const req = httpMock.expectOne(r => r.url.includes('/reportes/turnos'));
    req.error(new ProgressEvent('error'));

    expect(turnos).toBeDefined();
    expect(Array.isArray(turnos)).toBe(true);
    expect(turnos.length).toBe(1);
    expect(turnos[0].cajero).toBe('Carlos Gómez');
    expect(turnos[0].base).toBe(50000);
  });

  it('should return detailed reconciliation with sold tickets (HU-36.11)', () => {
    let detalle: any = null;
    service.obtenerDetalleConciliacionTurno(1).subscribe(res => {
      detalle = res;
    });

    const req = httpMock.expectOne(r => r.url.includes('/reportes/turnos/1/detalle'));
    req.error(new ProgressEvent('error'));

    expect(detalle).toBeDefined();
    expect(detalle.turnoId).toBe(1);
    expect(detalle.boletasVendidas.length).toBeGreaterThan(0);
  });

  it('should return attraction rotation metrics (HU-37.05, HU-37.06)', () => {
    let rotacion: any[] = [];
    service.obtenerRotacionAtracciones().subscribe(res => {
      rotacion = res;
    });

    const req = httpMock.expectOne(r => r.url.includes('/reportes/rotacion-atracciones'));
    req.error(new ProgressEvent('error'));

    expect(rotacion).toBeDefined();
    expect(Array.isArray(rotacion)).toBe(true);
    expect(rotacion.length).toBeGreaterThanOrEqual(3);
    expect(rotacion[0].volumenVisitas).toBeGreaterThan(0);
  });

  it('should return graph datasets for hourly sales, 7-day trend and payment methods (HU-40.06..08)', () => {
    let datos: any = null;
    service.obtenerDatosGraficos({ periodo: 'HOY', fechaInicio: '', fechaFin: '' }).subscribe(res => {
      datos = res;
    });

    const req = httpMock.expectOne(r => r.url.includes('/reportes/graficos'));
    expect(req.request.params.get('periodo')).toBe('HOY');
    req.flush({
      ventasPorHora: [{ hora: '10am', ventasCop: 30000, afluencia: 2 }],
      evolucionSemanal: [],
      distribucionMetodosPago: []
    });

    expect(datos.ventasPorHora[0].ventasCop).toBe(30000);
  });

  it('should return empty datasets (no fake data) when /reportes/graficos fails', () => {
    let datos: any = null;
    service.obtenerDatosGraficos({ periodo: 'HOY', fechaInicio: '', fechaFin: '' }).subscribe(res => {
      datos = res;
    });

    httpMock.expectOne(r => r.url.includes('/reportes/graficos')).error(new ProgressEvent('error'));

    expect(datos.ventasPorHora).toEqual([]);
    expect(datos.evolucionSemanal).toEqual([]);
    expect(datos.distribucionMetodosPago).toEqual([]);
  });

  it('should handle blob download and trigger browser save with timestamped name (HU-39.06..08)', () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    let clicked = false;
    let filename = '';
    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag: string) => {
      const el = originalCreateElement(tag);
      if (tag === 'a') {
        el.click = () => {
          clicked = true;
          filename = el.getAttribute('download') || '';
        };
      }
      return el;
    });

    let blob: Blob | null = null;
    service.descargarReporteFinancieroBlob('csv', '2026-11-02').subscribe(b => {
      blob = b;
    });

    const req = httpMock.expectOne(r => r.url.includes('/reportes/exportar/csv'));
    req.error(new ProgressEvent('error'));

    expect(blob).toBeDefined();
    expect(createObjectUrlSpy).toHaveBeenCalled();
    expect(clicked).toBe(true);
    expect(filename).toBe('reporte_financiero_2026-11-02.csv');
    expect(notificationServiceSpy.success).toHaveBeenCalledWith(
      'Reporte CSV descargado con éxito',
      'Descarga Completada'
    );
    expect(service.descargandoArchivo()).toBe(false);

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  });

  it('should download valid PDF 1.4 blob on error fallback (HU-39.06..08)', async () => {
    let blob: Blob | null = null;
    service.descargarReporteFinancieroBlob('pdf', '2026-11-02').subscribe(b => {
      blob = b;
    });

    const req = httpMock.expectOne(r => r.url.includes('/reportes/exportar/pdf'));
    req.error(new ProgressEvent('error'));

    expect(blob).toBeDefined();
    expect(blob!.type).toBe('application/pdf');
    const text = await blob!.text();
    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text.includes('%%EOF')).toBe(true);
    expect(text.includes('startxref')).toBe(true);
  });

  it('should normalize fechaInicio/fechaFin to ISO and map ReporteTurnoDTO from backend', () => {
    let turnos: any[] = [];
    service.consultarTurnosConciliacion({
      fecha: '2026-11-20',
      fechaInicio: '2026-11-20',
      fechaFin: '2026-11-20'
    }).subscribe(res => {
      turnos = res;
    });

    const req = httpMock.expectOne(r => r.url.includes('/reportes/turnos'));
    expect(req.request.params.get('fechaInicio')).toBe('2026-11-20T00:00:00');
    expect(req.request.params.get('fechaFin')).toBe('2026-11-20T23:59:59');
    expect(req.request.params.has('fecha')).toBe(false);

    req.flush([
      {
        turnoId: 7,
        usuarioId: 3,
        nombreCajero: 'Laura Cajera',
        fechaApertura: '2026-11-20T08:00:00',
        fechaCierre: '2026-11-20T17:00:00',
        baseInicial: 50000,
        ventasEfectivoSistema: 120000,
        ventasElectronicoSistema: 30000,
        totalEsperadoEfectivo: 170000,
        montoFisicoDeclarado: 165000,
        diferencia: -5000,
        estadoConciliacion: 'FALTANTE',
        estadoTurno: 'CERRADO',
        totalFacturado: 150000,
        totalTransacciones: 9
      }
    ]);

    expect(turnos.length).toBe(1);
    expect(turnos[0]).toEqual({
      id: 7,
      idUsuario: 3,
      cajero: 'Laura Cajera',
      rol: 'Taquillero',
      apertura: '2026-11-20T08:00:00',
      cierre: '2026-11-20T17:00:00',
      base: 50000,
      efectivo: 120000,
      electronico: 30000,
      ventas: 150000,
      esperado: 170000,
      fisico: 165000,
      diferencia: -5000,
      tieneDescuadre: true,
      tiquetes: 9,
      activo: false
    });
  });

  it('should map DetalleTurnoAuditadoDTO with nested ventas, lineas and boletas into boletasVendidas', () => {
    let detalle: any = null;
    service.obtenerDetalleConciliacionTurno(7).subscribe(res => {
      detalle = res;
    });

    const req = httpMock.expectOne(r => r.url.includes('/reportes/turnos/7/detalle'));
    req.flush({
      turno: {
        turnoId: 7,
        usuarioId: 3,
        nombreCajero: 'Laura Cajera',
        fechaApertura: '2026-11-20T08:00:00',
        fechaCierre: '2026-11-20T17:00:00',
        baseInicial: 50000,
        ventasEfectivoSistema: 20000,
        ventasElectronicoSistema: 0,
        totalEsperadoEfectivo: 70000,
        montoFisicoDeclarado: 70000,
        diferencia: 0,
        estadoConciliacion: 'CUADRADO',
        totalFacturado: 20000,
        observaciones: 'Sin novedad'
      },
      ventas: [
        {
          ventaId: 50,
          fechaVenta: '2026-11-20T10:15:00',
          clienteNombre: 'Ana Pérez',
          metodoPago: 'EFECTIVO',
          montoTotal: 20000,
          lineas: [
            {
              lineaId: 100,
              atraccionNombre: 'Trampolín',
              menorNombre: 'Mateo Pérez',
              precioUnitario: 20000,
              subtotal: 20000,
              boletas: [
                {
                  uuidCodigo: 'abcdef12-3456-4789-8000-111111111111',
                  estadoTicket: 'PAGADO'
                }
              ]
            }
          ]
        }
      ]
    });

    expect(detalle).toBeDefined();
    expect(detalle.turnoId).toBe(7);
    expect(detalle.cajeroNombre).toBe('Laura Cajera');
    expect(detalle.tieneDescuadre).toBe(false);
    expect(detalle.boletasVendidas.length).toBe(1);
    expect(detalle.boletasVendidas[0].codigoBoleta).toBe('BOL-ABCDEF');
    expect(detalle.boletasVendidas[0].atraccionNombre).toBe('Trampolín');
    expect(detalle.boletasVendidas[0].menorNombre).toBe('Mateo Pérez');
    expect(detalle.boletasVendidas[0].valor).toBe(20000);
  });

  it('should send ISO start and end of day when downloading financial report blob', () => {
    const createObjectUrlSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-url');
    const revokeObjectUrlSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    service.descargarReporteFinancieroBlob('csv', '2026-11-20').subscribe();

    const req = httpMock.expectOne(r => r.url.includes('/reportes/exportar/csv'));
    expect(req.request.params.get('fechaInicio')).toBe('2026-11-20T00:00:00');
    expect(req.request.params.get('fechaFin')).toBe('2026-11-20T23:59:59');
    req.flush(new Blob(['ok'], { type: 'text/csv' }));

    createObjectUrlSpy.mockRestore();
    revokeObjectUrlSpy.mockRestore();
  });
});
