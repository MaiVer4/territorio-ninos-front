import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  EstadoReservaAlquiler,
  PaqueteAlquiler,
  PaqueteAlquilerRequest,
  ReservaAlquilerAdminUpdate,
  ReservaAlquilerResponse
} from '../models/tienda.model';

@Injectable({
  providedIn: 'root'
})
export class AlquilerAdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/admin/alquileres`;

  listarPaquetes(): Observable<PaqueteAlquiler[]> {
    return this.http.get<PaqueteAlquiler[]>(`${this.baseUrl}/paquetes`);
  }

  crearPaquete(req: PaqueteAlquilerRequest): Observable<PaqueteAlquiler> {
    return this.http.post<PaqueteAlquiler>(`${this.baseUrl}/paquetes`, req);
  }

  actualizarPaquete(id: number, req: PaqueteAlquilerRequest): Observable<PaqueteAlquiler> {
    return this.http.put<PaqueteAlquiler>(`${this.baseUrl}/paquetes/${id}`, req);
  }

  cambiarEstadoPaquete(id: number, activo: boolean): Observable<PaqueteAlquiler> {
    const params = new HttpParams().set('activo', String(activo));
    return this.http.patch<PaqueteAlquiler>(`${this.baseUrl}/paquetes/${id}/activo`, null, { params });
  }

  listarReservas(estado?: EstadoReservaAlquiler | ''): Observable<ReservaAlquilerResponse[]> {
    let params = new HttpParams();
    if (estado) {
      params = params.set('estado', estado);
    }
    return this.http.get<ReservaAlquilerResponse[]>(`${this.baseUrl}/reservas`, { params });
  }

  actualizarReserva(id: number, update: ReservaAlquilerAdminUpdate): Observable<ReservaAlquilerResponse> {
    return this.http.patch<ReservaAlquilerResponse>(`${this.baseUrl}/reservas/${id}`, update);
  }
}
