import { Injectable, Injector, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthResponse, LoginRequest } from '../models/auth.model';
import { RolUsuario } from '../models/enums';
import { tap, catchError } from 'rxjs/operators';
import { throwError } from 'rxjs';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';

import { NotificationService } from './notification.service';
import { CajaService } from './caja.service';
import { LoggerService } from './logger.service';
import { OperacionService } from './operacion.service';
import { OfflineQueueService } from './offline-queue.service';
import { AdminNotificacionesService } from './admin-notificaciones.service';
import { extractInitials } from '../utils/initials.util';

export interface JwtPayload {
  exp: number;
  sub?: string;
  rol?: RolUsuario;
  [key: string]: unknown;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private injector = inject(Injector);
  private notificationService = inject(NotificationService);
  private cajaService = inject(CajaService, { optional: true });
  private logger = inject(LoggerService);
  
  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly TOKEN_KEY = 'tdn_jwt_token';

  // Manejo de estado reactivo moderno con Signals (Angular 16+)
  currentUser = signal<AuthResponse | null>(null);

  readonly currentUserName = computed<string>(() => {
    const user = this.currentUser();
    if (user?.nombre && user.nombre.trim().length > 0) {
      return user.nombre.trim();
    }
    if (user?.correo && user.correo.trim().length > 0) {
      const prefix = user.correo.split('@')[0].trim();
      if (prefix.length > 0) {
        return prefix
          .replace(/[._-]+/g, ' ')
          .split(' ')
          .filter(Boolean)
          .map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
          .join(' ') || 'Usuario';
      }
    }
    return 'Usuario';
  });

  readonly currentUserInitials = computed<string>(() => {
    const name = this.currentUserName();
    if (!name || name === 'Usuario') {
      return 'U';
    }
    return extractInitials(name, 'U');
  });

  constructor() {
    this.loadTokenFromStorage();
  }

  forgotPassword(correo: string) {
    return this.http.post<{mensaje: string}>(`${this.apiUrl}/forgot-password`, { correo, email: correo });
  }

  resetPassword(token: string, nuevaContrasena: string) {
    return this.http.patch<{mensaje: string}>(`${this.apiUrl}/reset-password`, { token, nuevaContrasena });
  }

  login(credentials: LoginRequest) {
    return this.http.post<AuthResponse>(`${this.apiUrl}/login`, credentials).pipe(
      tap(response => {
        if (response.token) {
          try {
            localStorage.setItem(this.TOKEN_KEY, JSON.stringify(response));
          } catch (e) {
            this.logger.error('Error guardando en localStorage', e);
          }
          this.currentUser.set(response);
        }
      }),
      catchError(error => {
        this.logger.error('Error de autenticación', error);
        return throwError(() => error);
      })
    );
  }

  logout(force = false): void {
    if (force || !this.getToken()) {
      this.clearSessionAndRedirect();
      return;
    }

    this.http.post<{mensaje?: string}>(`${this.apiUrl}/logout`, {}).subscribe({
      next: (res) => {
        this.clearSessionAndRedirect();
        if (res?.mensaje) {
          this.notificationService.info(res.mensaje);
        }
      },
      error: (err) => {
        // En caso de conflicto de negocio (ej: código 409 por caja abierta en taquilla)
        if (err.status === 409) {
          const motivo = err.error?.mensaje || 'No puedes cerrar sesión porque tienes un turno de caja activo. Cierra la caja primero.';
          this.notificationService.warn(motivo);
          return;
        }

        // Si fue error de token expirado (401), red o servidor, procedemos con logout local preventivo
        this.clearSessionAndRedirect();
      }
    });
  }

  clearSessionAndRedirect(): void {
    try {
      localStorage.removeItem(this.TOKEN_KEY);
    } catch (e) {
      this.logger.error('Error limpiando localStorage', e);
    }
    this.currentUser.set(null);
    this.cajaService?.limpiarEstado();
    this.injector.get(OperacionService, null, { optional: true })?.limpiarEstacionLocal();
    this.injector.get(OfflineQueueService, null, { optional: true })?.limpiarCola();
    this.injector.get(AdminNotificacionesService, null, { optional: true })?.limpiarEstado();
    this.router.navigate(['/login']);
  }

  private limpiarTokenStorageInvalido(): void {
    try {
      localStorage.removeItem(this.TOKEN_KEY);
    } catch (e) {
      this.logger.error('Error limpiando token inválido', e);
    }
    this.currentUser.set(null);
  }

  getToken(): string | null {
    try {
      const authData = localStorage.getItem(this.TOKEN_KEY);
      if (authData) {
        const response: AuthResponse = JSON.parse(authData);
        return response.token;
      }
    } catch (e) {
      this.logger.error('Error leyendo localStorage', e);
    }
    return null;
  }

  isAuthenticated(): boolean {
    const token = this.getToken();
    if (!token) return false;

    try {
      const decodedToken = jwtDecode<JwtPayload>(token);
      if (typeof decodedToken?.exp !== 'number' || !Number.isFinite(decodedToken.exp)) {
        this.limpiarTokenStorageInvalido();
        return false;
      }
      const isExpired = (decodedToken.exp * 1000) <= Date.now();
      if (isExpired) {
        this.limpiarTokenStorageInvalido();
        return false;
      }
      return true;
    } catch (error) {
      this.logger.error('Token inválido', error);
      this.limpiarTokenStorageInvalido();
      return false;
    }
  }

  getRole(): RolUsuario | null {
    const token = this.getToken();
    if (!token) {
      return null;
    }

    try {
      const decoded = jwtDecode<JwtPayload>(token);
      const claimRole = (decoded?.rol || (decoded as Record<string, unknown>)?.['role']) as RolUsuario | undefined;
      return claimRole || null;
    } catch {
      return null;
    }
  }

  private loadTokenFromStorage(): void {
    try {
      const authData = localStorage.getItem(this.TOKEN_KEY);
      if (authData) {
        this.currentUser.set(JSON.parse(authData));
      }
    } catch(e) { 
      this.logger.error("Error parsing token", e); 
      localStorage.removeItem(this.TOKEN_KEY); 
    }
  }
}
