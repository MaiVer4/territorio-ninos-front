import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { CarritoDrawerComponent } from './carrito-drawer.component';
import { TiendaService } from '../../../../core/services/tienda.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { ItemCarritoOnline } from '../../../../core/models/tienda.model';

describe('CarritoDrawerComponent', () => {
  let component: CarritoDrawerComponent;
  let fixture: ComponentFixture<CarritoDrawerComponent>;
  let tiendaService: TiendaService;
  let httpTesting: HttpTestingController;
  let notificationSpy: { error: ReturnType<typeof vi.fn>; success: ReturnType<typeof vi.fn> };
  let router: Router;

  const sampleItem: ItemCarritoOnline = {
    id: 'it-1',
    atraccionId: 1,
    nombreAtraccion: 'Piscina de Pelotas',
    tipoAtraccion: 'TEMPORIZADA',
    tipoTarifa: 'TIEMPO',
    tarifaTiempoId: 10,
    duracionMinutos: 15,
    precioUnitario: 15000,
    cantidad: 1,
    subtotal: 15000,
    nombreMenor: 'Lucas',
    edadMenor: 6
  };

  beforeEach(async () => {
    localStorage.clear();
    notificationSpy = { error: vi.fn(), success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [CarritoDrawerComponent],
      providers: [
        TiendaService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: NotificationService, useValue: notificationSpy }
      ]
    }).compileComponents();

    tiendaService = TestBed.inject(TiendaService);
    httpTesting = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    tiendaService.agregarAlCarrito(sampleItem);
    fixture = TestBed.createComponent(CarritoDrawerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
  });

  it('debe habilitar formularioValido reactivamente al actualizar signals de documento, nombre, celular y correo', () => {
    expect(component.formularioValido()).toBe(false);

    component.documentoAdulto.set('1098765432');
    component.nombreAdulto.set('Carlos Mendoza');
    component.telefonoAdulto.set('3101234567');
    expect(component.formularioValido()).toBe(false); // falta correo válido

    component.correoAdulto.set('correo-invalido');
    expect(component.formularioValido()).toBe(false);

    component.correoAdulto.set('carlos@ejemplo.com');
    expect(component.formularioValido()).toBe(true);

    fixture.detectChanges();
    const payBtn = Array.from(fixture.nativeElement.querySelectorAll('button')).find((b: any) =>
      b.textContent?.includes('Continuar al Pago')
    ) as HTMLButtonElement | undefined;
    expect(payBtn).toBeTruthy();
    expect(payBtn?.disabled).toBe(false);
  });

  it('debe enviar los datos reales del acudiente (sin valores ficticios) y notificar error vía NotificationService', () => {
    component.documentoAdulto.set('1098765432');
    component.nombreAdulto.set('Carlos Mendoza');
    component.telefonoAdulto.set('3109998877');
    component.correoAdulto.set('carlos@ejemplo.com');

    component.onPagoExitoso({ metodo: 'NEQUI', codigoReferencia: 'TX-NEQUI-123456' });

    const req = httpTesting.expectOne((r) => r.url.endsWith('/tienda/comprar'));
    expect(req.request.body.correo).toBe('carlos@ejemplo.com');
    expect(req.request.body.telefono).toBe('3109998877');
    req.flush({ detalles: 'Error de validación en backend' }, { status: 400, statusText: 'Bad Request' });

    expect(component.guardandoCompra()).toBe(false);
    expect(notificationSpy.error).toHaveBeenCalledWith('Error de validación en backend', 'Error en la compra');
  });

  it('debe exigir nombre y edad válida del menor en cada ítem del carrito para habilitar el pago', () => {
    tiendaService.catalogo.set([
      {
        id: 1,
        nombre: 'Piscina de Pelotas',
        descripcion: 'Juego infantil',
        tipoAtraccion: 'TEMPORIZADA',
        estado: 'ACTIVO',
        disponibleParaCompra: true,
        cuposLibres: 5,
        capacidadMaxima: 10,
        edadMinima: 3,
        edadMaxima: 10,
        tarifasTiempo: [{ id: 10, duracionMinutos: 15, precio: 15000 }],
        tarifasEvento: []
      }
    ]);

    component.documentoAdulto.set('1098765432');
    component.nombreAdulto.set('Carlos Mendoza');
    component.telefonoAdulto.set('3101234567');
    component.correoAdulto.set('carlos@ejemplo.com');
    expect(component.formularioValido()).toBe(true);

    // Nombre vacío invalida el checkout
    component.actualizarNombreMenor('it-1', '');
    expect(component.formularioValido()).toBe(false);

    // Nombre válido pero edad fuera de rango (12 > max 10) invalida el checkout
    component.actualizarNombreMenor('it-1', 'Luciana');
    component.actualizarEdadMenor('it-1', 12);
    expect(component.formularioValido()).toBe(false);

    // Edad dentro de rango habilita el checkout
    component.actualizarEdadMenor('it-1', 6);
    expect(component.formularioValido()).toBe(true);
  });

  it('debe bloquear cerrar() mientras guardandoCompra es true y enviar DTO limpio en onPagoExitoso', () => {
    const cerrarSpy = vi.spyOn(tiendaService, 'cerrarCarrito');

    component.guardandoCompra.set(true);
    component.cerrar();
    expect(cerrarSpy).not.toHaveBeenCalled();

    component.guardandoCompra.set(false);
    component.cerrar();
    expect(cerrarSpy).toHaveBeenCalledTimes(1);

    component.documentoAdulto.set('1098765432');
    component.nombreAdulto.set('Carlos Mendoza');
    component.telefonoAdulto.set('3109998877');
    component.correoAdulto.set('carlos@ejemplo.com');

    component.onPagoExitoso({ metodo: 'NEQUI', codigoReferencia: 'TX-NEQUI-999' });
    const req = httpTesting.expectOne((r) => r.url.endsWith('/tienda/comprar'));
    const sentItem = req.request.body.items[0];
    expect(sentItem).toEqual({
      atraccionId: 1,
      tarifaTiempoId: 10,
      tarifaEventoId: null,
      cantidad: 1,
      menorNombre: 'Lucas',
      menorEdad: 6
    });
    req.flush({
      ventaId: 1,
      codigoOrden: 'ORD-1',
      fechaVenta: '2026-11-23T12:00:00',
      montoTotal: 15000,
      subtotal: 15000,
      impuestos: 0,
      metodoPago: 'NEQUI',
      canalVenta: 'ONLINE',
      clienteNombre: 'Carlos Mendoza',
      clienteDocumento: '1098765432',
      boletas: []
    });
    expect(component.guardandoCompra()).toBe(false);
  });
});
