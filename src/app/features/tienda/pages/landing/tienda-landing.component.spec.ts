import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TiendaLandingComponent } from './tienda-landing.component';
import { TiendaService } from '../../../../core/services/tienda.service';
import { CatalogoAtraccionOnline } from '../../../../core/models/tienda.model';
import { getLocalDateIso } from '../../../../core/utils/date.util';
import { resolverImagenAtraccion } from '../../../../core/utils/imagenes-parque.util';

describe('TiendaLandingComponent', () => {
  let component: TiendaLandingComponent;
  let fixture: ComponentFixture<TiendaLandingComponent>;
  let tiendaService: TiendaService;
  let httpTesting: HttpTestingController;

  const mockCatalogo: CatalogoAtraccionOnline[] = [
    {
      id: 1,
      nombre: 'Inflable Gigante',
      descripcion: 'Castillo inflable con tobogán',
      tipoAtraccion: 'TEMPORIZADA',
      cuposLibres: 8,
      capacidadMaxima: 10,
      edadMinima: 3,
      edadMaxima: 12,
      tarifaMinuto: 1000,
      duracionRecomendadaMinutos: 15,
      porcentajeImpuesto: 19,
      tarifasTiempo: [
        { id: 101, duracionMinutos: 15, precio: 6000 },
        { id: 102, duracionMinutos: 30, precio: 11000 }
      ],
      tarifasEvento: []
    }
  ];

  beforeEach(async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [TiendaLandingComponent],
      providers: [
        TiendaService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([])
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(TiendaLandingComponent);
    component = fixture.componentInstance;
    tiendaService = TestBed.inject(TiendaService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  function inicializarConCatalogo() {
    fixture.detectChanges();
    const req = httpTesting.expectOne((r) => r.url.endsWith('/tienda/catalogo'));
    expect(req.request.method).toBe('GET');
    req.flush(mockCatalogo);
    const reqCfg = httpTesting.expectOne((r) => r.url.endsWith('/tienda/configuracion'));
    reqCfg.flush({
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
      promoMiercolesTitulo: '¡Miércoles 2x1 en todas nuestras atracciones!',
      promoMiercolesDetalle: 'Aplica únicamente para consumo en punto físico.',
      porcentajeAnticipoAlquiler: 50
    });
    const reqAlq = httpTesting.expectOne((r) => r.url.endsWith('/tienda/alquileres/catalogo'));
    reqAlq.flush([]);
    fixture.detectChanges();
  }

  it('debe crearse y solicitar el catálogo de atracciones al iniciar', () => {
    inicializarConCatalogo();
    expect(component).toBeTruthy();
    expect(tiendaService.catalogo().length).toBe(1);
    expect(tiendaService.catalogo()[0].nombre).toBe('Inflable Gigante');
  });

  it('debe abrir el modal de configuración de boleta al seleccionar una atracción', () => {
    inicializarConCatalogo();
    expect(component.atraccionSeleccionada()).toBeNull();
    component.abrirModalAtraccion(mockCatalogo[0]);
    expect(component.atraccionSeleccionada()).toEqual(mockCatalogo[0]);
  });

  it('debe calcular correctamente el precio desde para la atracción', () => {
    const precio = component.calcularPrecioDesde(mockCatalogo[0]);
    expect(precio).toBe(6000);
  });

  it('debe filtrar atracciones por categoría y edad', () => {
    inicializarConCatalogo();

    component.filtroActivo.set('TODAS');
    expect(component.atraccionesFiltradas().length).toBe(1);

    component.filtroActivo.set('CAIDAS');
    expect(component.atraccionesFiltradas().length).toBe(0);

    component.filtroActivo.set('TIEMPO');
    expect(component.atraccionesFiltradas().length).toBe(1);
  });

  it('debe abrir modal de normas y permitir pasar a compra directa', () => {
    inicializarConCatalogo();

    expect(component.atraccionNormas()).toBeNull();
    component.abrirModalNormas(mockCatalogo[0]);
    expect(component.atraccionNormas()).toEqual(mockCatalogo[0]);

    component.onComprarDesdeNormas();
    expect(component.atraccionSeleccionada()).toEqual(mockCatalogo[0]);
  });

  it('debe alternar el estado de apertura de una pregunta frecuente', () => {
    expect(component.faqs()[0].abierto).toBe(false);
    component.toggleFaq(0);
    expect(component.faqs()[0].abierto).toBe(true);
    component.toggleFaq(0);
    expect(component.faqs()[0].abierto).toBe(false);
  });

  it('debe inicializar y permitir configurar boletas en el Hero con IVA incluido consistente con el carrito', () => {
    expect(tiendaService.porcentajeImpuesto()).toBe(0);
    inicializarConCatalogo();

    expect(component.atraccionHeroSeleccionada()?.id).toBe(1);
    expect(component.tarifaHeroSeleccionada()?.id).toBe(101);
    expect(tiendaService.porcentajeImpuesto()).toBe(19);
    expect(component.totalHeroCalculado()).toBe(6000);
    expect(component.subtotalHeroCalculado()).toBe(Math.round(6000 / 1.19));
    expect(component.ivaHeroCalculado()).toBe(6000 - Math.round(6000 / 1.19));

    component.seleccionarTarifaHero(mockCatalogo[0].tarifasTiempo[1]);
    expect(component.tarifaHeroSeleccionada()?.id).toBe(102);
    expect(component.totalHeroCalculado()).toBe(11000);
    expect(component.subtotalHeroCalculado()).toBe(Math.round(11000 / 1.19));
    expect(component.ivaHeroCalculado()).toBe(11000 - Math.round(11000 / 1.19));

    component.aumentarCantidadHero();
    expect(component.cantidadHero()).toBe(2);
    expect(component.totalHeroCalculado()).toBe(22000);
    expect(component.subtotalHeroCalculado()).toBe(Math.round(22000 / 1.19));
    expect(component.ivaHeroCalculado()).toBe(22000 - Math.round(22000 / 1.19));

    component.disminuirCantidadHero();
    expect(component.cantidadHero()).toBe(1);
    expect(component.totalHeroCalculado()).toBe(11000);
    expect(component.subtotalHeroCalculado()).toBe(Math.round(11000 / 1.19));
  });

  it('debe agregar la boleta configurada en el Hero a la bolsa sin nombre de menor ficticio', () => {
    inicializarConCatalogo();

    expect(tiendaService.carrito().length).toBe(0);
    component.agregarDesdeHero();
    expect(tiendaService.carrito().length).toBe(1);
    expect(tiendaService.carrito()[0].nombreAtraccion).toBe('Inflable Gigante');
    expect(tiendaService.carrito()[0].nombreMenor).toBe('');
    expect(tiendaService.carrito()[0].subtotal).toBe(6000);
    expect(tiendaService.carritoAbierto()).toBe(true);
  });

  it('debe permitir seleccionar tarifas y agregar directo desde la tarjeta de la vitrina', () => {
    inicializarConCatalogo();

    const atr = mockCatalogo[0];
    expect(component.obtenerSubtotalTarjeta(atr)).toBe(6000);

    // Cambiar a 30 min
    component.seleccionarTarifaEnTarjeta(atr.id, atr.tarifasTiempo[1]);
    expect(component.obtenerTarifaSeleccionada(atr)?.id).toBe(102);
    expect(component.obtenerSubtotalTarjeta(atr)).toBe(11000);

    // Cambiar cantidad a 2
    component.cambiarCantidadTarjeta(atr.id, 1);
    expect(component.obtenerCantidadTarjeta(atr.id)).toBe(2);
    expect(component.obtenerSubtotalTarjeta(atr)).toBe(22000);

    // Agregar directo desde tarjeta
    component.agregarDirectoDesdeTarjeta(atr);
    const ultimoItem = tiendaService.carrito()[tiendaService.carrito().length - 1];
    expect(ultimoItem.atraccionId).toBe(1);
    expect(ultimoItem.cantidad).toBe(2);
    expect(ultimoItem.subtotal).toBe(22000);
    expect(ultimoItem.nombreMenor).toBe('');
  });

  it('debe omitir duracionMinutos en atracciones EVENTOS_CAIDAS y mostrar Mis Boletos en header', () => {
    inicializarConCatalogo();

    const atrEvento: CatalogoAtraccionOnline = {
      id: 2,
      nombre: 'Toro Mecánico',
      descripcion: 'Caídas extremas',
      tipoAtraccion: 'EVENTOS_CAIDAS',
      cuposLibres: 5,
      capacidadMaxima: 5,
      edadMinima: 5,
      edadMaxima: 12,
      tarifasTiempo: [],
      tarifasEvento: [{ id: 201, intentos: 3, precio: 10000 }]
    };

    component.agregarDirectoDesdeTarjeta(atrEvento);
    const ultimoItem = tiendaService.carrito()[tiendaService.carrito().length - 1];
    expect(ultimoItem.tipoTarifa).toBe('EVENTO');
    expect(ultimoItem.duracionMinutos).toBeNull();
    expect(ultimoItem.intentos).toBe(3);

    const misBoletosLink = fixture.nativeElement.querySelector('header a[routerLink="/mis-boletos"]');
    expect(misBoletosLink?.className).toContain('sm:inline-flex');
  });

  it('debe devolver 0 cupos totales libres cuando el catálogo está vacío', () => {
    expect(component.cuposTotalesLibres()).toBe(0);
  });

  it('debe calcular métricas de aforo en vivo y usar fecha local vigente', () => {
    inicializarConCatalogo();

    expect(component.cuposTotalesLibres()).toBe(8);

    const fechaLocalEsperada = getLocalDateIso();
    expect(component.fechaMinima).toBe(fechaLocalEsperada);
    expect(component.fechaVisita()).toBe(fechaLocalEsperada);
    expect(component.fechaVisitaFormateada()).toMatch(/^\d{2}\/\d{2}\/\d{4}$/);

    // Verificar paleta WCAG AA de tarjetas estilo Boletería de Carnaval
    expect(component.cardColorClass(0)).toContain('bg-[#0F4C97]');
    expect(component.cardColorClass(1)).toContain('bg-[#C9381E]');
    expect(component.cardColorClass(2)).toContain('bg-[#FFD23F]');
  });

  it('debe resolver fotos reales para nombres cortos de atracciones activas', () => {
    expect(resolverImagenAtraccion('CASTILLO')).toBe('/images/castillo-mickey-mago.webp');
    expect(resolverImagenAtraccion('PISCINA DE ARENA')).toBe('/images/arenero.webp');
    expect(resolverImagenAtraccion('TORO')).toBe('/images/toro-mecanico.webp');
    expect(resolverImagenAtraccion('PISCINA DE PELOTAS')).toBe('/images/piscina-pelotas.webp');
  });

  it('debe cerrar el modal de normas al presionar la tecla Escape', () => {
    inicializarConCatalogo();
    component.abrirModalNormas(mockCatalogo[0]);
    fixture.detectChanges();
    expect(component.atraccionNormas()).toEqual(mockCatalogo[0]);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    fixture.detectChanges();
    expect(component.atraccionNormas()).toBeNull();
  });
});