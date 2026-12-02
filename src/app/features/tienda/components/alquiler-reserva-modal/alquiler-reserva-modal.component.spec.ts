import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { AlquilerReservaModalComponent, ItemSeleccionadoFiesta } from './alquiler-reserva-modal.component';
import { TiendaConfigPublica } from '../../../../core/models/tienda.model';

describe('AlquilerReservaModalComponent', () => {
  let component: AlquilerReservaModalComponent;
  let fixture: ComponentFixture<AlquilerReservaModalComponent>;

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

  const mockItems: ItemSeleccionadoFiesta[] = [
    {
      cantidad: 2,
      paquete: {
        id: 8,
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
        ordenVisual: 8,
        activo: true
      }
    },
    {
      cantidad: 1,
      paquete: {
        id: 1,
        codigo: 'cama-elastica',
        nombre: 'Cama Elástica',
        categoria: 'CAMA_ELASTICA',
        descripcion: 'Trampolín',
        imagenUrl: '/images/cama-elastica.webp',
        precio: 180000,
        precioHoraAdicional: 45000,
        bajoCotizacion: false,
        horasIncluidas: 4,
        operariosIncluidos: 1,
        incluyeTransporteArmenia: true,
        destacado: false,
        etiquetaEspecial: null,
        ordenVisual: 1,
        activo: true
      }
    }
  ];

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AlquilerReservaModalComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    fixture = TestBed.createComponent(AlquilerReservaModalComponent);
    component = fixture.componentInstance;
    component.items = mockItems;
    component.configPublica = mockConfig;
    fixture.detectChanges();
  });

  it('debe sumar el valor de horas adicionales multiplicado por cantidad al totalEstimado y anticipo', () => {
    expect(component.subtotalBase()).toBe(1480000);
    expect(component.valorUnaHoraExtra()).toBe(365000);
    expect(component.costoHorasAdicionales()).toBe(0);
    expect(component.totalEstimado()).toBe(1480000);
    expect(component.montoAnticipo()).toBe(740000);

    component.horasAdicionales.set(2);
    fixture.detectChanges();

    expect(component.costoHorasAdicionales()).toBe(730000);
    expect(component.totalEstimado()).toBe(2210000);
    expect(component.montoAnticipo()).toBe(1105000);
    expect(component.montoAPagarHoy()).toBe(1105000);

    component.modalidadPago.set('TOTAL');
    expect(component.montoAPagarHoy()).toBe(2210000);

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[data-testid="resumen-costo-horas-extra"]')?.textContent).toContain('730,000');
    expect(el.querySelector('[data-testid="resumen-total-estimado"]')?.textContent).toContain('2,210,000');

    const selector = el.querySelector('#alq-horas-extra-select') as HTMLSelectElement;
    expect(selector.textContent).toContain('+1 hora (5h total) · +$365,000');
    expect(selector.textContent).toContain('+2 horas (6h total) · +$730,000');
  });

  it('debe renderizar el desglose de horas adicionales en la pantalla de confirmación', () => {
    component.reservaConfirmada.set({
      id: 99,
      codigoReserva: 'ALQ-20261202-TEST01',
      nombreCliente: 'Laura Gómez',
      documentoCliente: '1094888123',
      telefonoCliente: '3188223667',
      correoCliente: 'laura@test.com',
      fechaEvento: '2026-12-10',
      horaInicio: '14:00',
      horasAdicionales: 2,
      municipio: 'Armenia',
      direccionEvento: 'Barrio Granada',
      modalidadPago: 'ANTICIPO',
      porcentajeAnticipo: 50,
      subtotalBase: 1480000,
      costoHorasAdicionales: 730000,
      totalEstimado: 2210000,
      montoPagado: 1105000,
      saldoPendiente: 1105000,
      requiereCotizacionTransporte: false,
      requiereCotizacionItems: false,
      estado: 'PENDIENTE',
      fechaCreacion: '2026-12-02T13:30:00',
      items: [
        {
          id: 1,
          paqueteId: 8,
          nombrePaquete: 'Toro Mecánico',
          cantidad: 2,
          precioUnitario: 650000,
          precioHoraAdicional: 160000,
          subtotal: 1300000,
          subtotalHorasAdicionales: 640000,
          bajoCotizacion: false
        }
      ]
    });
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Subtotal base (4h):');
    expect(el.textContent).toContain('Horas adicionales (+2h):');
    expect(el.textContent).toContain('+$730,000 COP');
    expect(el.textContent).toContain('+$640,000 (+2h extra)');
  });
});
