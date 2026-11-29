import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AdminNotificacionesService } from './admin-notificaciones.service';
import { ReporteAtraccionService } from './reporte-atraccion.service';
import { AlquilerAdminService } from './alquiler-admin.service';
import { ReporteAtraccion } from '../models/reporte-atraccion.model';
import { ReservaAlquilerResponse } from '../models/tienda.model';

describe('AdminNotificacionesService', () => {
  let service: AdminNotificacionesService;
  let reporteSpy: { listar: ReturnType<typeof vi.fn> };
  let alquilerSpy: { listarReservas: ReturnType<typeof vi.fn> };

  const mockReportes: ReporteAtraccion[] = [
    {
      id: 1,
      atraccionId: 10,
      atraccionNombre: 'Toro Mecánico',
      usuarioReportaId: 2,
      usuarioReportaNombre: 'Laura Operaria',
      tipoReporte: 'DANO',
      severidad: 'CRITICA',
      descripcion: 'Falla en colchón perimetral',
      estado: 'ABIERTO',
      atraccionDesactivada: true,
      fechaReporte: '2026-11-29T10:00:00'
    },
    {
      id: 2,
      atraccionId: 11,
      atraccionNombre: 'Castillo Mickey',
      usuarioReportaId: 3,
      usuarioReportaNombre: 'Juan',
      tipoReporte: 'MANTENIMIENTO_PREVENTIVO',
      severidad: 'BAJA',
      descripcion: 'Limpieza completada',
      estado: 'RESUELTO',
      atraccionDesactivada: false,
      fechaReporte: '2026-11-29T11:00:00'
    }
  ];

  const mockReservas: ReservaAlquilerResponse[] = [
    {
      id: 20,
      codigoReserva: 'ALQ-20261129-A1B2',
      nombreCliente: 'María Gómez',
      documentoCliente: '1094000111',
      telefonoCliente: '3101112233',
      correoCliente: 'maria@ejemplo.com',
      fechaEvento: '2026-12-05',
      horaInicio: '14:00',
      horasAdicionales: 0,
      municipio: 'Salento',
      direccionEvento: 'Finca La Palma',
      modalidadPago: 'POR_COTIZAR',
      porcentajeAnticipo: 50,
      totalEstimado: 0,
      montoPagado: 0,
      saldoPendiente: 0,
      requiereCotizacionTransporte: true,
      requiereCotizacionItems: true,
      estado: 'PENDIENTE',
      fechaCreacion: '2026-11-29T12:00:00',
      items: [
        {
          id: 1,
          paqueteId: 5,
          nombrePaquete: 'Jumping',
          cantidad: 1,
          precioUnitario: null,
          subtotal: 0,
          bajoCotizacion: true
        }
      ]
    },
    {
      id: 21,
      codigoReserva: 'ALQ-20261129-C3D4',
      nombreCliente: 'Carlos Ruiz',
      documentoCliente: '1094000222',
      telefonoCliente: '3104445566',
      correoCliente: 'carlos@ejemplo.com',
      fechaEvento: '2026-12-08',
      horaInicio: '15:00',
      horasAdicionales: 0,
      municipio: 'Armenia',
      direccionEvento: 'Conjunto Nogales',
      modalidadPago: 'ANTICIPO',
      porcentajeAnticipo: 50,
      totalEstimado: 400000,
      montoPagado: 200000,
      saldoPendiente: 200000,
      requiereCotizacionTransporte: false,
      requiereCotizacionItems: false,
      estado: 'PENDIENTE',
      fechaCreacion: '2026-11-29T09:00:00',
      items: [
        {
          id: 2,
          paqueteId: 3,
          nombrePaquete: 'Inflable Mario Bros',
          cantidad: 1,
          precioUnitario: 400000,
          subtotal: 400000,
          bajoCotizacion: false
        }
      ]
    }
  ];

  beforeEach(() => {
    localStorage.clear();
    reporteSpy = { listar: vi.fn().mockReturnValue(of(mockReportes)) };
    alquilerSpy = { listarReservas: vi.fn().mockReturnValue(of(mockReservas)) };

    TestBed.configureTestingModule({
      providers: [
        AdminNotificacionesService,
        { provide: ReporteAtraccionService, useValue: reporteSpy },
        { provide: AlquilerAdminService, useValue: alquilerSpy }
      ]
    });

    service = TestBed.inject(AdminNotificacionesService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('debe combinar novedades abiertas y reservas/cotizaciones pendientes ordenadas por fecha descendente', () => {
    service.cargar();

    const lista = service.notificaciones();
    expect(lista.length).toBe(3); // excluye el reporte RESUELTO
    expect(lista[0].tipo).toBe('COTIZACION_FIESTA');
    expect(lista[0].titulo).toContain('ALQ-20261129-A1B2');
    expect(lista[0].ruta).toEqual(['/admin/configuracion']);
    expect(lista[0].queryParams).toEqual({ tab: 'tienda', subtab: 'reservas' });

    expect(lista[1].tipo).toBe('NOVEDAD');
    expect(lista[1].urgente).toBe(true);
    expect(lista[1].etiqueta).toContain('Fuera de servicio');
    expect(lista[1].ruta).toEqual(['/admin/auditoria']);
    expect(lista[1].queryParams).toEqual({ tab: 'novedades' });

    expect(lista[2].tipo).toBe('RESERVA_FIESTA');
    expect(lista[2].etiqueta).toBe('Reserva anticipo');
    expect(service.totalNoLeidas()).toBe(3);
    expect(service.totalNovedades()).toBe(1);
    expect(service.totalAlquileres()).toBe(2);
  });

  it('debe persistir notificaciones leídas individualmente y al marcar todas', () => {
    service.cargar();
    const primero = service.notificaciones()[0];

    service.marcarLeida(primero.id);
    expect(service.esLeida(primero.id)).toBe(true);
    expect(service.totalNoLeidas()).toBe(2);

    service.marcarTodasLeidas();
    expect(service.totalNoLeidas()).toBe(0);
    expect(service.hasUnread()).toBe(false);

    const stored = JSON.parse(localStorage.getItem('tdn_admin_notificaciones_leidas') || '[]');
    expect(stored.length).toBe(3);
  });

  it('debe conservar datos de la otra fuente cuando uno de los endpoints falla', () => {
    reporteSpy.listar.mockReturnValue(throwError(() => new Error('500')));
    service.cargar();

    expect(service.notificaciones().length).toBe(2);
    expect(service.error()).toContain('novedades');
  });
});
