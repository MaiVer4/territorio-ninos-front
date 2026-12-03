import { TestBed } from '@angular/core/testing';
import { PrintService } from './print.service';
import { OrdenEmisionFisica } from '../models/atraccion.model';
import { Ticket } from '../models/ticket.model';

describe('PrintService (HU-21.05 / Notion: CA-04)', () => {
  let service: PrintService;

  const mockTicket1: Ticket = {
    idTicket: 1,
    uuid: '11111111-2222-4333-8444-555555555555',
    codigoBoleta: 'TDN-1-2026-001',
    codigoQr: '11111111-2222-4333-8444-555555555555',
    atraccionId: 1,
    atraccionNombre: 'Inflable Gigante',
    modalidadEtiqueta: '15 min',
    menorNombre: 'Lucas Gómez',
    clienteNombre: 'Carlos Gómez',
    clienteDocumento: '1094888777',
    precioUnitario: 9000,
    estado: 'PENDIENTE'
  };

  const mockOrden: OrdenEmisionFisica = {
    idOrden: 'ORD-2026-101',
    clienteNombre: 'Carlos Gómez',
    metodoPago: 'EFECTIVO',
    granTotal: 9000,
    totalBoletas: 1,
    fechaEmision: new Date('2026-11-02T10:00:00Z'),
    boletas: [mockTicket1],
    estado: 'PENDIENTE'
  };

  beforeEach(() => {
    localStorage.removeItem('tdn_pos_incluir_factura');
    TestBed.configureTestingModule({});
    service = TestBed.inject(PrintService);
  });

  afterEach(() => {
    localStorage.removeItem('tdn_pos_incluir_factura');
    vi.restoreAllMocks();
  });

  it('should be created with initial default state', () => {
    expect(service).toBeTruthy();
    expect(service.imprimiendo()).toBe(false);
    expect(service.ordenEnImpresion()).toBeNull();
    expect(service.boletasEnImpresion().length).toBe(0);
    expect(service.anchoPapelMm()).toBe(80);
    expect(service.incluirFactura()).toBe(false);
    expect(service.totalImpresionesSesion()).toBe(0);
  });

  it('should persist incluirFactura preference in localStorage and restore it on new instance', () => {
    expect(service.incluirFactura()).toBe(false);

    service.configurarIncluirFactura(true);
    expect(service.incluirFactura()).toBe(true);
    expect(localStorage.getItem('tdn_pos_incluir_factura')).toBe('true');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({});
    const restoredService = TestBed.inject(PrintService);
    expect(restoredService.incluirFactura()).toBe(true);

    restoredService.configurarIncluirFactura(false);
    expect(restoredService.incluirFactura()).toBe(false);
    expect(localStorage.getItem('tdn_pos_incluir_factura')).toBe('false');
  });

  it('should update paper width via configurarAnchoPapel', () => {
    service.configurarAnchoPapel(58);
    expect(service.anchoPapelMm()).toBe(58);

    service.configurarAnchoPapel(80);
    expect(service.anchoPapelMm()).toBe(80);
  });

  it('should execute native window.print() when imprimirOrden is called (SCRUM-376 / HU-21.05)', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    const resultado = service.imprimirOrden(mockOrden, 58);

    expect(resultado).toBe(true);
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(service.ordenEnImpresion()?.idOrden).toBe('ORD-2026-101');
    expect(service.boletasEnImpresion().length).toBe(1);
    expect(service.anchoPapelMm()).toBe(58);
    expect(service.totalImpresionesSesion()).toBe(1);
    expect(service.imprimiendo()).toBe(false);
  });

  it('should print arbitrary list of tickets via imprimirBoletas', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    const resultado = service.imprimirBoletas([mockTicket1]);

    expect(resultado).toBe(true);
    expect(printSpy).toHaveBeenCalledTimes(1);
    expect(service.boletasEnImpresion().length).toBe(1);
    expect(service.totalImpresionesSesion()).toBe(1);
  });

  it('should handle print errors gracefully and reset imprimiendo signal', () => {
    vi.spyOn(window, 'print').mockImplementation(() => {
      throw new Error('Impresora no disponible');
    });

    const resultado = service.imprimirOrden(mockOrden);

    expect(resultado).toBe(false);
    expect(service.imprimiendo()).toBe(false);
  });

  it('should normalize all admin fields via aplicarConfiguracion and inject @page thermal width style on print', () => {
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    service.aplicarConfiguracion({
      id: 1,
      nombreComercial: 'Parque Mundo Feliz',
      razonSocial: 'Mundo Feliz S.A.S.',
      nit: '900.111.222-3',
      direccion: 'Cra 10 # 20-30',
      telefono: '',
      ciudad: 'Pereira',
      politicasSeguridad: 'Medias obligatorias.',
      anchoPapelMm: 58,
      mensajePie: 'Vuelva pronto',
      tiempoGraciaGeneralSegundos: 90,
      aplicaImpuesto: true,
      porcentajeImpuesto: 8
    });

    const cfg = service.configParque();
    expect(cfg?.nombreComercial).toBe('Parque Mundo Feliz');
    expect(cfg?.telefono).toBe('');
    expect(cfg?.pieTicketLegal).toBe('Medias obligatorias.');
    expect(cfg?.aplicaImpuesto).toBe(true);
    expect(cfg?.porcentajeImpuesto).toBe(8);
    expect(service.anchoPapelMm()).toBe(58);

    service.imprimirOrden(mockOrden);
    expect(printSpy).toHaveBeenCalledTimes(1);
    const styleEl = document.getElementById('tdn-thermal-page-style');
    expect(styleEl?.textContent).toContain('@page { size: 58mm auto; margin: 0; }');
  });
});
