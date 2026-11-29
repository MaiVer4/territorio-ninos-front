import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Atraccion, AtraccionCatalogoVenta } from '../models/atraccion.model';
import { EstadoAtraccion } from '../models/enums';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AtraccionService {
  private http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/atracciones`;

  getAll(incluirInactivas = false): Observable<Atraccion[]> {
    if (incluirInactivas) {
      const params = new HttpParams().set('incluirInactivas', 'true');
      return this.http.get<Atraccion[]>(this.apiUrl, { params });
    }
    return this.http.get<Atraccion[]>(this.apiUrl);
  }

  getActivas(): Observable<Atraccion[]> {
    return this.http.get<Atraccion[]>(`${this.apiUrl}/activas`);
  }

  getCatalogoVenta(): Observable<AtraccionCatalogoVenta[]> {
    return this.http.get<AtraccionCatalogoVenta[]>(`${environment.apiUrl}/ventas/catalogo`);
  }

  getById(id: number): Observable<Atraccion> {
    return this.http.get<Atraccion>(`${this.apiUrl}/${id}`);
  }

  create(atraccion: Atraccion): Observable<Atraccion> {
    return this.http.post<Atraccion>(this.apiUrl, atraccion);
  }

  update(id: number, atraccion: Atraccion): Observable<Atraccion> {
    return this.http.put<Atraccion>(`${this.apiUrl}/${id}`, atraccion);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  updateTolerance(id: number | string, toleranciaMinutos: number): Observable<Atraccion> {
    return this.http.put<Atraccion>(`${this.apiUrl}/${id}/tolerancia`, { toleranciaMinutos });
  }

  cambiarEstado(id: number | string, estado: EstadoAtraccion): Observable<Atraccion> {
    const params = new HttpParams().set('estado', estado);
    return this.http.patch<Atraccion>(`${this.apiUrl}/${id}/estado`, null, { params });
  }
}
