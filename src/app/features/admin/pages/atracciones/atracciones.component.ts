import { Component, OnInit, inject, signal, computed, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { AtraccionService } from '../../../../core/services/atraccion.service';
import { TarifaService } from '../../../../core/services/tarifa.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { WebSocketService } from '../../../../core/services/websocket.service';
import { Atraccion } from '../../../../core/models/atraccion.model';
import { EstadoAtraccion } from '../../../../core/models/enums';
import { AtraccionFormComponent } from './atraccion-form.component';
import { resolverImagenAtraccion } from '../../../../core/utils/imagenes-parque.util';
import { CopCurrencyPipe } from '../../../../shared/pipes/cop-currency.pipe';

@Component({
  selector: 'app-atracciones',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, MatDialogModule, CopCurrencyPipe],
  template: `
    <div class="w-full space-y-5 font-sans">
      <!-- Encabezado y acciones -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-bold text-slate-800 text-lg">Atracciones y Tarifas</h2>
          <p class="text-xs text-slate-400 mt-0.5">Configuración unificada de atracciones, capacidades y tarifas de venta</p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <!-- Switch de vista: Cards / Tabla -->
          @if (atracciones().length > 0) {
            <div class="flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-xs">
              <button (click)="viewMode.set('grid')"
                [class]="viewMode() === 'grid' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'"
                class="px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1">
                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/>
                </svg>
                Tarjetas
              </button>
              <button (click)="viewMode.set('table')"
                [class]="viewMode() === 'table' ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-700'"
                class="px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer flex items-center gap-1">
                <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 10h16M4 14h16M4 18h16"/>
                </svg>
                Tabla
              </button>
            </div>
          }

          <button (click)="openDialog()"
            class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-xl transition shadow-sm cursor-pointer self-start sm:self-auto">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            Nueva atracción
          </button>
        </div>
      </div>

      @if (cargando()) {
        <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 flex flex-col items-center justify-center text-center">
          <div class="w-10 h-10 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin mb-3"></div>
          <p class="text-sm font-semibold text-slate-600">Cargando atracciones...</p>
        </div>
      } @else if (errorCarga(); as mensajeError) {
        <div class="bg-white rounded-2xl border border-red-200 shadow-sm p-10 flex flex-col items-center justify-center text-center">
          <div class="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
            <svg class="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z"/>
            </svg>
          </div>
          <h3 class="text-lg font-bold text-slate-800 mb-1">No pudimos cargar las atracciones</h3>
          <p class="text-slate-500 text-sm max-w-md mb-5">{{ mensajeError }}</p>
          <button (click)="loadAtracciones()"
            class="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition shadow-sm cursor-pointer">
            Reintentar
          </button>
        </div>
      } @else if (atracciones().length > 0) {
        <!-- Filtros por estado -->
        <div class="flex flex-wrap items-center gap-2 bg-white rounded-2xl border border-slate-100 shadow-xs p-2">
          @for (tab of filtrosEstado(); track tab.key) {
            <button
              type="button"
              [attr.data-testid]="'filtro-estado-' + tab.key"
              (click)="filtroEstado.set(tab.key)"
              class="px-3 py-1.5 rounded-xl text-xs font-semibold transition flex items-center gap-1.5 cursor-pointer"
              [ngClass]="filtroEstado() === tab.key
                ? 'bg-slate-900 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'">
              <span>{{ tab.label }}</span>
              <span class="px-1.5 py-0.5 rounded-full text-[10px] font-bold"
                [ngClass]="filtroEstado() === tab.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'">
                {{ tab.count }}
              </span>
            </button>
          }
        </div>

        @if (atraccionesFiltradas().length === 0) {
          <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-10 text-center">
            <p class="text-sm font-semibold text-slate-700">No hay atracciones en estado "{{ getFiltroActualLabel() }}"</p>
            <button type="button" (click)="filtroEstado.set('TODAS')"
              class="mt-3 px-4 py-2 text-xs font-semibold text-blue-600 bg-blue-50 hover:bg-blue-100 rounded-xl transition cursor-pointer">
              Ver todas las atracciones
            </button>
          </div>
        } @else {
          <!-- VISTA 1: GRID DE TARJETAS -->
          @if (viewMode() === 'grid') {
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              @for (a of atraccionesFiltradas(); track a.id) {
                <div [attr.data-testid]="'atraccion-card-' + a.id"
                  class="bg-white rounded-2xl border shadow-sm p-4 hover:shadow-md transition flex flex-col justify-between"
                  [ngClass]="a.estado === 'ACTIVO' ? 'border-slate-100' : 'border-slate-200/90 bg-slate-50/40'">
                  <div>
                    @if (obtenerImagen(a); as imgUrl) {
                      <div class="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-slate-900 mb-3">
                        <img [src]="imgUrl" [alt]="a.nombre" loading="lazy"
                          class="w-full h-full object-cover transition"
                          [class.opacity-60]="a.estado !== 'ACTIVO'" />
                        <span [attr.data-testid]="'badge-estado-' + a.id"
                          class="absolute top-2 right-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold backdrop-blur-xs"
                          [ngClass]="getEstadoBadgeClass(a.estado)">
                          @if (a.estado === 'ACTIVO') {
                            <span class="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block"></span>
                          }
                          {{ getEstadoLabel(a.estado) }}
                        </span>
                      </div>
                    } @else {
                      <!-- Header de la tarjeta -->
                      <div class="flex items-start justify-between mb-3">
                        <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                          [style.background-color]="a.lightBg || '#DBEAFE'">
                          <span class="text-base font-bold" [style.color]="a.color || '#2563EB'">★</span>
                        </div>

                        <span [attr.data-testid]="'badge-estado-' + a.id"
                          class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                          [ngClass]="getEstadoBadgeClass(a.estado)">
                          @if (a.estado === 'ACTIVO') {
                            <span class="w-1.5 h-1.5 bg-emerald-500 rounded-full inline-block"></span>
                          }
                          {{ getEstadoLabel(a.estado) }}
                        </span>
                      </div>
                    }

                    <!-- Nombre y Resumen -->
                    <p class="font-bold text-slate-800 text-base mb-0.5 truncate">{{ a.nombre }}</p>
                    <p class="text-xs text-slate-400 mb-2 truncate">
                      {{ a.tipo === 'EVENTOS_CAIDAS' ? 'Modalidad por caídas' : 'Modalidad por tiempo' }} · máx {{ a.maxCapacity || a.capacidadMaxima || 10 }} niños
                    </p>

                    <!-- Indicadores operativos en vivo -->
                    @if ((a.ocupacionActiva ?? 0) > 0 || (a.reportesAbiertos ?? 0) > 0 || a.tieneOperarioAsignado) {
                      <div class="flex flex-wrap gap-1.5 mb-3">
                        @if ((a.ocupacionActiva ?? 0) > 0) {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-bold">
                            {{ a.ocupacionActiva }} jugando
                          </span>
                        }
                        @if (a.tieneOperarioAsignado) {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[10px] font-bold">
                            Operario asignado
                          </span>
                        }
                        @if ((a.reportesAbiertos ?? 0) > 0) {
                          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                            {{ a.reportesAbiertos }} reporte(s) abierto(s)
                          </span>
                        }
                      </div>
                    }

                    <!-- Grid de Métricas Generales -->
                    <div class="grid grid-cols-2 gap-2 text-xs mb-3">
                      <div class="bg-slate-50 rounded-lg p-2 border border-slate-100/60">
                        <p class="text-slate-400 text-[10px]">Capacidad</p>
                        <p class="font-bold text-slate-700">{{ a.maxCapacity || a.capacidadMaxima || 10 }} niños</p>
                      </div>
                      <div class="bg-slate-50 rounded-lg p-2 border border-slate-100/60">
                        <p class="text-slate-400 text-[10px]">Tipo / Tolerancia</p>
                        <p class="font-bold text-slate-700">
                          {{ a.tipo === 'EVENTOS_CAIDAS' ? 'Caídas' : 'Tiempo' }}
                          <span class="text-[10px] font-normal text-slate-400">({{ a.toleranciaMinutos ?? 1 }}m gracia)</span>
                        </p>
                      </div>
                    </div>

                    <!-- Tarifas configuradas integradas en la tarjeta -->
                    <div class="mb-3 bg-slate-50/80 rounded-xl p-2.5 border border-slate-100">
                      <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-1.5">Tarifas de venta</p>
                      @if (a.tipo === 'EVENTOS_CAIDAS' && a.tarifasEvento && a.tarifasEvento.length > 0) {
                        <div class="flex flex-wrap gap-1.5">
                          @for (te of a.tarifasEvento; track te.id) {
                            <span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-amber-200 text-[11px] font-bold text-slate-700 shadow-2xs">
                              <span class="text-amber-700">{{ te.intentos }} caídas</span>
                              <span class="text-slate-300">·</span>
                              <span>{{ te.precio | cop }}</span>
                            </span>
                          }
                        </div>
                      } @else if (a.tarifasTiempo && a.tarifasTiempo.length > 0) {
                        <div class="flex flex-wrap gap-1.5">
                          @for (tt of a.tarifasTiempo; track tt.id) {
                            <span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-blue-200 text-[11px] font-bold text-slate-700 shadow-2xs">
                              <span class="text-blue-700">{{ tt.duracionMinutos }} min</span>
                              <span class="text-slate-300">·</span>
                              <span>{{ tt.precio | cop }}</span>
                            </span>
                          }
                        </div>
                      } @else {
                        <span class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600">
                          @if (a.tipo === 'EVENTOS_CAIDAS') {
                            {{ a.caidasLimite || 3 }} caídas · {{ obtenerPrecioBase(a) | cop }}
                          } @else {
                            {{ a.duracionMinutosBase || a.duracion || 15 }} min · {{ obtenerPrecioBase(a) | cop }}
                          }
                        </span>
                      }
                    </div>
                  </div>

                  <!-- Control rápido de estado y acciones -->
                  <div class="space-y-2 pt-1">
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        [attr.data-testid]="'btn-toggle-estado-' + a.id"
                        [disabled]="cambiandoEstadoId() === a.id"
                        (click)="toggleEstadoRapido(a)"
                        class="flex-1 py-2 px-3 text-xs font-bold rounded-lg transition cursor-pointer disabled:opacity-50"
                        [ngClass]="a.estado === 'ACTIVO'
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs'">
                        {{ a.estado === 'ACTIVO' ? 'Desactivar' : 'Activar' }}
                      </button>

                      <select
                        [attr.data-testid]="'select-estado-' + a.id"
                        [attr.aria-label]="'Estado de ' + a.nombre"
                        [disabled]="cambiandoEstadoId() === a.id"
                        [value]="a.estado || 'ACTIVO'"
                        (change)="onSelectEstado(a, $event)"
                        class="px-2.5 py-2 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-blue-500 cursor-pointer disabled:opacity-50">
                        @for (opt of estadoOpciones; track opt.value) {
                          <option [value]="opt.value" [selected]="(a.estado || 'ACTIVO') === opt.value">{{ opt.label }}</option>
                        }
                      </select>
                    </div>

                    <div class="flex gap-2">
                      <button (click)="openDialog(a)"
                        class="flex-1 py-2 text-xs font-semibold text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50 transition flex items-center justify-center gap-1.5 cursor-pointer">
                        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/>
                        </svg>
                        Editar y Tarifas
                      </button>
                      @if (a.estado !== 'INACTIVO') {
                        <button (click)="deleteAtraccion(a)"
                          class="py-2 px-3 text-xs font-semibold text-red-500 border border-red-200 rounded-lg hover:bg-red-50 transition flex items-center justify-center gap-1 cursor-pointer">
                          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                          </svg>
                          Eliminar
                        </button>
                      }
                    </div>
                  </div>
                </div>
              }
            </div>
          }

          <!-- VISTA 2: TABLA DETALLADA -->
          @if (viewMode() === 'table') {
            <div class="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <div class="overflow-x-auto">
                <table class="w-full text-sm">
                  <thead>
                    <tr class="bg-slate-50 border-b border-slate-100">
                      <th class="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Nombre</th>
                      <th class="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Tarifas de Venta</th>
                      <th class="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Capacidad</th>
                      <th class="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Tipo</th>
                      <th class="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado</th>
                      <th class="px-5 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Acciones</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-50">
                    @for (a of atraccionesFiltradas(); track a.id) {
                      <tr class="hover:bg-slate-50/50 transition">
                        <td class="px-5 py-3.5 whitespace-nowrap">
                          <div class="flex items-center gap-2.5">
                            <div class="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                              [style.background-color]="a.lightBg || '#DBEAFE'">
                              <span class="text-xs font-bold" [style.color]="a.color || '#2563EB'">★</span>
                            </div>
                            <div>
                              <span class="font-semibold text-slate-800 block">{{ a.nombre }}</span>
                              @if ((a.ocupacionActiva ?? 0) > 0 || a.tieneOperarioAsignado || (a.reportesAbiertos ?? 0) > 0) {
                                <div class="flex flex-wrap items-center gap-1 mt-0.5 text-[10px]">
                                  @if ((a.ocupacionActiva ?? 0) > 0) {
                                    <span class="px-1.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">{{ a.ocupacionActiva }} jugando</span>
                                  }
                                  @if (a.tieneOperarioAsignado) {
                                    <span class="px-1.5 py-0.5 rounded-full bg-violet-50 text-violet-700 font-semibold">Operario asignado</span>
                                  }
                                  @if ((a.reportesAbiertos ?? 0) > 0) {
                                    <span class="px-1.5 py-0.5 rounded-full bg-amber-50 text-amber-800 font-semibold">{{ a.reportesAbiertos }} reporte(s)</span>
                                  }
                                </div>
                              }
                            </div>
                          </div>
                        </td>
                        <td class="px-5 py-3.5">
                          <div class="flex flex-wrap gap-1.5">
                            @if (a.tipo === 'EVENTOS_CAIDAS' && a.tarifasEvento && a.tarifasEvento.length > 0) {
                              @for (te of a.tarifasEvento; track te.id) {
                                <span class="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-xs font-bold text-slate-700">
                                  {{ te.intentos }} caídas · {{ te.precio | cop }}
                                </span>
                              }
                            } @else if (a.tarifasTiempo && a.tarifasTiempo.length > 0) {
                              @for (tt of a.tarifasTiempo; track tt.id) {
                                <span class="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-xs font-bold text-slate-700">
                                  {{ tt.duracionMinutos }} min · {{ tt.precio | cop }}
                                </span>
                              }
                            } @else {
                              <span data-testid="tabla-precio-base" class="text-xs font-semibold text-slate-600">
                                @if (a.tipo === 'EVENTOS_CAIDAS') {
                                  {{ a.caidasLimite || 3 }} caídas · {{ obtenerPrecioBase(a) | cop }}
                                } @else {
                                  {{ a.duracionMinutosBase || a.duracion || 15 }} min · {{ obtenerPrecioBase(a) | cop }}
                                }
                              </span>
                            }
                          </div>
                        </td>
                        <td class="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                          {{ a.maxCapacity || a.capacidadMaxima || 10 }} niños
                        </td>
                        <td class="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                          {{ a.tipo === 'EVENTOS_CAIDAS' ? 'Por Caídas' : 'Por Tiempo' }}
                        </td>
                        <td class="px-5 py-3.5 whitespace-nowrap">
                          <span [attr.data-testid]="'badge-estado-tabla-' + a.id"
                            class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                            [ngClass]="getEstadoBadgeClass(a.estado)">
                            {{ getEstadoLabel(a.estado) }}
                          </span>
                        </td>
                        <td class="px-5 py-3.5 text-right whitespace-nowrap">
                          <div class="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              [disabled]="cambiandoEstadoId() === a.id"
                              (click)="toggleEstadoRapido(a)"
                              class="px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer disabled:opacity-50"
                              [ngClass]="a.estado === 'ACTIVO'
                                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'">
                              {{ a.estado === 'ACTIVO' ? 'Desactivar' : 'Activar' }}
                            </button>
                            <select
                              [attr.aria-label]="'Estado de ' + a.nombre"
                              [disabled]="cambiandoEstadoId() === a.id"
                              [value]="a.estado || 'ACTIVO'"
                              (change)="onSelectEstado(a, $event)"
                              class="px-2 py-1 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 cursor-pointer disabled:opacity-50">
                              @for (opt of estadoOpciones; track opt.value) {
                                <option [value]="opt.value" [selected]="(a.estado || 'ACTIVO') === opt.value">{{ opt.label }}</option>
                              }
                            </select>
                            <button (click)="openDialog(a)" class="text-xs font-semibold text-blue-600 hover:underline cursor-pointer">
                              Editar y Tarifas
                            </button>
                            @if (a.estado !== 'INACTIVO') {
                              <button (click)="deleteAtraccion(a)" class="text-xs font-semibold text-red-500 hover:underline cursor-pointer">
                                Eliminar
                              </button>
                            }
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </div>
          }
        }
      } @else {
        <!-- EMPTY STATE: Si no hay atracciones en la BD -->
        <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-12 flex flex-col items-center justify-center text-center">
          <div class="w-16 h-16 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4">
            <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          </div>
          <h3 class="text-lg font-bold text-slate-800 mb-1">No hay atracciones registradas</h3>
          <p class="text-slate-400 text-sm max-w-md mb-6">
            Aún no se han creado atracciones en la base de datos. Haz clic en el botón de abajo para registrar la primera atracción con sus tarifas.
          </p>
          <button (click)="openDialog()"
            class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-5 py-2.5 rounded-xl transition shadow-sm cursor-pointer">
            <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            Nueva atracción
          </button>
        </div>
      }
      <!-- Modal de Confirmación Preventiva de Cambio de Estado -->
      @if (confirmacionPendiente(); as conf) {
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-2xs p-4"
          data-testid="modal-confirmar-estado">
          <div class="bg-white rounded-2xl shadow-2xl border max-w-md w-full p-5 space-y-4"
            [ngClass]="esDesactivacionAltoImpacto(conf) ? 'border-rose-200' : 'border-slate-200'">
            <div class="flex items-start gap-3">
              <div class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                [ngClass]="esDesactivacionAltoImpacto(conf) ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'">
                <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4c-.77-1.33-2.69-1.33-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z"/>
                </svg>
              </div>
              <div>
                <h3 class="text-base font-bold text-slate-800">
                  {{ esDesactivacionAltoImpacto(conf) ? 'Atención: estación con operación activa' : 'Confirmar cambio de estado' }}
                </h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  {{ conf.atraccion.nombre }}:
                  <strong>{{ getEstadoLabel(conf.atraccion.estado) }}</strong> → <strong>{{ getEstadoLabel(conf.nuevoEstado) }}</strong>
                </p>
              </div>
            </div>

            <ul class="space-y-2 border rounded-xl p-3 text-xs"
              [ngClass]="esDesactivacionAltoImpacto(conf)
                ? 'bg-rose-50/80 border-rose-200 text-rose-900'
                : 'bg-amber-50/70 border-amber-200 text-amber-900'">
              @for (adv of conf.advertencias; track adv) {
                <li class="flex items-start gap-2">
                  <span class="font-bold" [ngClass]="esDesactivacionAltoImpacto(conf) ? 'text-rose-600' : 'text-amber-600'">•</span>
                  <span>{{ adv }}</span>
                </li>
              }
            </ul>

            <div class="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                data-testid="btn-cancelar-estado"
                (click)="cancelarCambioEstado()"
                class="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer">
                Cancelar
              </button>
              <button
                type="button"
                data-testid="btn-confirmar-estado"
                (click)="confirmarCambioEstado()"
                class="px-4 py-2 rounded-xl text-xs font-bold text-white transition cursor-pointer"
                [ngClass]="conf.nuevoEstado === 'ACTIVO'
                  ? 'bg-emerald-600 hover:bg-emerald-700'
                  : (esDesactivacionAltoImpacto(conf) ? 'bg-rose-600 hover:bg-rose-700' : 'bg-amber-600 hover:bg-amber-700')">
                {{ esDesactivacionAltoImpacto(conf) ? 'Confirmar y bloquear ingresos' : 'Confirmar cambio' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AtraccionesComponent implements OnInit {
  private atraccionService = inject(AtraccionService);
  private tarifaService = inject(TarifaService, { optional: true });
  private notificationService = inject(NotificationService);
  private wsService = inject(WebSocketService, { optional: true });
  private dialog = inject(MatDialog);
  private destroyRef = inject(DestroyRef);

  readonly estadoOpciones: { value: EstadoAtraccion; label: string }[] = [
    { value: 'ACTIVO', label: 'Activa' },
    { value: 'INACTIVO', label: 'Inactiva' },
    { value: 'MANTENIMIENTO', label: 'Mantenimiento' },
    { value: 'FUERA_DE_SERVICIO', label: 'Fuera de servicio' }
  ];

  viewMode = signal<'grid' | 'table'>('grid');
  filtroEstado = signal<'TODAS' | EstadoAtraccion>('TODAS');
  cambiandoEstadoId = signal<number | string | null>(null);
  confirmacionPendiente = signal<{
    atraccion: Atraccion;
    nuevoEstado: EstadoAtraccion;
    advertencias: string[];
  } | null>(null);

  atracciones = signal<Atraccion[]>([]);
  cargando = signal<boolean>(false);
  errorCarga = signal<string | null>(null);

  filtrosEstado = computed(() => {
    const lista = this.atracciones();
    return [
      { key: 'TODAS' as const, label: 'Todas', count: lista.length },
      { key: 'ACTIVO' as const, label: 'Activas', count: lista.filter(a => (a.estado || 'ACTIVO') === 'ACTIVO').length },
      { key: 'INACTIVO' as const, label: 'Inactivas', count: lista.filter(a => a.estado === 'INACTIVO').length },
      { key: 'MANTENIMIENTO' as const, label: 'Mantenimiento', count: lista.filter(a => a.estado === 'MANTENIMIENTO').length },
      { key: 'FUERA_DE_SERVICIO' as const, label: 'Fuera de servicio', count: lista.filter(a => a.estado === 'FUERA_DE_SERVICIO').length }
    ];
  });

  atraccionesFiltradas = computed(() => {
    const filtro = this.filtroEstado();
    const lista = this.atracciones();
    if (filtro === 'TODAS') return lista;
    return lista.filter(a => (a.estado || 'ACTIVO') === filtro);
  });

  ngOnInit() {
    this.loadAtracciones();
    this.iniciarTelemetria();
  }

  private iniciarTelemetria(): void {
    const stream$ = this.wsService?.conectarDashboardAdmin?.();
    if (!stream$) return;
    stream$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(event => {
      this.atracciones.update(lista =>
        lista.map(a => {
          if (String(a.id) !== String(event.atraccionId)) return a;
          if (event.tipo === 'ESTADO_ATRACCION_CAMBIADO' && event.estadoAtraccion) {
            return { ...a, estado: event.estadoAtraccion as EstadoAtraccion };
          }
          if (typeof event.ninosActivos === 'number') {
            return { ...a, ocupacionActiva: event.ninosActivos, ninosActivos: event.ninosActivos };
          }
          return a;
        })
      );
    });
  }

  getFiltroActualLabel(): string {
    const filtro = this.filtroEstado();
    return filtro === 'TODAS' ? 'Todas' : this.getEstadoLabel(filtro);
  }

  obtenerPrecioBase(atraccion: Atraccion): number {
    const tarifaBase = atraccion.precio || atraccion.tarifaMinuto || 0;
    if (atraccion.tipo === 'EVENTOS_CAIDAS') {
      return tarifaBase;
    }
    return tarifaBase * (atraccion.duracionMinutosBase || 15);
  }

  esDesactivacionAltoImpacto(conf: { atraccion: Atraccion; nuevoEstado: EstadoAtraccion }): boolean {
    return (
      conf.nuevoEstado !== 'ACTIVO' &&
      (Boolean(conf.atraccion.tieneOperarioAsignado) || (conf.atraccion.ocupacionActiva ?? 0) > 0)
    );
  }

  getEstadoLabel(estado?: EstadoAtraccion): string {
    switch (estado) {
      case 'INACTIVO': return 'Inactiva';
      case 'MANTENIMIENTO': return 'Mantenimiento';
      case 'FUERA_DE_SERVICIO': return 'Fuera de servicio';
      case 'ACTIVO':
      default:
        return 'Activa';
    }
  }

  getEstadoBadgeClass(estado?: EstadoAtraccion): string {
    switch (estado) {
      case 'INACTIVO':
        return 'bg-slate-100/95 text-slate-600 border border-slate-300';
      case 'MANTENIMIENTO':
        return 'bg-amber-50/95 text-amber-800 border border-amber-200';
      case 'FUERA_DE_SERVICIO':
        return 'bg-rose-600/95 text-white border border-rose-700';
      case 'ACTIVO':
      default:
        return 'bg-emerald-50/95 text-emerald-700 border border-emerald-200';
    }
  }

  toggleEstadoRapido(atraccion: Atraccion): void {
    const nuevoEstado: EstadoAtraccion = (atraccion.estado || 'ACTIVO') === 'ACTIVO' ? 'INACTIVO' : 'ACTIVO';
    this.solicitarCambioEstado(atraccion, nuevoEstado);
  }

  onSelectEstado(atraccion: Atraccion, event: Event): void {
    const select = event.target as HTMLSelectElement;
    const nuevoEstado = select.value as EstadoAtraccion;
    select.value = atraccion.estado || 'ACTIVO';
    this.solicitarCambioEstado(atraccion, nuevoEstado);
  }

  solicitarCambioEstado(atraccion: Atraccion, nuevoEstado: EstadoAtraccion): void {
    if (!atraccion.id || (atraccion.estado || 'ACTIVO') === nuevoEstado) return;

    const advertencias: string[] = [];
    if (nuevoEstado !== 'ACTIVO') {
      if ((atraccion.ocupacionActiva ?? 0) > 0) {
        advertencias.push(
          `Hay ${atraccion.ocupacionActiva} niño(s) jugando actualmente. Las nuevas ventas e ingresos se bloquearán de inmediato y las sesiones en curso finalizarán normalmente.`
        );
      }
      if (atraccion.tieneOperarioAsignado) {
        advertencias.push(
          'Esta atracción tiene un operario asignado actualmente, quien recibirá una alerta en tiempo real.'
        );
      }
    } else if ((atraccion.reportesAbiertos ?? 0) > 0) {
      advertencias.push(
        `Esta atracción tiene ${atraccion.reportesAbiertos} reporte(s) de daño o novedad abierto(s) sin resolver.`
      );
    }

    if (advertencias.length > 0) {
      this.confirmacionPendiente.set({ atraccion, nuevoEstado, advertencias });
      return;
    }

    this.ejecutarCambioEstado(atraccion, nuevoEstado);
  }

  cancelarCambioEstado(): void {
    this.confirmacionPendiente.set(null);
  }

  confirmarCambioEstado(): void {
    const conf = this.confirmacionPendiente();
    if (!conf) return;
    this.confirmacionPendiente.set(null);
    this.ejecutarCambioEstado(conf.atraccion, conf.nuevoEstado);
  }

  private ejecutarCambioEstado(atraccion: Atraccion, nuevoEstado: EstadoAtraccion): void {
    if (!atraccion.id) return;
    this.cambiandoEstadoId.set(atraccion.id);

    this.atraccionService.cambiarEstado(atraccion.id, nuevoEstado)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cambiandoEstadoId.set(null))
      )
      .subscribe({
        next: actualizada => {
          this.atracciones.update(lista =>
            lista.map(a => a.id === atraccion.id ? {
              ...a,
              estado: actualizada.estado,
              ocupacionActiva: actualizada.ocupacionActiva ?? a.ocupacionActiva,
              tieneOperarioAsignado: actualizada.tieneOperarioAsignado ?? a.tieneOperarioAsignado,
              reportesAbiertos: actualizada.reportesAbiertos ?? a.reportesAbiertos
            } : a)
          );
          if (nuevoEstado === 'ACTIVO') {
            this.notificationService.success(`"${atraccion.nombre}" activada y disponible para la venta.`);
          } else {
            this.notificationService.warn(`"${atraccion.nombre}" pasó a ${this.getEstadoLabel(nuevoEstado)}. Ventas e ingresos bloqueados.`);
          }
        },
        error: err => {
          const msg = err?.error?.detalles || err?.error?.mensaje || `No se pudo cambiar el estado de "${atraccion.nombre}".`;
          this.notificationService.error(msg);
        }
      });
  }

  obtenerImagen(a: Atraccion): string | null {
    return resolverImagenAtraccion(a.nombre, a.imagenUrl);
  }

  loadAtracciones() {
    this.cargando.set(true);
    this.errorCarga.set(null);

    this.atraccionService.getAll(true)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (data && data.length > 0) {
            const colors = ["#0EA5E9", "#F59E0B", "#8B5CF6", "#10B981", "#EF4444", "#F97316", "#2563EB"];
            const lightBgs = ["#E0F2FE", "#FEF3C7", "#EDE9FE", "#D1FAE5", "#FEE2E2", "#FFF7ED", "#DBEAFE"];

            const mapped = data.map((a, i) => {
              const tarifaMinuto = a.tarifaMinuto || a.precio || 10000;
              const duracionMinutosBase = a.duracionMinutosBase || a.duracion || 15;
              const capacidadMaxima = a.capacidadMaxima || a.maxCapacity || 10;
              const caidasLimite = a.caidasLimite || 3;
              const tag = a.tipo === 'EVENTOS_CAIDAS'
                ? `${caidasLimite} caídas · máx ${capacidadMaxima}`
                : `${duracionMinutosBase} min · máx ${capacidadMaxima}`;
              return {
                ...a,
                tarifaMinuto,
                precio: tarifaMinuto,
                duracionMinutosBase,
                duracion: duracionMinutosBase,
                capacidadMaxima,
                maxCapacity: capacidadMaxima,
                caidasLimite,
                color: a.color || colors[i % colors.length],
                lightBg: a.lightBg || lightBgs[i % lightBgs.length],
                tag
              };
            });
            this.atracciones.set(mapped);
            this.cargando.set(false);
            this.cargarTarifasDeAtracciones(mapped);
          } else {
            this.atracciones.set([]);
            this.cargando.set(false);
          }
        },
        error: (err) => {
          this.atracciones.set([]);
          this.cargando.set(false);

          let msg: string;
          if (err?.status === 0) {
            msg = 'No se pudo conectar con el servidor de atracciones. Verifica que el backend esté activo o revisa la conexión.';
          } else if (err?.status === 401 || err?.status === 403) {
            msg = 'No tienes permisos o tu sesión expiró para consultar las atracciones.';
          } else {
            msg = err?.error?.mensaje || 'Ocurrió un error al cargar las atracciones desde el servidor.';
          }

          this.errorCarga.set(msg);
          if (!err?.status || err.status === 0 || err.status >= 500) {
            this.notificationService.error(msg);
          }
        }
      });
  }

  private cargarTarifasDeAtracciones(lista: Atraccion[]): void {
    if (typeof this.tarifaService?.getTarifasByAtraccion !== 'function') return;
    const conId = lista.filter(a => a.id != null);
    if (conId.length === 0) return;

    const peticiones$ = conId.map(a =>
      this.tarifaService!.getTarifasByAtraccion(a.id!).pipe(
        catchError(() => of(null))
      )
    );

    forkJoin(peticiones$)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(resultados => {
        const porAtraccion = new Map<string, NonNullable<typeof resultados[number]>>();
        resultados.forEach((res, idx) => {
          const id = conId[idx]?.id;
          if (res && id != null) {
            porAtraccion.set(String(id), res);
          }
        });

        this.atracciones.update(actuales =>
          actuales.map(a => {
            const tarifario = a.id != null ? porAtraccion.get(String(a.id)) : undefined;
            if (!tarifario) return a;
            const tarifasTiempo = [...(tarifario.bloques || [])]
              .sort((x, y) => x.minutos - y.minutos)
              .map((b, idx) => ({
                id: Number(b.id ?? idx + 1),
                atraccionId: Number(a.id),
                duracionMinutos: b.minutos,
                precio: b.precio,
                activo: b.vigente ?? true,
                vigente: b.vigente ?? true
              }));
            const tarifasEvento = [...(tarifario.eventos || [])]
              .sort((x, y) => x.intentos - y.intentos)
              .map((e, idx) => ({
                id: Number(e.id ?? idx + 1),
                atraccionId: Number(a.id),
                intentos: e.intentos,
                precio: e.precio,
                activo: e.vigente ?? true,
                vigente: e.vigente ?? true
              }));
            return {
              ...a,
              tarifasTiempo,
              tarifasEvento
            };
          })
        );
      });
  }

  openDialog(atraccion?: Atraccion) {
    const dialogRef = this.dialog.open(AtraccionFormComponent, {
      width: '560px',
      panelClass: '!rounded-2xl',
      data: atraccion || null
    });

    dialogRef.afterClosed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(result => {
        if (result) {
          if (atraccion && atraccion.id) {
            this.atracciones.update(list =>
              list.map(a => a.id === atraccion.id ? { ...a, ...result } : a)
            );
          } else {
            this.atracciones.update(list => [
              ...list,
              {
                ...result,
                id: result.id || 'atr-' + Date.now(),
                color: result.color || '#2563EB',
                lightBg: result.lightBg || '#DBEAFE'
              }
            ]);
          }
        }
      });
  }

  deleteAtraccion(atraccion: Atraccion) {
    if (confirm(`¿Estás seguro de eliminar la atracción ${atraccion.nombre}?`)) {
      if (typeof atraccion.id === 'number') {
        this.atraccionService.delete(atraccion.id)
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: () => {
              this.atracciones.update(list =>
                list.map(a => a.id === atraccion.id ? { ...a, estado: 'INACTIVO' as EstadoAtraccion } : a)
              );
              this.notificationService.success(`Atracción ${atraccion.nombre} marcada como inactiva.`);
            },
            error: (err) => {
              const msg = err.error?.mensaje || 'Error al eliminar la atracción en el servidor.';
              this.notificationService.error(msg);
            }
          });
      } else {
        this.atracciones.update(list => list.filter(a => a.id !== atraccion.id));
      }
    }
  }
}
