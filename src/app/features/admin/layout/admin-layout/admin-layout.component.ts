import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  HostListener,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { interval } from 'rxjs';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../../core/services/auth.service';
import {
  AdminNotificacionItem,
  AdminNotificacionesService
} from '../../../../core/services/admin-notificaciones.service';

interface NavItem {
  path: string;
  label: string;
  icon: string;
  badge?: number;
}

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule],
  template: `
<div class="h-full w-full flex bg-slate-50 font-sans overflow-hidden">
  
  <!-- BACKDROP MÓVIL (para cerrar el drawer en pantallas pequeñas) -->
  @if (sidebarOpenMobile()) {
    <div (click)="closeMobileSidebar()"
      class="no-print fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-40 md:hidden transition-opacity">
    </div>
  }

  <!-- SIDEBAR: Altura fija a pantalla (h-full), footer siempre anclado abajo sin scroll -->
  <aside
    class="no-print bg-slate-900 flex flex-col shrink-0 transition-all duration-200 overflow-hidden h-full border-r border-slate-800
           fixed md:static inset-y-0 left-0 z-50 md:z-auto"
    [ngClass]="{
      'translate-x-0': sidebarOpenMobile(),
      '-translate-x-full md:translate-x-0': !sidebarOpenMobile(),
      'w-64 md:w-60': sidebarOpenDesktop(),
      'w-64 md:w-16': !sidebarOpenDesktop()
    }">
    
    <!-- Header del Sidebar con Branding -->
    <div class="h-14 flex items-center justify-between md:justify-start px-4 border-b border-slate-700/50 gap-3 shrink-0">
      <div class="flex items-center gap-3 min-w-0">
        <div class="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shrink-0 shadow-sm">
          <svg class="w-4 h-4 text-white fill-current" viewBox="0 0 24 24">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
          </svg>
        </div>
        <!-- En móvil siempre se ve el texto; en escritorio depende de sidebarOpenDesktop -->
        <div class="min-w-0" [ngClass]="{ 'md:hidden': !sidebarOpenDesktop() }">
          <p class="text-white text-xs font-bold leading-tight truncate">Territorio de Niños</p>
          <p class="text-slate-400 text-[10px] truncate">Administrador</p>
        </div>
      </div>

      <!-- Botón cerrar solo visible en móviles dentro del drawer -->
      <button (click)="closeMobileSidebar()" class="md:hidden text-slate-400 hover:text-white p-1 cursor-pointer">
        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/>
        </svg>
      </button>
    </div>

    <!-- Navegación Principal (Scroll interno si la pantalla es muy baja) -->
    <nav class="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
      @for (item of navItems; track item.path) {
        <a [routerLink]="item.path"
           [title]="item.label"
           (click)="closeMobileSidebar()"
           routerLinkActive="bg-blue-600 !text-white shadow-sm"
           [routerLinkActiveOptions]="{ exact: item.path === '/admin/dashboard' }"
           class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition cursor-pointer text-slate-400 hover:bg-slate-800 hover:text-slate-200"
           [ngClass]="{ 'md:justify-center md:px-0': !sidebarOpenDesktop() }">
          
          <!-- Iconos -->
          @if (item.icon === 'dashboard') {
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"/>
            </svg>
          } @else if (item.icon === 'users') {
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"/>
            </svg>
          } @else if (item.icon === 'attractions') {
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"/>
            </svg>
          } @else if (item.icon === 'assignments') {
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4"/>
            </svg>
          } @else if (item.icon === 'reports') {
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>
            </svg>
          } @else if (item.icon === 'shifts') {
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          } @else if (item.icon === 'audit') {
            <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
            </svg>
          }

          <span class="text-sm font-medium truncate" [ngClass]="{ 'md:hidden': !sidebarOpenDesktop() }">
            {{ item.label }}
          </span>

          @if (item.badge) {
            <span class="ml-auto bg-red-500 text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center shrink-0"
                  [ngClass]="{ 'md:hidden': !sidebarOpenDesktop() }">
              {{ item.badge }}
            </span>
          }
        </a>
      }
    </nav>

    <!-- Footer del Sidebar: SIEMPRE visible en la parte inferior de la pantalla -->
    <div class="p-2 border-t border-slate-700/50 space-y-0.5 shrink-0 bg-slate-900">
      <a routerLink="/admin/configuracion"
         title="Configuración"
         (click)="closeMobileSidebar()"
         routerLinkActive="bg-blue-600 !text-white"
         class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:bg-slate-800 hover:text-slate-200 transition cursor-pointer"
         [ngClass]="{ 'md:justify-center md:px-0': !sidebarOpenDesktop() }">
        <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/>
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
        </svg>
        <span class="text-sm font-medium" [ngClass]="{ 'md:hidden': !sidebarOpenDesktop() }">
          Configuración
        </span>
      </a>

      <button (click)="logout()"
        title="Cerrar sesión"
        class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-slate-400 hover:bg-red-950/40 hover:text-red-400 transition cursor-pointer"
        [ngClass]="{ 'md:justify-center md:px-0': !sidebarOpenDesktop() }">
        <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"/>
        </svg>
        <span class="text-sm font-medium" [ngClass]="{ 'md:hidden': !sidebarOpenDesktop() }">
          Cerrar sesión
        </span>
      </button>
    </div>
  </aside>

  <!-- CONTENIDO PRINCIPAL: Altura 100% con scroll independiente en main -->
  <div class="flex-1 flex flex-col h-full min-w-0 overflow-hidden w-full">
    <!-- Header Superior Adaptable -->
    <header class="no-print h-14 bg-white border-b border-slate-200 flex items-center px-4 sm:px-6 md:px-8 gap-3 shrink-0 shadow-xs z-10">
      <!-- Botón menú hamburguesa -->
      <button (click)="toggleSidebar()" class="text-slate-500 hover:text-slate-700 transition p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer">
        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/>
        </svg>
      </button>
      
      <h1 class="text-sm sm:text-base font-bold text-slate-800 flex-1 truncate">{{ currentTitle() }}</h1>
      
      <!-- Campana de Notificaciones -->
      <div #notificacionesContainer class="relative">
        <button
          type="button"
          (click)="toggleNotificaciones()"
          [attr.aria-expanded]="mostrarNotificaciones()"
          aria-controls="admin-notificaciones-popover"
          [attr.aria-label]="hasUnreadNotifications() ? ('Notificaciones (' + totalNoLeidas() + ' sin leer)') : 'Notificaciones'"
          title="Notificaciones"
          class="relative text-slate-500 hover:text-slate-700 transition p-1.5 cursor-pointer rounded-lg hover:bg-slate-100">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
          </svg>
          @if (hasUnreadNotifications()) {
            <span class="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 bg-red-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center tabular-nums">
              {{ totalNoLeidas() > 9 ? '9+' : totalNoLeidas() }}
            </span>
          }
        </button>

        @if (mostrarNotificaciones()) {
          <div
            id="admin-notificaciones-popover"
            role="region"
            aria-label="Centro de notificaciones"
            class="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-xl border border-slate-200 z-50 overflow-hidden overscroll-contain">
            <div class="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100 bg-slate-50/70">
              <div class="flex items-center gap-2">
                <span class="text-xs font-bold text-slate-800 uppercase tracking-wider">Notificaciones</span>
                @if (hasUnreadNotifications()) {
                  <span class="px-1.5 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold tabular-nums">
                    {{ totalNoLeidas() }} nueva(s)
                  </span>
                }
              </div>
              <div class="flex items-center gap-2.5">
                <button
                  type="button"
                  (click)="refrescarNotificaciones()"
                  class="text-[11px] text-slate-500 hover:text-slate-800 font-medium cursor-pointer">
                  Actualizar
                </button>
                @if (hasUnreadNotifications()) {
                  <button
                    type="button"
                    (click)="marcarLeidas()"
                    class="text-[11px] text-blue-600 hover:text-blue-700 font-semibold cursor-pointer">
                    Marcar leídas
                  </button>
                }
              </div>
            </div>

            <!-- Filtros rápidos -->
            <div class="flex items-center gap-1.5 px-3 py-2 border-b border-slate-100 text-[11px]">
              <button
                type="button"
                (click)="filtroNotificaciones.set('TODAS')"
                [class]="filtroNotificaciones() === 'TODAS' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
                class="px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer tabular-nums">
                Todas ({{ notificacionesService.notificaciones().length }})
              </button>
              <button
                type="button"
                (click)="filtroNotificaciones.set('NOVEDAD')"
                [class]="filtroNotificaciones() === 'NOVEDAD' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
                class="px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer tabular-nums">
                Novedades ({{ notificacionesService.totalNovedades() }})
              </button>
              <button
                type="button"
                (click)="filtroNotificaciones.set('ALQUILER')"
                [class]="filtroNotificaciones() === 'ALQUILER' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
                class="px-2.5 py-1 rounded-lg font-semibold transition cursor-pointer tabular-nums">
                Fiestas ({{ notificacionesService.totalAlquileres() }})
              </button>
            </div>

            <!-- Cuerpo de notificaciones -->
            <div class="max-h-96 overflow-y-auto overscroll-contain divide-y divide-slate-100">
              @if (notificacionesService.cargando() && notificacionesService.notificaciones().length === 0) {
                <div class="px-4 py-8 text-center text-xs text-slate-500">
                  Cargando notificaciones…
                </div>
              } @else if (notificacionesService.error() && notificacionesService.notificaciones().length === 0) {
                <div class="px-4 py-6 text-center space-y-2">
                  <p class="text-xs text-red-600 font-medium">{{ notificacionesService.error() }}</p>
                  <button
                    type="button"
                    (click)="refrescarNotificaciones()"
                    class="px-3 py-1.5 rounded-lg bg-slate-800 text-white text-xs font-semibold cursor-pointer">
                    Reintentar
                  </button>
                </div>
              } @else {
                @for (item of notificacionesFiltradas(); track item.id) {
                  <button
                    type="button"
                    (click)="abrirNotificacion(item)"
                    [class.bg-blue-50/40]="!notificacionesService.esLeida(item.id)"
                    class="w-full text-left px-4 py-3 hover:bg-slate-50 transition flex items-start gap-3 cursor-pointer">
                    <span
                      [class]="item.tipo === 'NOVEDAD'
                        ? (item.urgente ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700')
                        : (item.tipo === 'COTIZACION_FIESTA' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700')"
                      class="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                      aria-hidden="true">
                      @if (item.tipo === 'NOVEDAD') {
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                        </svg>
                      } @else {
                        <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
                        </svg>
                      }
                    </span>
                    <div class="min-w-0 flex-1">
                      <div class="flex items-center justify-between gap-2">
                        <span
                          [class]="item.tipo === 'NOVEDAD'
                            ? (item.urgente ? 'text-red-700 bg-red-50' : 'text-amber-800 bg-amber-50')
                            : (item.tipo === 'COTIZACION_FIESTA' ? 'text-purple-700 bg-purple-50' : 'text-blue-700 bg-blue-50')"
                          class="px-1.5 py-0.5 rounded text-[10px] font-bold truncate">
                          {{ item.etiqueta }}
                        </span>
                        @if (!notificacionesService.esLeida(item.id)) {
                          <span class="w-2 h-2 rounded-full bg-blue-600 shrink-0" title="Sin leer"></span>
                        }
                      </div>
                      <p class="text-xs font-bold text-slate-800 truncate mt-1">{{ item.titulo }}</p>
                      <p class="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{{ item.detalle }}</p>
                    </div>
                  </button>
                } @empty {
                  <div class="px-4 py-8 text-center text-xs text-slate-500">
                    <svg class="w-8 h-8 text-slate-300 mx-auto mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
                    </svg>
                    No hay novedades ni reservas pendientes
                  </div>
                }
              }
            </div>

            <!-- Accesos directos -->
            <div class="px-3 py-2 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                (click)="irANovedades()"
                class="font-semibold text-slate-700 hover:text-blue-600 cursor-pointer">
                Ver novedades
              </button>
              <button
                type="button"
                (click)="irAReservasFiestas()"
                class="font-semibold text-slate-700 hover:text-blue-600 cursor-pointer">
                Ver reservas fiestas
              </button>
            </div>
          </div>
        }
      </div>

      <!-- Badge de Perfil Admin -->
      <div class="flex items-center gap-2 pl-2 border-l border-slate-100">
        <div class="w-8 h-8 bg-violet-100 text-violet-700 font-bold text-xs rounded-full flex items-center justify-center shrink-0">
          {{ authService.currentUserInitials() }}
        </div>
        <span class="text-sm font-semibold text-slate-700 hidden sm:inline">{{ authService.currentUserName() }}</span>
      </div>
    </header>

    <!-- Contenedor con Scroll Independiente y Ancho Fluido Completo -->
    <main class="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8 bg-slate-50 w-full">
      <router-outlet></router-outlet>
    </main>
  </div>
</div>
  `,
  styles: [`
    :host {
      display: block;
      height: 100%;
      width: 100%;
      overflow: hidden;
    }
  `]
})
export class AdminLayoutComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly notificacionesService = inject(AdminNotificacionesService);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  @ViewChild('notificacionesContainer') notificacionesContainer?: ElementRef<HTMLElement>;

  // En escritorio controla colapso (w-60 vs w-16). En móvil el drawer flotante
  sidebarOpenDesktop = signal(true);
  sidebarOpenMobile = signal(false);
  mostrarNotificaciones = signal(false);
  filtroNotificaciones = signal<'TODAS' | 'NOVEDAD' | 'ALQUILER'>('TODAS');

  readonly hasUnreadNotifications = this.notificacionesService.hasUnread;
  readonly totalNoLeidas = this.notificacionesService.totalNoLeidas;

  readonly notificacionesFiltradas = computed(() => {
    const filtro = this.filtroNotificaciones();
    const lista = this.notificacionesService.notificaciones();
    if (filtro === 'NOVEDAD') {
      return lista.filter((n) => n.tipo === 'NOVEDAD');
    }
    if (filtro === 'ALQUILER') {
      return lista.filter((n) => n.tipo === 'RESERVA_FIESTA' || n.tipo === 'COTIZACION_FIESTA');
    }
    return lista;
  });

  currentUrl = signal(this.router.url);

  navItems: NavItem[] = [
    { path: '/admin/dashboard', label: 'Dashboard', icon: 'dashboard' },
    { path: '/admin/colaboradores', label: 'Usuarios', icon: 'users' },
    { path: '/admin/atracciones', label: 'Atracciones', icon: 'attractions' },
    { path: '/admin/asignaciones', label: 'Asignaciones', icon: 'assignments' },
    { path: '/admin/reportes', label: 'Reportes de Ventas', icon: 'reports' },
    { path: '/admin/turnos', label: 'Historial de Turnos', icon: 'shifts' },
    { path: '/admin/auditoria', label: 'Auditoría', icon: 'audit' }
  ];

  currentTitle = computed(() => {
    const url = this.currentUrl();
    if (url.includes('/admin/colaboradores') || url.includes('/admin/usuarios')) return 'Usuarios';
    if (url.includes('/admin/atracciones')) return 'Atracciones';
    if (url.includes('/admin/asignaciones')) return 'Asignaciones de Operarios';
    if (url.includes('/admin/reportes')) return 'Reportes de Ventas';
    if (url.includes('/admin/turnos')) return 'Historial de Turnos';
    if (url.includes('/admin/auditoria') || url.includes('/admin/novedades')) return 'Auditoría';
    if (url.includes('/admin/configuracion')) return 'Configuración';
    return 'Dashboard';
  });

  constructor() {
    this.router.events.pipe(
      filter((event): event is NavigationEnd => event instanceof NavigationEnd),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe((event: NavigationEnd) => {
      this.currentUrl.set(event.urlAfterRedirects || event.url);
      // Cerrar drawer móvil al navegar
      this.sidebarOpenMobile.set(false);
    });
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.notificacionesService.cargar();
    }

    interval(60_000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        if ((typeof document === 'undefined' || !document.hidden) && this.authService.isAuthenticated()) {
          this.notificacionesService.cargar();
        }
      });
  }

  @HostListener('document:visibilitychange')
  onVisibilityChange(): void {
    if (typeof document !== 'undefined' && !document.hidden && this.authService.isAuthenticated()) {
      this.notificacionesService.cargar();
    }
  }

  toggleSidebar() {
    if (window.innerWidth < 768) {
      this.sidebarOpenMobile.update(v => !v);
    } else {
      this.sidebarOpenDesktop.update(v => !v);
    }
  }

  closeMobileSidebar() {
    this.sidebarOpenMobile.set(false);
  }

  toggleNotificaciones() {
    const abrir = !this.mostrarNotificaciones();
    this.mostrarNotificaciones.set(abrir);
    if (abrir) {
      this.notificacionesService.cargar();
    }
  }

  refrescarNotificaciones() {
    this.notificacionesService.cargar();
  }

  marcarLeidas() {
    this.notificacionesService.marcarTodasLeidas();
  }

  abrirNotificacion(item: AdminNotificacionItem) {
    this.notificacionesService.marcarLeida(item.id);
    this.mostrarNotificaciones.set(false);
    this.router.navigate(item.ruta, { queryParams: item.queryParams });
  }

  irANovedades() {
    this.mostrarNotificaciones.set(false);
    this.router.navigate(['/admin/auditoria'], { queryParams: { tab: 'novedades' } });
  }

  irAReservasFiestas() {
    this.mostrarNotificaciones.set(false);
    this.router.navigate(['/admin/configuracion'], { queryParams: { tab: 'tienda', subtab: 'reservas' } });
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent) {
    if (!this.mostrarNotificaciones()) return;
    const host = this.notificacionesContainer?.nativeElement;
    if (host && event.target instanceof Node && !host.contains(event.target)) {
      this.mostrarNotificaciones.set(false);
    }
  }

  @HostListener('window:keydown.escape')
  onEscape() {
    if (this.mostrarNotificaciones()) {
      this.mostrarNotificaciones.set(false);
    }
  }

  logout() {
    this.authService.logout();
  }
}
