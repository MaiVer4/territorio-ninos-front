import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { OperacionOfflineSyncService } from './operacion-offline-sync.service';
import { OfflineQueueService } from './offline-queue.service';
import { WebSocketService } from './websocket.service';
import { NotificationService } from './notification.service';

describe('OperacionOfflineSyncService', () => {
  let service: OperacionOfflineSyncService;
  let offlineQueue: OfflineQueueService;
  let httpMock: HttpTestingController;
  let estadoConexionSignal: ReturnType<typeof signal<string>>;
  let notificationSpy: {
    info: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    localStorage.clear();
    estadoConexionSignal = signal('CONECTADO');
    notificationSpy = { info: vi.fn(), error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        OperacionOfflineSyncService,
        OfflineQueueService,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: WebSocketService,
          useValue: { estadoConexion: estadoConexionSignal }
        },
        {
          provide: NotificationService,
          useValue: notificationSpy
        }
      ]
    });

    service = TestBed.inject(OperacionOfflineSyncService);
    offlineQueue = TestBed.inject(OfflineQueueService);
    offlineQueue.limpiarCola();
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('encola evento si WebSocket está desconectado y lo sincroniza después', () => {
    estadoConexionSignal.set('DESCONECTADO');
    service.despacharEventoOperativo(1, 'INICIAR_SESION', 'iniciar-sesion', { demo: true }, 'ses_1', 'uuid-1');

    expect(offlineQueue.totalPendientes()).toBe(1);

    let resultado: { procesadas: number; fallidas: number } | undefined;
    service.sincronizarColaOffline().subscribe(res => (resultado = res));

    const req = httpMock.expectOne(r => r.url.endsWith('/operacion/sincronizar-evento'));
    req.flush({ ok: true });

    expect(resultado).toEqual({ procesadas: 1, fallidas: 0 });
    expect(notificationSpy.info).toHaveBeenCalled();
  });

  it('difiere acciones de sesión local hasta resolver id del servidor', () => {
    const resueltoSpy = vi.fn();
    service.despacharEventoOperativo(
      1,
      'INICIAR_SESION',
      'iniciar-sesion',
      {},
      'ses_local_1',
      'uuid-2',
      resueltoSpy
    );
    expect(service.tienePendienteLocal('ses_local_1')).toBe(true);

    service.despacharEventoOperativo(1, 'PAUSAR_SESION', 'sesiones/ses_local_1/pausar', { idSesion: 'ses_local_1' }, 'ses_local_1');

    const initReq = httpMock.expectOne(r => r.url.endsWith('/operacion/iniciar-sesion'));
    initReq.flush({ sesionId: 901 });

    expect(resueltoSpy).toHaveBeenCalledWith('ses_local_1', '901');
    expect(service.tienePendienteLocal('ses_local_1')).toBe(false);

    const pauseReq = httpMock.expectOne(r => r.url.endsWith('/operacion/sesiones/901/pausar'));
    expect(pauseReq.request.body.idSesion).toBe('901');
    pauseReq.flush({});
  });
});
