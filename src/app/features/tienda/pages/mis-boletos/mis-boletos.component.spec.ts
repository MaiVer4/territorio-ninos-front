import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { MisBoletosComponent } from './mis-boletos.component';
import { TiendaService } from '../../../../core/services/tienda.service';
import { TicketOnline } from '../../../../core/models/tienda.model';

describe('MisBoletosComponent', () => {
  let component: MisBoletosComponent;
  let fixture: ComponentFixture<MisBoletosComponent>;
  let tiendaService: TiendaService;
  let httpTesting: HttpTestingController;

  const mockBoletos: TicketOnline[] = [
    {
      uuidCodigo: '550e8400-e29b-41d4-a716-446655440000',
      codigoCorto: 'TDN-A1B2C3D4',
      nombreAtraccion: 'Camas Elásticas',
      tipoAtraccion: 'TEMPORIZADA',
      tipoTarifa: 'TIEMPO',
      duracionMinutos: 30,
      intentosTotales: null,
      intentosRestantes: null,
      nombreMenor: 'Valentina López',
      estadoTicket: 'PAGADO',
      fechaEmision: '2026-11-20T21:00:00'
    }
  ];

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [MisBoletosComponent],
      providers: [
        TiendaService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    tiendaService = TestBed.inject(TiendaService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('debe crearse y generar el código QR para boletos en memoria', async () => {
    tiendaService.boletosLocales.set(mockBoletos);
    fixture = TestBed.createComponent(MisBoletosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    // Esperar resolución asíncrona determinista de QRCode.toDataURL
    await vi.waitFor(() => {
      expect(component.boletosConQr()[0]?.qrDataUrl).toBeDefined();
    });
    fixture.detectChanges();

    expect(component).toBeTruthy();
    expect(component.boletosConQr().length).toBe(1);
    expect(component.boletosConQr()[0].codigoCorto).toBe('TDN-A1B2C3D4');
    expect(component.boletosConQr()[0].qrDataUrl).toContain('data:image/png;base64');
  });

  it('debe buscar boletos verificando documento y correo vía HTTP', async () => {
    fixture = TestBed.createComponent(MisBoletosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    component.criterioBusqueda = '1098765432';
    component.verificacionBusqueda = 'laura@mail.com';
    component.buscarBoletos();
    expect(component.buscando()).toBe(true);

    const req = httpTesting.expectOne(
      (r) =>
        r.url.endsWith('/tienda/mis-boletos') &&
        r.params.get('documento') === '1098765432' &&
        r.params.get('correo') === 'laura@mail.com'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockBoletos);

    await new Promise((resolve) => setTimeout(resolve, 50));
    fixture.detectChanges();

    expect(component.buscando()).toBe(false);
    expect(component.boletosConQr().length).toBe(1);
  });

  it('no debe duplicar unidades en formatearModalidad cuando backend ya envía texto formateado', () => {
    fixture = TestBed.createComponent(MisBoletosComponent);
    component = fixture.componentInstance;

    expect(component.formatearModalidad({ tipoTarifa: 'TIEMPO', modalidadTexto: '15 min' })).toBe('15 min');
    expect(component.formatearModalidad({ tipoTarifa: 'EVENTO', modalidadTexto: '3 caídas' })).toBe('3 caídas');
    expect(component.formatearModalidad({ tipoTarifa: 'MINUTO_BASE', modalidadTexto: '20 min (Base)' })).toBe('20 min (Base)');
    expect(component.formatearModalidad({ tipoTarifa: 'TIEMPO', duracionMinutos: 30 })).toBe('30 min');
  });

  it('debe mostrar la factura de compra y los badges de ingreso estimado cuando el aforo está lleno', async () => {
    const boletoDiferido: TicketOnline = {
      uuidCodigo: '660e8400-e29b-41d4-a716-446655440001',
      codigoCorto: 'TDN-LLENO01',
      nombreAtraccion: 'Trampolín Extremo',
      tipoAtraccion: 'TEMPORIZADA',
      tipoTarifa: 'TIEMPO',
      duracionMinutos: 20,
      intentosTotales: null,
      intentosRestantes: null,
      nombreMenor: 'Mateo Ruiz',
      precioUnitario: 17850,
      estadoTicket: 'PAGADO',
      fechaEmision: '2026-06-01T15:00:00',
      horaIngresoEstimada: '2026-06-01T15:30:00',
      ingresoTexto: '15:30 (aprox.)'
    };

    tiendaService.boletosLocales.set([boletoDiferido]);
    tiendaService.ordenReciente.set({
      ventaId: 777,
      codigoOrden: 'ONL-909',
      fechaCompra: '2026-06-01T15:00:00',
      subtotal: 15000,
      impuestos: 2850,
      total: 17850,
      metodoPago: 'PSE',
      clienteNombreCompleto: 'Laura Gómez',
      clienteDocumento: '1098765432',
      tickets: [boletoDiferido]
    });

    fixture = TestBed.createComponent(MisBoletosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();

    await new Promise((resolve) => setTimeout(resolve, 50));
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const factura = el.querySelector('[data-testid="factura-compra-online"]');
    expect(factura).toBeTruthy();
    expect(factura?.textContent).toContain('ONL-909');
    expect(factura?.textContent).toContain('15,000');
    expect(factura?.textContent).toContain('2,850');
    expect(factura?.textContent).toContain('17,850');

    const ingresoFactura = el.querySelector('[data-testid="factura-online-ingreso-0"]');
    expect(ingresoFactura?.textContent).toContain('15:30 (aprox.)');

    const aviso = el.querySelector('[data-testid="factura-online-aviso-aforo"]');
    expect(aviso).toBeTruthy();

    const badgeTicket = el.querySelector('[data-testid="ticket-online-ingreso"]');
    expect(badgeTicket?.textContent).toContain('15:30 (aprox.)');

    component.abrirQrGrande(component.boletosConQr()[0]);
    fixture.detectChanges();
    const modalIngreso = el.querySelector('[data-testid="modal-qr-ingreso"]');
    expect(modalIngreso?.textContent).toContain('15:30 (aprox.)');
  });

  it('debe mostrar banner de pago pendiente y no de compra exitosa cuando la orden está PENDIENTE sin tickets', async () => {
    tiendaService.boletosLocales.set([]);
    tiendaService.ordenReciente.set({
      ventaId: 43,
      codigoOrden: 'ORD-6MAJL2YE8IJ7',
      fechaCompra: '2026-11-29T04:45:46',
      subtotal: 15000,
      impuestos: 0,
      total: 15000,
      metodoPago: 'NEQUI',
      clienteNombreCompleto: 'Carlos Mendoza',
      clienteDocumento: '1098765432',
      estadoVenta: 'PENDIENTE',
      tickets: []
    });

    fixture = TestBed.createComponent(MisBoletosComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();

    const el = fixture.nativeElement as HTMLElement;
    const bannerPendiente = el.querySelector('[data-testid="banner-orden-pendiente"]');
    const bannerExito = el.querySelector('[data-testid="banner-compra-exitosa"]');
    expect(bannerPendiente).toBeTruthy();
    expect(bannerExito).toBeNull();
    expect(bannerPendiente?.textContent).toContain('Pago pendiente de confirmación');
    expect(el.textContent).not.toContain('¡Compra Exitosa!');
    expect(el.textContent).toContain('Total Orden:');
  });
});
