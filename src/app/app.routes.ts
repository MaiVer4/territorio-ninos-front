import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/pages/login/login.component').then(m => m.LoginComponent)
  },
  {
    path: 'forgot-password',
    loadComponent: () => import('./features/auth/pages/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'reset-password',
    loadComponent: () => import('./features/auth/pages/reset-password/reset-password.component').then(m => m.ResetPasswordComponent)
  },
  {
    path: 'unauthorized',
    loadComponent: () => import('./features/auth/pages/unauthorized/unauthorized.component').then(m => m.UnauthorizedComponent)
  },
  {
    path: 'taquilla/apertura',
    canActivate: [authGuard],
    data: { roles: ['TAQUILLERO', 'ADMINISTRADOR'] },
    loadComponent: () => import('./features/taquilla/pages/apertura/apertura.component').then(m => m.AperturaComponent)
  },
  {
    path: 'taquilla/pos',
    canActivate: [authGuard],
    data: { roles: ['TAQUILLERO', 'ADMINISTRADOR'] },
    loadComponent: () => import('./features/taquilla/pages/pos/pos.component').then(m => m.TaquillaPosComponent)
  },
  {
    path: 'taquilla/consulta',
    canActivate: [authGuard],
    data: { roles: ['TAQUILLERO', 'ADMINISTRADOR'] },
    loadComponent: () => import('./features/taquilla/components/consulta-tickets/consulta-tickets.component').then(m => m.ConsultaTicketsComponent)
  },
  {
    path: 'operario/seleccion',
    canActivate: [authGuard],
    data: { roles: ['OPERARIO', 'COORDINADOR', 'ADMINISTRADOR'] },
    loadComponent: () => import('./features/operario/pages/seleccion/seleccion.component').then(m => m.OperarioSeleccionComponent)
  },
  {
    path: 'coordinador',
    canActivate: [authGuard],
    data: { roles: ['COORDINADOR', 'ADMINISTRADOR'] },
    loadComponent: () => import('./features/coordinador/pages/panel/coordinador-panel.component').then(m => m.CoordinadorPanelComponent)
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    data: { roles: ['ADMINISTRADOR'] },
    loadComponent: () => import('./features/admin/layout/admin-layout/admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/admin/pages/dashboard/dashboard.component').then(m => m.AdminDashboardComponent)
      },
      {
        path: 'atracciones',
        loadComponent: () => import('./features/admin/pages/atracciones/atracciones.component').then(m => m.AtraccionesComponent)
      },
      {
        path: 'asignaciones',
        loadComponent: () => import('./features/admin/pages/asignaciones/asignaciones.component').then(m => m.AsignacionesComponent)
      },
      {
        path: 'colaboradores',
        loadComponent: () => import('./features/admin/pages/colaboradores/colaboradores.component').then(m => m.ColaboradoresComponent)
      },
      {
        path: 'usuarios',
        redirectTo: 'colaboradores',
        pathMatch: 'full'
      },
      {
        path: 'reportes',
        loadComponent: () => import('./features/admin/pages/reportes/reportes.component').then(m => m.ReportesComponent)
      },
      {
        path: 'turnos',
        loadComponent: () => import('./features/admin/pages/turnos/turnos.component').then(m => m.TurnosComponent)
      },
      {
        path: 'auditoria',
        loadComponent: () => import('./features/admin/pages/auditoria/auditoria.component').then(m => m.AuditoriaComponent)
      },
      {
        path: 'novedades',
        redirectTo: () => {
          const router = inject(Router);
          return router.createUrlTree(['/admin/auditoria'], { queryParams: { tab: 'novedades' } });
        }
      },
      {
        path: 'configuracion',
        loadComponent: () => import('./features/admin/pages/configuracion/configuracion.component').then(m => m.ConfiguracionComponent)
      },
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full'
      }
    ]
  },
  {
    path: 'tienda/mis-boletos',
    redirectTo: 'mis-boletos',
    pathMatch: 'full'
  },
  {
    path: '',
    loadComponent: () => import('./features/tienda/pages/landing/tienda-landing.component').then(m => m.TiendaLandingComponent)
  },
  {
    path: 'tienda',
    redirectTo: '',
    pathMatch: 'full'
  },
  {
    path: 'mis-boletos',
    loadComponent: () => import('./features/tienda/pages/mis-boletos/mis-boletos.component').then(m => m.MisBoletosComponent)
  },
  {
    path: '**',
    redirectTo: ''
  }
];
