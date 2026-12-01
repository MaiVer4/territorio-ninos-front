import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuditoriaService } from './auditoria.service';

describe('AuditoriaService (HU-38.08, HU-41.05..08)', () => {
  let service: AuditoriaService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        AuditoriaService,
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });

    service = TestBed.inject(AuditoriaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should validate search format for UUID v4 correctly (HU-38.08)', () => {
    const validUuid = '12345678-1234-4234-8234-123456789abc';
    const res = service.validarFormatoBusqueda(validUuid);
    expect(res.esValido).toBe(true);
    expect(res.tipo).toBe('UUID_V4');
  });

  it('should validate search format for national identity document / cédula (HU-38.08)', () => {
    const cedula = '1094857291';
    const res = service.validarFormatoBusqueda(cedula);
    expect(res.esValido).toBe(true);
    expect(res.tipo).toBe('CEDULA');
  });

  it('should reject invalid search format and provide error message', () => {
    const invalidTerm = 'abc$$%';
    const res = service.validarFormatoBusqueda(invalidTerm);
    expect(res.esValido).toBe(false);
    expect(res.tipo).toBe('INVALIDO');
    expect(res.mensajeError).toContain('Formato inválido');
  });

  it('should find ticket dossier with timeline events and technical metadata (HU-38.08..10)', () => {
    let expediente: any = null;
    service.buscarExpedienteTicket('1094857291').subscribe(res => {
      expediente = res;
    });

    const req = httpMock.expectOne(r => r.url.includes('/auditoria/tickets/1094857291'));
    req.flush({
      ticketUuid: 'UUID-1094857291',
      codigoTicket: 'TDN-001',
      nombreAtraccion: 'Laberinto Mágico',
      nombreMenor: 'Mateo',
      nombreCliente: 'Carlos',
      documentoCliente: '1094857291',
      estadoActual: 'FINALIZADO',
      fechaCompra: '2026-10-20T10:00:00Z',
      eventos: [
        {
          id: 'e1',
          tipoHito: 'VENTA_CAJA',
          descripcion: 'Venta registrada',
          fechaHora: '2026-10-20T10:00:00Z',
          metadatos: {
            cajeroEmisor: 'Carlos Gómez',
            direccionIpTerminal: '192.168.10.15'
          }
        },
        {
          id: 'e2',
          tipoHito: 'CONFIRMACION_SALIDA',
          descripcion: 'Salida confirmada',
          fechaHora: '2026-10-20T10:18:00Z',
          metadatos: {
            duracionMinutosJuego: 18
          }
        }
      ]
    });

    expect(expediente).toBeDefined();
    expect(expediente.ticketUuid).toBe('UUID-1094857291');
    expect(expediente.eventos.length).toBe(2);

    const primerHito = expediente.eventos[0];
    expect(primerHito.tipoHito).toBe('VENTA_CAJA');
    expect(primerHito.metadatos.cajeroEmisor).toContain('Carlos Gómez');
    expect(primerHito.metadatos.direccionIpTerminal).toBe('192.168.10.15');

    const ultimoHito = expediente.eventos[1];
    expect(ultimoHito.tipoHito).toBe('CONFIRMACION_SALIDA');
    expect(ultimoHito.metadatos.duracionMinutosJuego).toBe(18);
  });

  it('should propagate error when backend responds with 404 Not Found or network error instead of returning mock', () => {
    service.buscarExpedienteTicket('1094857291').subscribe({
      next: () => expect.unreachable('Should have failed on 404'),
      error: (err) => {
        expect(err.status).toBe(404);
      }
    });

    const req = httpMock.expectOne(r => r.url.includes('/auditoria/tickets/1094857291'));
    req.flush('No encontrado', { status: 404, statusText: 'Not Found' });

    let networkErrored = false;
    service.buscarExpedienteTicket('1094857291').subscribe({
      next: () => expect.unreachable('Should have failed on network error'),
      error: () => {
        networkErrored = true;
      }
    });

    const reqNet = httpMock.expectOne(r => r.url.includes('/auditoria/tickets/1094857291'));
    reqNet.error(new ProgressEvent('error'));
    expect(networkErrored).toBe(true);
  });

  it('should retrieve incidents, compute inactivity summary with >5min threshold, and propagate errors (HU-41.07, HU-41.08)', () => {
    let incidentes: any[] = [];
    service.obtenerIncidentesYPausas().subscribe(res => {
      incidentes = res;
    });

    const req = httpMock.expectOne(r => r.url.includes('/auditoria/incidentes'));
    req.flush([
      {
        id: 'inc-1',
        ticketCodigo: 'TDN-1',
        atraccionNombre: 'Laberinto',
        menorNombre: 'Ana',
        operarioNombre: 'Op 1',
        motivo: 'Pausa técnica',
        fechaInicio: '2026-10-20T10:00:00Z',
        fechaFin: '2026-10-20T10:03:00Z',
        duracionMinutos: 3,
        superaUmbralCincoMinutos: false
      },
      {
        id: 'inc-2',
        ticketCodigo: 'TDN-2',
        atraccionNombre: 'Laberinto',
        menorNombre: 'Luis',
        operarioNombre: 'Op 1',
        motivo: 'Limpieza',
        fechaInicio: '2026-10-20T10:10:00Z',
        fechaFin: '2026-10-20T10:19:00Z',
        duracionMinutos: 9,
        superaUmbralCincoMinutos: true
      },
      {
        id: 'inc-3',
        ticketCodigo: 'TDN-3',
        atraccionNombre: 'Inflable',
        menorNombre: 'Sofía',
        operarioNombre: 'Op 2',
        motivo: 'Calibración',
        fechaInicio: '2026-10-20T11:00:00Z',
        fechaFin: '2026-10-20T11:08:00Z',
        duracionMinutos: 8,
        superaUmbralCincoMinutos: true
      },
      {
        id: 'inc-4',
        ticketCodigo: 'TDN-4',
        atraccionNombre: 'Toro',
        menorNombre: 'Leo',
        operarioNombre: 'Op 2',
        motivo: 'Revisión',
        fechaInicio: '2026-10-20T11:20:00Z',
        fechaFin: '2026-10-20T11:22:00Z',
        duracionMinutos: 2,
        superaUmbralCincoMinutos: false
      }
    ]);

    expect(incidentes.length).toBe(4);
    const mayor5Min = incidentes.filter(i => i.duracionMinutos > 5);
    expect(mayor5Min.length).toBe(2);
    expect(mayor5Min[0].superaUmbralCincoMinutos).toBe(true);

    const resumen = service.obtenerResumenInactividad(incidentes);
    expect(resumen.tiempoTotalSuspensionMinutos).toBe(22); // 3 + 9 + 8 + 2
    expect(resumen.pausasMayoresACincoMinutos).toBe(2);
    expect(resumen.promedioMinutosPausadosPorJuego).toBeGreaterThan(0);
    expect(resumen.promedioMinutosPausadosPorOperario).toBeGreaterThan(0);

    let failedOnError = false;
    service.obtenerIncidentesYPausas().subscribe({
      next: () => expect.unreachable('Should have failed on HTTP error'),
      error: () => {
        failedOnError = true;
      }
    });

    const reqErr = httpMock.expectOne(r => r.url.includes('/auditoria/incidentes'));
    reqErr.error(new ProgressEvent('error'));
    expect(failedOnError).toBe(true);
  });

  it('should normalize backend TimelineTicketDTO[] array and ResumenIncidentesAuditoriaDTO object responses', () => {
    let expediente: any = null;
    service.buscarExpedienteTicket('1094857291').subscribe(res => {
      expediente = res;
    });

    const reqExp = httpMock.expectOne(r => r.url.includes('/auditoria/tickets/1094857291'));
    reqExp.flush([
      {
        ticketUuid: '12345678-1234-4234-8234-123456789abc',
        atraccionNombre: 'TORO',
        clienteNombre: 'Laura Castro',
        clienteDocumento: '1094857291',
        menorNombre: 'Mateo',
        estadoActual: 'CONSUMIDO',
        fechaEmision: '2026-12-01T14:00:00',
        eventos: [
          {
            id: 91,
            estadoOrigen: 'PAGADO',
            estadoDestino: 'EN_USO',
            motivo: 'Ingreso escaneado',
            fechaEvento: '2026-12-01T14:05:00',
            usuarioNombre: 'Operario 1',
            dispositivoInfo: 'Escáner TORO'
          }
        ]
      }
    ]);

    expect(expediente).toBeTruthy();
    expect(expediente.codigoBoleta).toBe('BOL-123456');
    expect(expediente.estadoActual).toBe('CONSUMIDO');
    expect(expediente.eventos.length).toBe(1);
    expect(expediente.eventos[0].idEvento).toBe('91');
    expect(expediente.eventos[0].tipoHito).toBe('ESCANEO_ACCESO');
    expect(expediente.eventos[0].metadatos.operarioValidador).toBe('Operario 1');

    let incidentes: any[] = [];
    service.obtenerIncidentesYPausas().subscribe(res => {
      incidentes = res;
    });

    const reqInc = httpMock.expectOne(r => r.url.includes('/auditoria/incidentes'));
    reqInc.flush({
      totalIncidentes: 1,
      tiempoTotalInactividadSegundos: 420,
      tiempoTotalInactividadMinutos: 7,
      inactividadOperativaSegundos: 420,
      inactividadTecnicaSegundos: 0,
      incidentes: [
        {
          incidenteId: 55,
          atraccionId: 5,
          atraccionNombre: 'TORO',
          tipoPausa: 'OPERATIVA',
          motivo: 'Limpieza de seguridad',
          operarioNombre: 'Carlos Op',
          fechaInicioPausa: '2026-12-01T14:10:00',
          fechaFinPausa: '2026-12-01T14:17:00',
          duracionSegundos: 420,
          duracionMinutos: 7
        }
      ]
    });

    expect(incidentes.length).toBe(1);
    expect(incidentes[0].idIncidente).toBe('55');
    expect(incidentes[0].motivoJustificado).toBe('Limpieza de seguridad');
    expect(incidentes[0].superaUmbralCincoMinutos).toBe(true);
  });
});
