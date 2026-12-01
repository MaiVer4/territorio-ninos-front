import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AdminDashboardComponent } from './dashboard.component';
import { AtraccionService } from '../../../../core/services/atraccion.service';
import { AsignacionService } from '../../../../core/services/asignacion.service';
import { ReporteService } from '../../../../core/services/reporte.service';
import { WebSocketService } from '../../../../core/services/websocket.service';
import { of } from 'rxjs';
import { Atraccion } from '../../../../core/models/atraccion.model';
import { AsignacionOperario } from '../../../../core/models/asignacion.model';

describe('AdminDashboardComponent', () => {
  let component: AdminDashboardComponent;
  let fixture: ComponentFixture<AdminDashboardComponent>;

  const mockAtracciones: Atraccion[] = [
    {
      id: 1,
      nombre: 'Piscina Grande',
      tipo: 'TEMPORIZADA',
      tarifaMinuto: 1000,
      capacidadMaxima: 20,
      duracionMinutosBase: 30,
      ocupacionActiva: 10,
      estado: 'ACTIVO'
    }
  ];

  const mockAsignaciones: AsignacionOperario[] = [
    {
      id: 50,
      atraccionId: 1,
      operarioId: 7,
      operarioNombre: 'María Torres',
      activo: true
    }
  ];

  let atraccionServiceSpy: { getAll: ReturnType<typeof vi.fn> };
  let asignacionServiceSpy: { getActiveAssignments: ReturnType<typeof vi.fn> };
  let wsService: WebSocketService;

  beforeEach(() => {
    atraccionServiceSpy = { getAll: vi.fn().mockReturnValue(of(mockAtracciones)) };
    asignacionServiceSpy = { getActiveAssignments: vi.fn().mockReturnValue(of(mockAsignaciones)) };

    TestBed.configureTestingModule({
      imports: [AdminDashboardComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: AtraccionService, useValue: atraccionServiceSpy },
        { provide: AsignacionService, useValue: asignacionServiceSpy },
        WebSocketService
      ]
    });

    wsService = TestBed.inject(WebSocketService);
    fixture = TestBed.createComponent(AdminDashboardComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create and load active attractions with assigned operator', () => {
    expect(component).toBeTruthy();
    expect(component.atraccionesDb().length).toBe(1);
    expect(component.atraccionesDb()[0].operarioAsignado).toBe('María Torres');
  });

  it('should calculate occupancy percentage and colors according to thresholds (HU-11)', () => {
    const a = component.atraccionesDb()[0];
    expect(component.getOccupancyPct(a)).toBe(50); // 10/20 = 50%
    expect(component.getProgressColor(50)).toBe('bg-emerald-500'); // <70%

    expect(component.getProgressColor(85)).toBe('bg-amber-500'); // 70-99%
    expect(component.getStatusLabel(85)).toBe('Alta ocupación');

    expect(component.getProgressColor(100)).toBe('bg-rose-500'); // 100%
    expect(component.getStatusLabel(100)).toBe('Lleno (100%)');
  });

  it('should react to WebSocket live occupancy events (HU-11 realtime)', () => {
    wsService.emitOccupancyEvent({
      atraccionId: 1,
      ninosActivos: 20,
      operarioNombre: 'María Torres'
    });

    const updated = component.atraccionesDb()[0];
    expect(updated.ninosActivos).toBe(20);
    expect(component.getOccupancyPct(updated)).toBe(100);
    expect(component.getProgressColor(100)).toBe('bg-rose-500');
  });

  it('should populate monthly evolution and ticket count from ReporteService endpoints without hardcoded weights', () => {
    const reporteService = TestBed.inject(ReporteService);
    vi.spyOn(reporteService, 'obtenerDatosGraficos').mockReturnValue(
      of({
        ventasPorHora: [{ hora: '10:00', ventasCop: 90000, afluencia: 7 }],
        evolucionSemanal: [],
        distribucionMetodosPago: [],
        evolucionMensual: [
          { etiquetaSemana: 'Sem 1', ingresosCop: 100000, afluencia: 0 },
          { etiquetaSemana: 'Sem 2', ingresosCop: 150000, afluencia: 0 },
          { etiquetaSemana: 'Sem 3', ingresosCop: 200000, afluencia: 0 },
          { etiquetaSemana: 'Sem 4', ingresosCop: 50000, afluencia: 0 }
        ]
      })
    );
    vi.spyOn(reporteService, 'obtenerRotacionAtracciones').mockReturnValue(of([]));
    vi.spyOn(reporteService, 'consultarTurnosConciliacion').mockReturnValue(
      of([
        {
          id: 1,
          idUsuario: 10,
          cajero: 'Ana',
          rol: 'TAQUILLERO',
          apertura: '2026-11-23T08:00:00',
          base: 50000,
          efectivo: 90000,
          electronico: 0,
          ventas: 90000,
          esperado: 140000,
          fisico: 140000,
          diferencia: 0,
          tieneDescuadre: false,
          tiquetes: 7,
          activo: true
        }
      ])
    );

    const chartMock = {
      data: { labels: [] as string[], datasets: [{ data: [] as number[] }] },
      options: { scales: { y: { max: 0 } } },
      update: vi.fn(),
      destroy: vi.fn()
    };
    (component as unknown as { salesChart: typeof chartMock }).salesChart = chartMock;

    component.loadDashboardMetrics('month');

    expect(component.activeShifts()[0].tiquetes).toBe(7);
    expect(chartMock.data.labels).toEqual(['Sem 1', 'Sem 2', 'Sem 3', 'Sem 4']);
    expect(chartMock.data.datasets[0].data).toEqual([100000, 150000, 200000, 50000]);
  });
});
