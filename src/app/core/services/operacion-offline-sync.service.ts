import { Injectable, OnDestroy, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, Subscription, of } from 'rxjs';
import { catchError, finalize, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { TipoAccionOffline } from '../models/operador.model';
import { NotificationService } from './notification.service';
import { OfflineQueueService } from './offline-queue.service';
import { WebSocketService } from './websocket.service';

interface AccionDiferidaSesionLocal {
  tipo: TipoAccionOffline;
  payload: Record<string, unknown>;
  ticketUuid?: string;
  ejecutarConIdServidor: (idServidor: string) => void;
}

/**
 * Servicio cohesivo para despacho de eventos operativos hacia el backend,
 * resolución diferida de IDs locales de sesión y sincronización de cola offline.
 */
@Injectable({
  providedIn: 'root'
})
export class OperacionOfflineSyncService implements OnDestroy {
  private readonly http = inject(HttpClient);
  private readonly offlineQueue = inject(OfflineQueueService);
  private readonly wsService = inject(WebSocketService);
  private readonly notificationService = inject(NotificationService);

  private readonly apiUrl = `${environment.apiUrl}/operacion`;
  private readonly subscriptions = new Subscription();
  private readonly accionesPendientesPorSesionLocal = new Map<string, AccionDiferidaSesionLocal[]>();
  private sincronizandoOffline = false;

  private esIdSesionLocal(idSesion: string): boolean {
    return idSesion.startsWith('ses_');
  }

  tienePendienteLocal(idSesion: string): boolean {
    return this.accionesPendientesPorSesionLocal.has(idSesion);
  }

  limpiarPendientesLocales(): void {
    this.accionesPendientesPorSesionLocal.clear();
  }

  /**
   * Sincroniza secuencialmente las acciones operativas encoladas en modo offline con el backend.
   */
  sincronizarColaOffline(): Observable<{ procesadas: number; fallidas: number }> {
    if (this.sincronizandoOffline) {
      return of({ procesadas: 0, fallidas: 0 });
    }
    this.sincronizandoOffline = true;

    return this.offlineQueue
      .sincronizarColaPendiente(accion =>
        this.http.post(`${this.apiUrl}/sincronizar-evento`, accion)
      )
      .pipe(
        tap(({ procesadas }) => {
          if (procesadas > 0) {
            this.notificationService.info(
              `Se sincronizaron ${procesadas} evento(s) operativos con el servidor.`,
              'Sincronización Exitosa'
            );
          }
        }),
        catchError(() => of({ procesadas: 0, fallidas: 0 })),
        finalize(() => {
          this.sincronizandoOffline = false;
        })
      );
  }

  /**
   * Despacha un evento operativo al backend por HTTP o lo encola en modo contingencia.
   */
  despacharEventoOperativo(
    atraccionId: number | string,
    tipo: TipoAccionOffline,
    endpoint: string,
    payload: Record<string, unknown>,
    idSesion?: string,
    ticketUuid?: string,
    onIdServidorResuelto?: (idLocal: string, idServidor: string) => void
  ): void {
    if (this.wsService.estadoConexion() !== 'CONECTADO') {
      this.offlineQueue.encolarAccion(tipo, atraccionId, payload, idSesion, ticketUuid);
      return;
    }

    // Si la sesión aún tiene id local (inicio pendiente de respuesta), diferir hasta conocer el id del servidor
    if (tipo !== 'INICIAR_SESION' && idSesion && this.accionesPendientesPorSesionLocal.has(idSesion)) {
      const pendientes = this.accionesPendientesPorSesionLocal.get(idSesion)!;
      pendientes.push({
        tipo,
        payload,
        ticketUuid,
        ejecutarConIdServidor: idServidor =>
          this.despacharEventoOperativo(
            atraccionId,
            tipo,
            endpoint.replace(idSesion, idServidor),
            { ...payload, idSesion: idServidor },
            idServidor,
            ticketUuid,
            onIdServidorResuelto
          )
      });
      this.accionesPendientesPorSesionLocal.set(idSesion, pendientes);
      return;
    }

    if (tipo === 'INICIAR_SESION' && idSesion && this.esIdSesionLocal(idSesion)) {
      this.accionesPendientesPorSesionLocal.set(idSesion, []);
    }

    const sub = this.http
      .post<{ id?: number | string; sesionId?: number | string }>(`${this.apiUrl}/${endpoint}`, {
        atraccionId,
        idSesion,
        ticketUuid,
        ...payload
      })
      .pipe(
        tap(res => {
          const idRemoto = res?.sesionId ?? res?.id;
          if (tipo === 'INICIAR_SESION' && idSesion) {
            const idServidor = idRemoto != null ? String(idRemoto) : idSesion;
            if (idServidor !== idSesion) {
              onIdServidorResuelto?.(idSesion, idServidor);
            }
            const pendientes = this.accionesPendientesPorSesionLocal.get(idSesion) ?? [];
            this.accionesPendientesPorSesionLocal.delete(idSesion);
            pendientes.forEach(accion => accion.ejecutarConIdServidor(idServidor));
          }
        }),
        catchError((err: unknown) => {
          const pendientes =
            tipo === 'INICIAR_SESION' && idSesion
              ? (this.accionesPendientesPorSesionLocal.get(idSesion) ?? [])
              : [];
          if (tipo === 'INICIAR_SESION' && idSesion) {
            this.accionesPendientesPorSesionLocal.delete(idSesion);
          }
          if (err instanceof HttpErrorResponse && err.status === 0) {
            this.offlineQueue.encolarAccion(tipo, atraccionId, payload, idSesion, ticketUuid);
            for (const pendiente of pendientes) {
              this.offlineQueue.encolarAccion(
                pendiente.tipo,
                atraccionId,
                pendiente.payload,
                idSesion,
                pendiente.ticketUuid
              );
            }
          } else {
            const detalle = err instanceof HttpErrorResponse ? (err.error?.message ?? err.message) : '';
            this.notificationService.error(
              `El servidor rechazó la acción ${tipo}. ${detalle}`.trim(),
              'Error de sincronización'
            );
          }
          return of(null);
        })
      )
      .subscribe();

    this.subscriptions.add(sub);
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
    this.accionesPendientesPorSesionLocal.clear();
  }
}
