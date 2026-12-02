import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TiendaAlquilerFiestasComponent } from './tienda-alquiler-fiestas.component';
import { PaqueteAlquiler, TiendaConfigPublica } from '../../../../core/models/tienda.model';

describe('TiendaAlquilerFiestasComponent', () => {
  let component: TiendaAlquilerFiestasComponent;
  let fixture: ComponentFixture<TiendaAlquilerFiestasComponent>;

  const mockConfig: TiendaConfigPublica = {
    nombreComercial: 'Territorio de Niños',
    eslogan: 'Inflamos tu Diversión',
    direccion: 'Frente al Estadio Centenario',
    ciudad: 'Armenia, Quindío',
    telefono: '+57 318 822 3667',
    horarioAtencion: 'Lunes a Domingo · 2:00 PM a 9:00 PM',
    instagramHandle: '@_territorio.de.ninos_',
    facebookHandle: 'territorio.de.ninos_',
    googleMapsUrl: 'https://maps.google.com/?q=Estadio+Centenario+Armenia+Quindio',
    promoMiercolesActiva: true,
    promoMiercolesTitulo: 'Miércoles 2x1',
    promoMiercolesDetalle: 'Punto físico',
    porcentajeAnticipoAlquiler: 50
  };

  const mockPaquetes: PaqueteAlquiler[] = [
    {
      id: 1,
      codigo: 'toro-mecanico',
      nombre: 'Toro Mecánico',
      categoria: 'MECANICO_RETO',
      descripcion: 'Rodeo inflable',
      imagenUrl: '/images/toro-mecanico.webp',
      precio: 650000,
      precioHoraAdicional: 160000,
      bajoCotizacion: false,
      horasIncluidas: 4,
      operariosIncluidos: 1,
      incluyeTransporteArmenia: true,
      destacado: true,
      etiquetaEspecial: 'Más popular',
      ordenVisual: 1,
      activo: true
    },
    {
      id: 2,
      codigo: 'jumping',
      nombre: 'Jumping',
      categoria: 'ATRACCION_ESPECIAL',
      descripcion: 'Bajo cotización',
      imagenUrl: '/images/jumping.webp',
      precio: null,
      bajoCotizacion: true,
      horasIncluidas: 4,
      operariosIncluidos: 1,
      incluyeTransporteArmenia: true,
      destacado: false,
      etiquetaEspecial: 'Bajo cotización',
      ordenVisual: 2,
      activo: true
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TiendaAlquilerFiestasComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(TiendaAlquilerFiestasComponent);
    component = fixture.componentInstance;
    component.paquetes = mockPaquetes;
    component.configPublica = mockConfig;
    fixture.detectChanges();
  });

  it('debe filtrar paquetes y calcular el anticipo al agregar a la fiesta', () => {
    expect(component.paquetesFiltrados().length).toBe(2);
    component.filtroActivo.set('BAJO_COTIZACION');
    expect(component.paquetesFiltrados().length).toBe(1);
    expect(component.paquetesFiltrados()[0].codigo).toBe('jumping');

    component.filtroActivo.set('TODOS');
    component.ajustarCantidad(1, 1);
    expect(component.totalUnidadesSeleccionadas()).toBe(1);
    expect(component.totalEstimadoSeleccionado()).toBe(650000);
    expect(component.anticipoEstimado()).toBe(325000);
  });

  it('debe actualizar reactivamente paquetesFiltrados cuando paquetes llega de forma asíncrona', () => {
    const emptyFixture = TestBed.createComponent(TiendaAlquilerFiestasComponent);
    const emptyComp = emptyFixture.componentInstance;
    emptyComp.configPublica = mockConfig;
    emptyComp.paquetes = [];
    emptyFixture.detectChanges();

    expect(emptyComp.paquetesFiltrados().length).toBe(0);

    emptyComp.paquetes = mockPaquetes;
    emptyFixture.detectChanges();

    expect(emptyComp.paquetesFiltrados().length).toBe(2);
  });

  it('debe mostrar el valor por hora extra en tarjetas de paquetes con precio fijo', () => {
    const el = fixture.nativeElement as HTMLElement;
    const badgeHoraExtra = el.querySelector('[data-testid="card-precio-hora-extra"]');
    expect(badgeHoraExtra).toBeTruthy();
    expect(badgeHoraExtra?.textContent).toContain('160,000');
    expect(badgeHoraExtra?.textContent).toContain('/h extra');
  });
});
