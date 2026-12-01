import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { errorInterceptor } from './error.interceptor';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

describe('errorInterceptor', () => {
  let httpTesting: HttpTestingController;
  let httpClient: HttpClient;
  let authServiceSpy: { logout: ReturnType<typeof vi.fn> };
  let notificationServiceSpy: { error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    authServiceSpy = { logout: vi.fn() };
    notificationServiceSpy = { error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy },
        { provide: NotificationService, useValue: notificationServiceSpy }
      ]
    });

    httpClient = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should call authService.logout(true) when regular API returns 401', () => {
    httpClient.get('/api/protected-resource').subscribe({
      error: () => {}
    });

    const req = httpTesting.expectOne('/api/protected-resource');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceSpy.logout).toHaveBeenCalledWith(true);
  });

  it('should NOT call authService.logout when /auth/login returns 401', () => {
    httpClient.post('/api/auth/login', {}).subscribe({
      error: () => {}
    });

    const req = httpTesting.expectOne('/api/auth/login');
    req.flush('Invalid credentials', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceSpy.logout).not.toHaveBeenCalled();
  });

  it('should NOT call authService.logout when /auth/logout returns 401 to avoid infinite loop', () => {
    httpClient.post('/api/auth/logout', {}).subscribe({
      error: () => {}
    });

    const req = httpTesting.expectOne('/api/auth/logout');
    req.flush('Unauthorized', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceSpy.logout).not.toHaveBeenCalled();
  });

  it('should notify error message when API returns 403 with backend message', () => {
    httpClient.get('/api/admin-resource').subscribe({
      error: () => {}
    });

    const req = httpTesting.expectOne('/api/admin-resource');
    req.flush({ mensaje: 'No tienes permisos de administrador' }, { status: 403, statusText: 'Forbidden' });

    expect(notificationServiceSpy.error).toHaveBeenCalledWith('No tienes permisos de administrador');
  });

  it('should notify default message when API returns 403 without message', () => {
    httpClient.get('/api/admin-resource').subscribe({
      error: () => {}
    });

    const req = httpTesting.expectOne('/api/admin-resource');
    req.flush(null, { status: 403, statusText: 'Forbidden' });

    expect(notificationServiceSpy.error).toHaveBeenCalledWith('Acceso denegado: No tienes permisos suficientes para realizar esta acción.');
  });

  it('should notify business rule error details when API returns 400 with detalles', () => {
    httpClient.post('/api/ventas', {}).subscribe({
      error: () => {}
    });

    const req = httpTesting.expectOne('/api/ventas');
    req.flush(
      { mensaje: 'Regla de negocio no cumplida', detalles: 'Aforo máximo superado en la atracción' },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(notificationServiceSpy.error).toHaveBeenCalledWith('Aforo máximo superado en la atracción');
  });

  it('should notify conflict message when API returns 409', () => {
    httpClient.post('/api/turnos/apertura', {}).subscribe({
      error: () => {}
    });

    const req = httpTesting.expectOne('/api/turnos/apertura');
    req.flush(
      { mensaje: 'Conflicto: Ya existe un turno activo para este cajero' },
      { status: 409, statusText: 'Conflict' }
    );

    expect(notificationServiceSpy.error).toHaveBeenCalledWith('Conflicto: Ya existe un turno activo para este cajero');
  });

  it('should NOT call authService.logout when /auth/reset-password or /auth/forgot-password returns 401', () => {
    httpClient.patch('/api/auth/reset-password', {}).subscribe({
      error: () => {}
    });
    const reqReset = httpTesting.expectOne('/api/auth/reset-password');
    reqReset.flush('Token expired', { status: 401, statusText: 'Unauthorized' });

    httpClient.post('/api/auth/forgot-password', {}).subscribe({
      error: () => {}
    });
    const reqForgot = httpTesting.expectOne('/api/auth/forgot-password');
    reqForgot.flush('Rate limited', { status: 401, statusText: 'Unauthorized' });

    expect(authServiceSpy.logout).not.toHaveBeenCalled();
  });
});
