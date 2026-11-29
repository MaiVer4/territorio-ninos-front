import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { of } from 'rxjs';
import { AdminLayoutComponent } from './admin-layout.component';
import { AuthService } from '../../../../core/services/auth.service';
import { ReporteAtraccionService } from '../../../../core/services/reporte-atraccion.service';
import { AlquilerAdminService } from '../../../../core/services/alquiler-admin.service';

describe('AdminLayoutComponent', () => {
  let component: AdminLayoutComponent;
  let fixture: ComponentFixture<AdminLayoutComponent>;
  let router: Router;

  const mockReportes = [
    {
      id: 7,
      atraccionId: 1,
      atraccionNombre: 'Toro Mecánico',
      usuarioReportaId: 2,
      usuarioReportaNombre: 'Laura',
      tipoReporte: 'DANO',
      severidad: 'ALTA',
      descripcion: 'Sensor suelto',
      estado: 'ABIERTO',
      atraccionDesactivada: false,
      fechaReporte: '2026-11-29T11:00:00'
    }
  ];

  const mockReservas = [
    {
      id: 12,
      codigoReserva: 'ALQ-20261129-XYZ1',
      nombreCliente: 'Ana Pérez',
      documentoCliente: '1094111222',
      telefonoCliente: '3001112233',
      correoCliente: 'ana@ejemplo.com',
      fechaEvento: '2026-12-10',
      horaInicio: '14:00',
      horasAdicionales: 0,
      municipio: 'Armenia',
      direccionEvento: 'La Castellana',
      modalidadPago: 'POR_COTIZAR',
      porcentajeAnticipo: 50,
      totalEstimado: 0,
      montoPagado: 0,
      saldoPendiente: 0,
      requiereCotizacionTransporte: false,
      requiereCotizacionItems: true,
      estado: 'PENDIENTE',
      fechaCreacion: '2026-11-29T12:00:00',
      items: []
    }
  ];

  beforeEach(async () => {
    localStorage.clear();

    await TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => true,
            currentUserInitials: () => 'AD',
            currentUserName: () => 'Admin Demo',
            logout: vi.fn()
          }
        },
        {
          provide: ReporteAtraccionService,
          useValue: { listar: vi.fn().mockReturnValue(of(mockReportes)) }
        },
        {
          provide: AlquilerAdminService,
          useValue: { listarReservas: vi.fn().mockReturnValue(of(mockReservas)) }
        }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(AdminLayoutComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should create and load real admin notifications with unread badge', () => {
    expect(component).toBeTruthy();
    expect(component.totalNoLeidas()).toBe(2);
    expect(component.hasUnreadNotifications()).toBe(true);
  });

  it('should filter notifications and navigate when opening an item', () => {
    component.toggleNotificaciones();
    expect(component.mostrarNotificaciones()).toBe(true);

    component.filtroNotificaciones.set('NOVEDAD');
    expect(component.notificacionesFiltradas().length).toBe(1);
    expect(component.notificacionesFiltradas()[0].titulo).toBe('Toro Mecánico');

    const item = component.notificacionesFiltradas()[0];
    component.abrirNotificacion(item);
    expect(component.mostrarNotificaciones()).toBe(false);
    expect(component.totalNoLeidas()).toBe(1);
    expect(router.navigate).toHaveBeenCalledWith(['/admin/auditoria'], {
      queryParams: { tab: 'novedades' }
    });
  });

  it('should mark all notifications as read', () => {
    component.marcarLeidas();
    expect(component.totalNoLeidas()).toBe(0);
    expect(component.hasUnreadNotifications()).toBe(false);
  });
});
