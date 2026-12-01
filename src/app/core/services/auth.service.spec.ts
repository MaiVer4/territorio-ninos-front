import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';
import { NotificationService } from './notification.service';
import { CajaService } from './caja.service';
import { OperacionService } from './operacion.service';
import { OfflineQueueService } from './offline-queue.service';
import { AdminNotificacionesService } from './admin-notificaciones.service';
import { AuthResponse } from '../models/auth.model';

describe('AuthService', () => {
  let service: AuthService;
  let httpTesting: HttpTestingController;
  let routerSpy: { navigate: ReturnType<typeof vi.fn> };
  let notificationSpy: { success: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; warn: ReturnType<typeof vi.fn>; info: ReturnType<typeof vi.fn> };
  let cajaServiceSpy: { limpiarEstado: ReturnType<typeof vi.fn> };

  const TOKEN_KEY = 'tdn_jwt_token';

  beforeEach(() => {
    localStorage.clear();
    routerSpy = { navigate: vi.fn() };
    notificationSpy = { success: vi.fn(), error: vi.fn(), warn: vi.fn(), info: vi.fn() };
    cajaServiceSpy = { limpiarEstado: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerSpy },
        { provide: NotificationService, useValue: notificationSpy },
        { provide: CajaService, useValue: cajaServiceSpy }
      ]
    });

    service = TestBed.inject(AuthService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should save token and update currentUser upon successful login', () => {
    const adminJwt = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksInJvbCI6IkFETUlOSVNUUkFET1IifQ.';
    const mockResponse: AuthResponse = {
      token: adminJwt,
      tipoToken: 'Bearer',
      correo: 'admin@tdn.com.co',
      rol: 'ADMINISTRADOR'
    };

    service.login({ correo: 'admin@tdn.com.co', password: 'Password123' }).subscribe(res => {
      expect(res.token).toBe(adminJwt);
      expect(service.currentUser()?.correo).toBe('admin@tdn.com.co');
      expect(service.getToken()).toBe(adminJwt);
      expect(service.getRole()).toBe('ADMINISTRADOR');
    });

    const req = httpTesting.expectOne(request => request.url.includes('/auth/login'));
    expect(req.request.method).toBe('POST');
    req.flush(mockResponse);
  });

  it('should call backend /logout and clear storage on normal logout', () => {
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ token: 'active-token', rol: 'ADMINISTRADOR', correo: 'a@tdn.co' }));

    service.logout();

    const req = httpTesting.expectOne(request => request.url.includes('/auth/logout'));
    expect(req.request.method).toBe('POST');
    req.flush({ mensaje: 'Sesión cerrada con éxito' });

    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(cajaServiceSpy.limpiarEstado).toHaveBeenCalled();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
    expect(notificationSpy.info).toHaveBeenCalledWith('Sesión cerrada con éxito');
  });

  it('should not clear session on 409 conflict during logout (e.g. open cash register)', () => {
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ token: 'active-token', rol: 'TAQUILLERO', correo: 't@tdn.co' }));

    service.logout();

    const req = httpTesting.expectOne(request => request.url.includes('/auth/logout'));
    req.flush({ mensaje: 'Caja abierta pendiente de arqueo' }, { status: 409, statusText: 'Conflict' });

    expect(localStorage.getItem(TOKEN_KEY)).not.toBeNull();
    expect(routerSpy.navigate).not.toHaveBeenCalled();
    expect(notificationSpy.warn).toHaveBeenCalledWith('Caja abierta pendiente de arqueo');
  });

  it('should purge storage immediately when force logout is called', () => {
    localStorage.setItem(TOKEN_KEY, JSON.stringify({ token: 'active-token' }));

    service.logout(true);

    httpTesting.expectNone(request => request.url.includes('/auth/logout'));
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/login']);
  });

  describe('currentUserName & currentUserInitials computed signals', () => {
    it('should return nombre when available in currentUser', () => {
      service.currentUser.set({
        token: 'token',
        tipoToken: 'Bearer',
        nombre: 'Carlos Gómez',
        correo: 'carlos.gomez@tdn.com.co',
        rol: 'ADMINISTRADOR'
      });

      expect(service.currentUserName()).toBe('Carlos Gómez');
      expect(service.currentUserInitials()).toBe('CG');
    });

    it('should format email prefix when nombre is not provided', () => {
      service.currentUser.set({
        token: 'token',
        tipoToken: 'Bearer',
        correo: 'carlos.gomez@tdn.com.co',
        rol: 'TAQUILLERO'
      });

      expect(service.currentUserName()).toBe('Carlos Gomez');
      expect(service.currentUserInitials()).toBe('CG');
    });

    it('should handle hyphenated and underscore separated email prefixes', () => {
      service.currentUser.set({
        token: 'token',
        tipoToken: 'Bearer',
        correo: 'ana_maria-lopez@tdn.co',
        rol: 'OPERARIO'
      });

      expect(service.currentUserName()).toBe('Ana Maria Lopez');
      expect(service.currentUserInitials()).toBe('AM');
    });

    it('should compute two-letter initials for single word names', () => {
      service.currentUser.set({
        token: 'token',
        tipoToken: 'Bearer',
        nombre: 'Admin',
        correo: 'admin@tdn.co',
        rol: 'ADMINISTRADOR'
      });

      expect(service.currentUserName()).toBe('Admin');
      expect(service.currentUserInitials()).toBe('AD');
    });

    it('should fallback to Usuario and U when currentUser is null or has empty fields', () => {
      service.currentUser.set(null);
      expect(service.currentUserName()).toBe('Usuario');
      expect(service.currentUserInitials()).toBe('U');

      service.currentUser.set({
        token: 'token',
        tipoToken: 'Bearer',
        nombre: '   ',
        correo: '',
        rol: 'TAQUILLERO'
      });
      expect(service.currentUserName()).toBe('Usuario');
      expect(service.currentUserInitials()).toBe('U');
    });

    it('should extract role directly from decoded JWT when valid token is stored', () => {
      // JWT with exp in the future and rol: 'OPERARIO', while localStorage object tampered with 'ADMINISTRADOR'
      const fakeJwt = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJleHAiOjk5OTk5OTk5OTksInJvbCI6Ik9QRVJBUklPIn0.';
      localStorage.setItem(TOKEN_KEY, JSON.stringify({
        token: fakeJwt,
        rol: 'ADMINISTRADOR'
      }));

      expect(service.getRole()).toBe('OPERARIO');
    });

    it('should fail closed in isAuthenticated and getRole for missing exp or unverified localStorage fallback', () => {
      const jwtWithoutExp = 'eyJhbGciOiJub25lIiwidHlwIjoiSldUIn0.eyJyb2wiOiJBRE1JTklTVFJBRE9SIn0.';
      localStorage.setItem(TOKEN_KEY, JSON.stringify({
        token: jwtWithoutExp,
        rol: 'ADMINISTRADOR'
      }));
      expect(service.isAuthenticated()).toBe(false);
      expect(localStorage.getItem(TOKEN_KEY)).toBeNull();

      localStorage.setItem(TOKEN_KEY, JSON.stringify({
        token: 'opaque-untrusted-token',
        rol: 'ADMINISTRADOR'
      }));
      expect(service.getRole()).toBeNull();
    });

    it('should clear OperacionService, OfflineQueueService and AdminNotificacionesService state on clearSessionAndRedirect', () => {
      TestBed.resetTestingModule();
      const opSpy = { limpiarEstacionLocal: vi.fn() };
      const queueSpy = { limpiarCola: vi.fn() };
      const notifAdminSpy = { limpiarEstado: vi.fn() };

      TestBed.configureTestingModule({
        providers: [
          AuthService,
          provideHttpClient(),
          provideHttpClientTesting(),
          { provide: Router, useValue: routerSpy },
          { provide: NotificationService, useValue: notificationSpy },
          { provide: CajaService, useValue: cajaServiceSpy },
          { provide: OperacionService, useValue: opSpy },
          { provide: OfflineQueueService, useValue: queueSpy },
          { provide: AdminNotificacionesService, useValue: notifAdminSpy }
        ]
      });

      const authWithDeps = TestBed.inject(AuthService);
      authWithDeps.clearSessionAndRedirect();

      expect(cajaServiceSpy.limpiarEstado).toHaveBeenCalled();
      expect(opSpy.limpiarEstacionLocal).toHaveBeenCalled();
      expect(queueSpy.limpiarCola).toHaveBeenCalled();
      expect(notifAdminSpy.limpiarEstado).toHaveBeenCalled();
    });
  });
});
