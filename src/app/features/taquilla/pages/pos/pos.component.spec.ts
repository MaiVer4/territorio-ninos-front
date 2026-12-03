import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { TaquillaPosComponent } from './pos.component';
import { AuthService } from '../../../../core/services/auth.service';
import { CajaService } from '../../../../core/services/caja.service';
import { ClienteService } from '../../../../core/services/cliente.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { AtraccionService } from '../../../../core/services/atraccion.service';
import { ConfiguracionService } from '../../../../core/services/configuracion.service';
import { WebSocketService } from '../../../../core/services/websocket.service';
import { signal } from '@angular/core';
import { of, Subject, throwError } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ResultadoArqueoDTO, TurnoResponseDTO } from '../../../../core/models/caja.model';
import { Cliente } from '../../../../core/models/cliente.model';
import { Atraccion, ResumenLiquidacionPOS, SeleccionCatalogoPOS } from '../../../../core/models/atraccion.model';
import { Ticket, VentaResponseDTO } from '../../../../core/models/ticket.model';
import { By } from '@angular/platform-browser';

describe('TaquillaPosComponent', () => {
  let component: TaquillaPosComponent;
  let fixture: ComponentFixture<TaquillaPosComponent>;
  let authServiceSpy: {
    currentUser: any;
    currentUserName: any;
    currentUserInitials: any;
    logout: ReturnType<typeof vi.fn>;
  };
  let cajaServiceSpy: {
    obtenerTurnoActivo: ReturnType<typeof vi.fn>;
    abrirTurno: ReturnType<typeof vi.fn>;
    cerrarTurno: ReturnType<typeof vi.fn>;
    registrarArqueo: ReturnType<typeof vi.fn>;
  };
  let clienteServiceSpy: {
    buscarPorDocumento: ReturnType<typeof vi.fn>;
    registrarCliente: ReturnType<typeof vi.fn>;
    actualizarCliente: ReturnType<typeof vi.fn>;
  };
  let atraccionServiceSpy: {
    getAll: ReturnType<typeof vi.fn>;
    getCatalogoVenta: ReturnType<typeof vi.fn>;
  };
  let notificationServiceSpy: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
    warn: ReturnType<typeof vi.fn>;
    info: ReturnType<typeof vi.fn>;
  };

  const mockAtraccion1: Atraccion = {
    id: 1,
    nombre: 'Inflable Gigante',
    tipo: 'TEMPORIZADA',
    estado: 'ACTIVO',
    tarifaMinuto: 600,
    precio: 9000,
    capacidadMaxima: 15,
    ninosActivos: 5,
    duracionMinutosBase: 15
  };

  const mockAtraccion2: Atraccion = {
    id: 2,
    nombre: 'Toro Mecánico',
    tipo: 'EVENTOS_CAIDAS',
    estado: 'ACTIVO',
    tarifaMinuto: 10000,
    precio: 10000,
    capacidadMaxima: 5,
    ninosActivos: 1,
    duracionMinutosBase: 0,
    caidasLimite: 3
  };

  const mockTurno: TurnoResponseDTO = {
    idTurno: 42,
    usuarioId: 7,
    montoInicial: 80000,
    totalRecaudado: 120000,
    fechaApertura: '2026-10-20T08:30:00Z',
    estado: 'ABIERTO'
  };

  const mockCliente: Cliente = {
    idCliente: 15,
    tipoDocumento: 'CC',
    numeroDocumento: '1098765432',
    nombreCompleto: 'María Gómez',
    telefono: '3109876543',
    correo: 'maria.gomez@example.com',
    menores: [
      {
        idMenor: 1,
        nombreCompleto: 'Lucas Gómez',
        edad: 5
      }
    ]
  };

  beforeEach(async () => {
    localStorage.removeItem('tdn_pos_incluir_factura');
    authServiceSpy = {
      currentUser: signal({ correo: 'taquillero@tdn.com.co', rol: 'TAQUILLERO' }),
      currentUserName: signal('Taquillero Principal'),
      currentUserInitials: signal('TP'),
      logout: vi.fn()
    };
    cajaServiceSpy = {
      obtenerTurnoActivo: vi.fn().mockReturnValue(of(null)),
      abrirTurno: vi.fn(),
      cerrarTurno: vi.fn(),
      registrarArqueo: vi.fn().mockReturnValue(of({}))
    };
    clienteServiceSpy = {
      buscarPorDocumento: vi.fn().mockReturnValue(of(null)),
      registrarCliente: vi.fn(),
      actualizarCliente: vi.fn()
    };
    atraccionServiceSpy = {
      getAll: vi.fn().mockReturnValue(of([mockAtraccion1, mockAtraccion2])),
      getCatalogoVenta: vi.fn().mockReturnValue(of([mockAtraccion1, mockAtraccion2]))
    };
    notificationServiceSpy = {
      success: vi.fn(),
      error: vi.fn(),
      warn: vi.fn(),
      info: vi.fn()
    };

    vi.spyOn(window, 'print').mockImplementation(() => {});

    await TestBed.configureTestingModule({
      imports: [TaquillaPosComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authServiceSpy },
        { provide: CajaService, useValue: cajaServiceSpy },
        { provide: ClienteService, useValue: clienteServiceSpy },
        { provide: AtraccionService, useValue: atraccionServiceSpy },
        { provide: NotificationService, useValue: notificationServiceSpy }
      ]
    }).compileComponents();
  });

  const setupComponent = async (turnoResult: TurnoResponseDTO | null = null, shouldError = false) => {
    if (shouldError) {
      cajaServiceSpy.obtenerTurnoActivo.mockReturnValue(throwError(() => new Error('Error')));
    } else {
      cajaServiceSpy.obtenerTurnoActivo.mockReturnValue(of(turnoResult));
    }

    fixture = TestBed.createComponent(TaquillaPosComponent);
    component = fixture.componentInstance;
    vi.spyOn(component.colaEmisionService, 'sincronizarVentaBackend').mockReturnValue(of(null));
    fixture.detectChanges();
    await fixture.whenStable();
  };

  it('should automatically display AperturaCajaModalComponent when active turno is null', async () => {
    await setupComponent(null);

    expect(component).toBeTruthy();
    expect(component.mostrarModalApertura()).toBe(true);

    const modal = fixture.debugElement.query(By.css('app-apertura-caja-modal'));
    expect(modal).toBeTruthy();
  });

  it('should automatically display AperturaCajaModalComponent when API call fails', async () => {
    await setupComponent(null, true);

    expect(component.mostrarModalApertura()).toBe(true);
    const modal = fixture.debugElement.query(By.css('app-apertura-caja-modal'));
    expect(modal).toBeTruthy();
  });

  it('should not display modal if active shift is ABIERTO and compute expected cash', async () => {
    await setupComponent(mockTurno);

    expect(component.mostrarModalApertura()).toBe(false);
    expect(component.turnoActual()).toEqual(mockTurno);
    expect(component.montoEsperadoArqueo()).toBe(200000); // 80000 + 120000

    const modal = fixture.debugElement.query(By.css('app-apertura-caja-modal'));
    expect(modal).toBeFalsy();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Turno #42');
  });

  it('should hide modal and update turnoActual when onTurnoIniciado is called', async () => {
    await setupComponent(null);
    expect(component.mostrarModalApertura()).toBe(true);

    component.onTurnoIniciado(mockTurno);
    fixture.detectChanges();

    expect(component.mostrarModalApertura()).toBe(false);
    expect(component.turnoActual()).toEqual(mockTurno);

    const modal = fixture.debugElement.query(By.css('app-apertura-caja-modal'));
    expect(modal).toBeFalsy();
  });

  it('should display arqueo modal when clicking "Arqueo / Cerrar Caja"', async () => {
    await setupComponent(mockTurno);

    expect(component.mostrarModalArqueo()).toBe(false);
    component.iniciarArqueo();
    fixture.detectChanges();

    expect(component.mostrarModalArqueo()).toBe(true);
    const arqueoModal = fixture.debugElement.query(By.css('app-arqueo-caja-modal'));
    expect(arqueoModal).toBeTruthy();
  });

  it('should close arqueo modal when cancel is triggered', async () => {
    await setupComponent(mockTurno);
    component.iniciarArqueo();
    fixture.detectChanges();

    expect(component.mostrarModalArqueo()).toBe(true);

    const arqueoModal = fixture.debugElement.query(By.css('app-arqueo-caja-modal'));
    arqueoModal.triggerEventHandler('cancelar', null);
    fixture.detectChanges();

    expect(component.mostrarModalArqueo()).toBe(false);
  });

  it('should process arqueo confirmation, close shift, and show apertura modal', async () => {
    await setupComponent(mockTurno);
    cajaServiceSpy.cerrarTurno.mockReturnValue(of({ ...mockTurno, estado: 'CERRADO' }));

    component.iniciarArqueo();
    fixture.detectChanges();

    const mockResultadoArqueo: ResultadoArqueoDTO = {
      idTurno: 42,
      montoEsperado: 200000,
      totalFisico: 200000,
      diferencia: 0,
      estadoBalance: 'CUADRADO',
      desglose: []
    };

    component.onArqueoConfirmado(mockResultadoArqueo);

    expect(cajaServiceSpy.registrarArqueo).toHaveBeenCalledWith(42, mockResultadoArqueo);
    expect(cajaServiceSpy.cerrarTurno).toHaveBeenCalledWith({
      idTurno: 42,
      montoFinal: 200000,
      totalEfectivoReal: 200000,
      observaciones: undefined,
      diferencia: 0,
      justificacion: undefined
    });
    expect(component.mostrarModalArqueo()).toBe(false);
    expect(component.turnoActual()).toBeNull();
    expect(component.mostrarModalApertura()).toBe(true);
    expect(notificationServiceSpy.success).toHaveBeenCalled();
  });

  it('should handle error when closing shift with arqueo', async () => {
    await setupComponent(mockTurno);
    cajaServiceSpy.cerrarTurno.mockReturnValue(throwError(() => ({
      error: { mensaje: 'Error de prueba al cerrar caja' }
    })));

    const mockResultadoArqueo: ResultadoArqueoDTO = {
      idTurno: 42,
      montoEsperado: 200000,
      totalFisico: 180000,
      diferencia: -20000,
      estadoBalance: 'FALTANTE',
      justificacion: 'Faltante justificado de 20k',
      desglose: []
    };

    component.onArqueoConfirmado(mockResultadoArqueo);

    expect(notificationServiceSpy.error).toHaveBeenCalledWith('Error de prueba al cerrar caja');
    expect(component.turnoActual()).not.toBeNull();
  });

  it('should call logout on button click', async () => {
    await setupComponent(mockTurno);
    component.logout();
    expect(authServiceSpy.logout).toHaveBeenCalled();
  });

  it('should render user name and initials in bottom dock and station status', async () => {
    await setupComponent(mockTurno);
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Taquillero Principal');
    expect(compiled.textContent).toContain('TP');
    expect(compiled.textContent).toContain('Taquillero');
  });

  describe('Búsqueda y Formulario Reactivo de Cliente', () => {
    it('should not search when document length is less than 5 characters', async () => {
      vi.useFakeTimers();
      await setupComponent(mockTurno);
      clienteServiceSpy.buscarPorDocumento.mockClear();

      component.clienteForm.get('numeroDocumento')!.setValue('1234');
      vi.advanceTimersByTime(400);

      expect(clienteServiceSpy.buscarPorDocumento).not.toHaveBeenCalled();
      vi.useRealTimers();
    });

    it('should debounce search by 300ms for valid document numbers', async () => {
      vi.useFakeTimers();
      await setupComponent(mockTurno);
      clienteServiceSpy.buscarPorDocumento.mockClear();
      clienteServiceSpy.buscarPorDocumento.mockReturnValue(of(mockCliente));

      component.clienteForm.get('numeroDocumento')!.setValue('1098765432');

      // Before debounce completes (e.g. 200ms)
      vi.advanceTimersByTime(200);
      expect(clienteServiceSpy.buscarPorDocumento).not.toHaveBeenCalled();

      // After debounce completes (another 150ms => total 350ms)
      vi.advanceTimersByTime(150);
      expect(clienteServiceSpy.buscarPorDocumento).toHaveBeenCalledWith('1098765432');
      vi.useRealTimers();
    });

    it('should autocomplete client data and display Cliente Registrado badge when client is found', async () => {
      vi.useFakeTimers();
      await setupComponent(mockTurno);
      clienteServiceSpy.buscarPorDocumento.mockReturnValue(of(mockCliente));

      component.clienteForm.get('numeroDocumento')!.setValue('1098765432');
      vi.advanceTimersByTime(350);
      fixture.detectChanges();

      expect(component.clienteSeleccionado()).toEqual(mockCliente);
      expect(component.esClienteNuevo()).toBe(false);
      expect(component.clienteForm.get('nombreCompleto')?.value).toBe('María Gómez');
      expect(component.clienteForm.get('telefono')?.value).toBe('3109876543');
      expect(component.clienteForm.get('correo')?.value).toBe('maria.gomez@example.com');

      const badgeRegistrado = fixture.debugElement.query(By.css('[data-testid="badge-cliente-registrado"]'));
      expect(badgeRegistrado).toBeTruthy();
      expect(badgeRegistrado.nativeElement.textContent).toContain('Cliente Registrado');
      vi.useRealTimers();
    });

    it('should set esClienteNuevo to true and clear inputs when client is not found (404/null)', async () => {
      vi.useFakeTimers();
      await setupComponent(mockTurno);
      clienteServiceSpy.buscarPorDocumento.mockReturnValue(of(null));

      // Pre-set values in form to verify clearing
      component.clienteForm.patchValue({
        nombreCompleto: 'Nombre Previo',
        telefono: '3000000000',
        correo: 'previo@test.com'
      });

      component.clienteForm.get('numeroDocumento')!.setValue('99999999');
      vi.advanceTimersByTime(350);
      fixture.detectChanges();

      expect(component.clienteSeleccionado()).toBeNull();
      expect(component.esClienteNuevo()).toBe(true);
      expect(component.clienteForm.get('nombreCompleto')?.value).toBe('');
      expect(component.clienteForm.get('telefono')?.value).toBe('');
      expect(component.clienteForm.get('correo')?.value).toBe('');

      const badgeNuevo = fixture.debugElement.query(By.css('[data-testid="badge-nuevo-cliente"]'));
      expect(badgeNuevo).toBeTruthy();
      expect(badgeNuevo.nativeElement.textContent).toContain('Nuevo Cliente');
      vi.useRealTimers();
    });

    it('should reset client form, minors list, and signals when limpiarCliente is called', async () => {
      vi.useFakeTimers();
      await setupComponent(mockTurno);
      clienteServiceSpy.buscarPorDocumento.mockReturnValue(of(mockCliente));

      component.clienteForm.get('numeroDocumento')!.setValue('1098765432');
      vi.advanceTimersByTime(350);
      fixture.detectChanges();

      expect(component.clienteSeleccionado()).toBeTruthy();
      expect(component.menoresOrden().length).toBe(1);

      component.limpiarCliente();
      fixture.detectChanges();

      expect(component.clienteSeleccionado()).toBeNull();
      expect(component.esClienteNuevo()).toBe(false);
      expect(component.buscandoCliente()).toBe(false);
      expect(component.menoresOrden()).toEqual([]);
      expect(component.clienteForm.get('numeroDocumento')?.value).toBe('');
      expect(component.clienteForm.get('nombreCompleto')?.value).toBe('');
      expect(component.clienteForm.get('telefono')?.value).toBe('');
      expect(component.clienteForm.get('correo')?.value).toBe('');
      vi.useRealTimers();
    });

    it('should synchronize minors into menoresOrden when client is found', async () => {
      vi.useFakeTimers();
      await setupComponent(mockTurno);
      clienteServiceSpy.buscarPorDocumento.mockReturnValue(of(mockCliente));

      component.clienteForm.get('numeroDocumento')!.setValue('1098765432');
      vi.advanceTimersByTime(350);
      fixture.detectChanges();

      expect(component.menoresOrden()).toEqual(mockCliente.menores!);
      vi.useRealTimers();
    });

    it('should call limpiarCliente when clicking Limpiar button', async () => {
      await setupComponent(mockTurno);
      const limpiarSpy = vi.spyOn(component, 'limpiarCliente');

      const btnLimpiar = fixture.debugElement.query(By.css('[data-testid="btn-limpiar"]'));
      expect(btnLimpiar).toBeTruthy();
      btnLimpiar.nativeElement.click();

      expect(limpiarSpy).toHaveBeenCalled();
    });
  });

  describe('Atajos de Teclado (HU-15.12)', () => {
    it('should trigger F2 shortcut to focus document input and notify', async () => {
      await setupComponent(mockTurno);
      const enfocarSpy = vi.spyOn(component, 'enfocarBuscarCliente');

      const event = new KeyboardEvent('keydown', { key: 'F2', cancelable: true });
      window.dispatchEvent(event);
      fixture.detectChanges();

      expect(enfocarSpy).toHaveBeenCalled();
      expect(notificationServiceSpy.info).toHaveBeenCalledWith('Atajo F2: Campo de documento de cliente enfocado.');
    });

    it('should trigger F4 shortcut to open caja modal when caja is closed', async () => {
      await setupComponent(null);
      // Close modal first to test re-opening with F4
      component.mostrarModalApertura.set(false);
      fixture.detectChanges();

      const event = new KeyboardEvent('keydown', { key: 'F4', cancelable: true });
      window.dispatchEvent(event);
      fixture.detectChanges();

      expect(component.mostrarModalApertura()).toBe(true);
    });

    it('should trigger F4 shortcut and show info notification if caja is already open', async () => {
      await setupComponent(mockTurno);

      const event = new KeyboardEvent('keydown', { key: 'F4', cancelable: true });
      window.dispatchEvent(event);
      fixture.detectChanges();

      expect(notificationServiceSpy.info).toHaveBeenCalledWith('El turno de caja actual ya se encuentra abierto.');
    });

    it('should trigger F8 shortcut to launch arqueo modal when caja is open', async () => {
      await setupComponent(mockTurno);
      const arqueoSpy = vi.spyOn(component, 'iniciarArqueo');

      const event = new KeyboardEvent('keydown', { key: 'F8', cancelable: true });
      window.dispatchEvent(event);
      fixture.detectChanges();

      expect(arqueoSpy).toHaveBeenCalled();
      expect(component.mostrarModalArqueo()).toBe(true);
    });

    it('should trigger F8 shortcut and show warn notification if caja is closed', async () => {
      await setupComponent(null);
      component.mostrarModalApertura.set(false);
      fixture.detectChanges();

      const event = new KeyboardEvent('keydown', { key: 'F8', cancelable: true });
      window.dispatchEvent(event);
      fixture.detectChanges();

      expect(notificationServiceSpy.warn).toHaveBeenCalledWith('Debe tener un turno de caja abierto para realizar el arqueo.');
    });

    it('should trigger shortcut methods when clicking header shortcut badges', async () => {
      await setupComponent(mockTurno);
      const enfocarSpy = vi.spyOn(component, 'enfocarBuscarCliente');
      const arqueoSpy = vi.spyOn(component, 'arqueoCajaShortcut');

      const badgeF2 = fixture.debugElement.query(By.css('[data-testid="shortcut-badge-f2"]'));
      expect(badgeF2).toBeTruthy();
      badgeF2.nativeElement.click();
      expect(enfocarSpy).toHaveBeenCalled();

      const badgeF8 = fixture.debugElement.query(By.css('[data-testid="shortcut-badge-f8"]'));
      expect(badgeF8).toBeTruthy();
      badgeF8.nativeElement.click();
      expect(arqueoSpy).toHaveBeenCalled();
    });

    it('should ignore keyboard shortcuts when a blocking modal is open', async () => {
      await setupComponent(mockTurno);
      component.mostrarModalArqueo.set(true);
      const enfocarSpy = vi.spyOn(component, 'enfocarBuscarCliente');

      const event = new KeyboardEvent('keydown', { key: 'F2', cancelable: true });
      window.dispatchEvent(event);
      fixture.detectChanges();

      expect(enfocarSpy).not.toHaveBeenCalled();

      // Also verify when apertura modal is active
      component.mostrarModalArqueo.set(false);
      component.mostrarModalApertura.set(true);
      fixture.detectChanges();

      window.dispatchEvent(event);
      fixture.detectChanges();

      expect(enfocarSpy).not.toHaveBeenCalled();
    });
  });

  describe('Catálogo de Atracciones y Pre-Orden (CA-01)', () => {
    it('should load and display attractions from AtraccionService on init', async () => {
      await setupComponent(mockTurno);
      expect(atraccionServiceSpy.getCatalogoVenta).toHaveBeenCalled();
      expect(component.atracciones().length).toBe(2);

      const catalogoComponent = fixture.debugElement.query(By.css('app-catalogo-atracciones'));
      expect(catalogoComponent).toBeTruthy();
    });

    it('should add selected attraction and modality to itemsSeleccionados and calculate total', async () => {
      await setupComponent(mockTurno);

      const seleccion: SeleccionCatalogoPOS = {
        atraccion: mockAtraccion1,
        modalidad: {
          tipo: 'TEMPORIZADA',
          etiqueta: '15 min',
          valor: 15,
          precio: 9000
        }
      };

      component.onAtraccionSeleccionada(seleccion);
      fixture.detectChanges();

      expect(component.itemsSeleccionados().length).toBe(1);
      expect(component.totalOrden()).toBe(9000);
      expect(notificationServiceSpy.success).toHaveBeenCalledWith(
        expect.stringContaining('Inflable Gigante')
      );

      const totalEl = fixture.debugElement.query(By.css('[data-testid="total-orden"]'));
      expect(totalEl.nativeElement.textContent).toContain('$9.000');
    });

    it('should remove item from order when clicking remove button', async () => {
      await setupComponent(mockTurno);

      component.itemsSeleccionados.set([
        {
          atraccion: mockAtraccion1,
          modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 }
        },
        {
          atraccion: mockAtraccion2,
          modalidad: { tipo: 'EVENTOS_CAIDAS', etiqueta: '3 caídas', valor: 3, precio: 10000 }
        }
      ]);
      fixture.detectChanges();

      expect(component.itemsSeleccionados().length).toBe(2);
      expect(component.totalOrden()).toBe(19000);

      const btnQuitar = fixture.debugElement.query(By.css('[data-testid="btn-quitar-item-0"]'));
      expect(btnQuitar).toBeTruthy();
      btnQuitar.nativeElement.click();
      fixture.detectChanges();

      expect(component.itemsSeleccionados().length).toBe(1);
      expect(component.itemsSeleccionados()[0].atraccion.id).toBe(2);
      expect(component.totalOrden()).toBe(10000);
    });

    it('should clear all items in order when clicking Vaciar', async () => {
      await setupComponent(mockTurno);

      component.itemsSeleccionados.set([
        {
          atraccion: mockAtraccion1,
          modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 }
        }
      ]);
      fixture.detectChanges();

      const btnVaciar = fixture.debugElement.query(By.css('[data-testid="btn-limpiar-orden"]'));
      expect(btnVaciar).toBeTruthy();
      btnVaciar.nativeElement.click();
      fixture.detectChanges();

      expect(component.itemsSeleccionados().length).toBe(0);
      expect(component.totalOrden()).toBe(0);

      const vaciaMsg = fixture.debugElement.query(By.css('[data-testid="orden-vacia"]'));
      expect(vaciaMsg).toBeTruthy();
    });

    it('should preassign minor automatically if only one minor is present in order', async () => {
      await setupComponent(mockTurno);
      component.menoresOrden.set([{ idMenor: 99, nombreCompleto: 'Mateo', edad: 4 }]);

      const seleccion: SeleccionCatalogoPOS = {
        atraccion: mockAtraccion1,
        modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 }
      };

      component.onAtraccionSeleccionada(seleccion);
      fixture.detectChanges();

      expect(component.itemsSeleccionados().length).toBe(1);
      expect(component.itemsSeleccionados()[0].menorAsignado?.nombreCompleto).toBe('Mateo');
      expect(component.itemsSeleccionados()[0].cantidad).toBe(1);
    });

    it('should increment item quantity in cart and recalculate totalOrden', async () => {
      await setupComponent(mockTurno);

      component.itemsSeleccionados.set([
        {
          atraccion: mockAtraccion1,
          modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
          cantidad: 1
        }
      ]);
      fixture.detectChanges();

      const btnInc = fixture.debugElement.query(By.css('[data-testid="btn-incrementar-0"]'));
      btnInc.nativeElement.click();
      fixture.detectChanges();

      expect(component.itemsSeleccionados()[0].cantidad).toBe(2);
      expect(component.totalOrden()).toBe(18000);
    });

    it('should update assigned minor through 1-click minor chip in cart', async () => {
      await setupComponent(mockTurno);
      component.menoresOrden.set([
        { idMenor: 1, nombreCompleto: 'Lucas Gómez', edad: 5 },
        { idMenor: 2, nombreCompleto: 'Sofía Gómez', edad: 8 }
      ]);
      component.itemsSeleccionados.set([
        {
          atraccion: mockAtraccion1,
          modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
          cantidad: 1,
          menorAsignado: null
        }
      ]);
      fixture.detectChanges();

      const chipSofia = fixture.debugElement.query(By.css('[data-testid="chip-menor-item-0-2"]'));
      expect(chipSofia).toBeTruthy();
      chipSofia.nativeElement.click();
      fixture.detectChanges();

      expect(component.itemsSeleccionados()[0].menorAsignado?.nombreCompleto).toBe('Sofía Gómez');
    });

    it('should handle error when loading attractions catalogue fails', async () => {
      atraccionServiceSpy.getCatalogoVenta.mockReturnValue(throwError(() => new Error('Error al cargar')));
      await setupComponent(mockTurno);

      expect(component.atracciones()).toEqual([]);
      expect(notificationServiceSpy.error).toHaveBeenCalledWith('Error al cargar el catálogo de atracciones.');
    });

    it('should directly process payment in 1 click without opening modal or window.print when liquidarOrden is triggered', async () => {
      await setupComponent(mockTurno);
      const printSpy = vi.spyOn(component.printService, 'imprimirOrden');

      component.itemsSeleccionados.set([
        {
          atraccion: mockAtraccion1,
          modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
          cantidad: 1
        }
      ]);
      fixture.detectChanges();

      const resumen: ResumenLiquidacionPOS = {
        items: component.itemsSeleccionados(),
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      component.onLiquidarOrden(resumen);
      fixture.detectChanges();

      expect(component.itemsSeleccionados().length).toBe(0);
      expect(printSpy).not.toHaveBeenCalled();
      expect(component.printService.ordenEnImpresion()?.granTotal).toBe(9000);
      expect(component.mostrarColaEmision()).toBe(true);
    });

    it('should complete sale, notify success, and clear itemsSeleccionados when onPagoConfirmado is called', async () => {
      await setupComponent(mockTurno);

      component.itemsSeleccionados.set([
        {
          atraccion: mockAtraccion1,
          modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
          cantidad: 1
        }
      ]);
      fixture.detectChanges();

      const resumen: ResumenLiquidacionPOS = {
        items: component.itemsSeleccionados(),
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      component.onPagoConfirmado(resumen);
      fixture.detectChanges();

      expect(component.itemsSeleccionados().length).toBe(0);
      expect(component.boletasGeneradas().length).toBe(1);
      expect(component.boletasGeneradas()[0].codigoBoleta).toContain('TDN-');
      expect(component.boletasGeneradas()[0].atraccionNombre).toBe('Inflable Gigante');
      expect(notificationServiceSpy.success).toHaveBeenCalledWith(
        expect.stringContaining('Orden liquidada exitosamente')
      );
    });

    it('[SCRUM-368] HU-19.09: should map generated tickets into application state on payment confirmation', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.limpiarTodo();

      component.clienteForm.patchValue({
        numeroDocumento: '1094888999',
        nombreCompleto: 'María Cardona',
        telefono: '3109998888',
        correo: 'maria@ejemplo.com'
      });

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 2,
            menorAsignado: { idMenor: 5, nombreCompleto: 'Sofía', edad: 6 }
          }
        ],
        totalBoletas: 2,
        subtotal: 15126,
        porcentajeIva: 19,
        impuestos: 2874,
        granTotal: 18000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 20000,
        cambio: 2000
      };

      component.onPagoConfirmado(resumen);
      fixture.detectChanges();

      // Verificar que el estado reactivo expone las boletas generadas
      const boletas = component.boletasGeneradas();
      expect(boletas.length).toBe(2);
      expect(boletas[0].clienteNombre).toBe('María Cardona');
      expect(boletas[0].clienteDocumento).toBe('1094888999');
      expect(boletas[0].menorNombre).toBe('Sofía');
      expect(boletas[0].atraccionNombre).toBe('Inflable Gigante');
      expect(boletas[0].codigoBoleta).toContain('TDN-1-');
      expect(boletas[0].uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
      expect(boletas[0].codigoQr).toBe(boletas[0].uuid);
      expect(boletas[0].estado).toBe('PENDIENTE');

      // Verificar que se renderizan en el panel de emisión física
      const itemTicket0 = fixture.debugElement.query(By.css('[data-testid="ticket-generado-0"]'));
      expect(itemTicket0).toBeTruthy();
      expect(itemTicket0.nativeElement.textContent).toContain('Inflable Gigante');
      expect(itemTicket0.nativeElement.textContent).toContain('Sofía');
      expect(itemTicket0.nativeElement.textContent).toContain(boletas[0].codigoBoleta);
    });

    it('[SCRUM-373] HU-20.07: should render QR carousel for pending orders and navigate tickets prior to emission', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.limpiarTodo();

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 2,
            menorAsignado: { idMenor: 1, nombreCompleto: 'Lucas', edad: 5 }
          }
        ],
        totalBoletas: 2,
        subtotal: 15126,
        porcentajeIva: 19,
        impuestos: 2874,
        granTotal: 18000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 20000,
        cambio: 2000
      };

      component.onPagoConfirmado(resumen);
      fixture.detectChanges();

      const orden = component.colaEmisionService.ordenReciente()!;
      expect(orden).toBeTruthy();
      expect(orden.boletas.length).toBe(2);

      // Carousel element rendered
      const carrusel = fixture.debugElement.query(By.css(`[data-testid="carrusel-qr-orden-${orden.idOrden}"]`));
      expect(carrusel).toBeTruthy();

      // Counter should show Boleta 1 de 2
      const contador = fixture.debugElement.query(By.css('[data-testid="carrusel-contador-boletas"]'));
      expect(contador.nativeElement.textContent).toContain('Boleta 1 de 2');

      // QrViewer component rendered inside carousel
      const qrViewer = fixture.debugElement.query(By.css('app-qr-viewer'));
      expect(qrViewer).toBeTruthy();

      // Navigation: Click next button
      const btnNext = fixture.debugElement.query(By.css('[data-testid="btn-carrusel-next"]'));
      btnNext.nativeElement.click();
      fixture.detectChanges();

      expect(component.obtenerIndiceCarrusel(orden.idOrden, 2)).toBe(1);
      expect(contador.nativeElement.textContent).toContain('Boleta 2 de 2');

      // Navigation via dot
      const dot0 = fixture.debugElement.query(By.css('[data-testid="btn-carrusel-dot-0"]'));
      dot0.nativeElement.click();
      fixture.detectChanges();

      expect(component.obtenerIndiceCarrusel(orden.idOrden, 2)).toBe(0);
      expect(contador.nativeElement.textContent).toContain('Boleta 1 de 2');

      // Navigation by clicking on second ticket row in summary list
      const ticketRow1 = fixture.debugElement.query(By.css('[data-testid="ticket-generado-1"]'));
      ticketRow1.nativeElement.click();
      fixture.detectChanges();

      expect(component.obtenerIndiceCarrusel(orden.idOrden, 2)).toBe(1);
      expect(contador.nativeElement.textContent).toContain('Boleta 2 de 2');
    });

    it('should ignore duplicate onPagoConfirmado calls while procesandoPago is true and reset on completion', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.limpiarTodo();

      const pendingSync$ = new Subject<VentaResponseDTO | null>();
      const syncSpy = vi
        .spyOn(component.colaEmisionService, 'sincronizarVentaBackend')
        .mockReturnValue(pendingSync$.asObservable());
      const registrarSpy = vi.spyOn(component.colaEmisionService, 'registrarOrdenEnCola');

      const item: SeleccionCatalogoPOS = {
        atraccion: mockAtraccion1,
        modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
        cantidad: 1
      };
      component.itemsSeleccionados.set([item]);
      const resumen: ResumenLiquidacionPOS = {
        items: [item],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      component.onPagoConfirmado(resumen);
      expect(component.procesandoPago()).toBe(true);
      expect(syncSpy).toHaveBeenCalledTimes(1);
      expect(registrarSpy).not.toHaveBeenCalled();

      // Re-entry while payment is in-flight must be ignored
      component.onPagoConfirmado(resumen);
      expect(syncSpy).toHaveBeenCalledTimes(1);

      pendingSync$.next({
        idVenta: 905,
        subtotal: 7563,
        impuestos: 1437,
        montoTotal: 9000,
        montoRecibido: 10000,
        cambio: 1000,
        boletas: []
      });
      pendingSync$.complete();
      expect(component.procesandoPago()).toBe(false);
      expect(registrarSpy).toHaveBeenCalledTimes(1);
    });

    it('should warn cashier and continue sale as walk-in when registrarCliente fails', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.limpiarTodo();

      clienteServiceSpy.registrarCliente.mockReturnValue(throwError(() => new Error('HTTP 500')));
      vi.spyOn(component.colaEmisionService, 'sincronizarVentaBackend').mockReturnValue(of(null));

      component.clienteSeleccionado.set(null);
      component.esClienteNuevo.set(true);
      component.clienteForm.patchValue({
        numeroDocumento: '1094555666',
        nombreCompleto: 'Luis Pérez',
        telefono: '3112223344',
        correo: 'luis@ejemplo.com'
      });

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      component.onPagoConfirmado(resumen);

      expect(notificationServiceSpy.warn).toHaveBeenCalledWith(
        'No se pudo registrar el cliente en el servidor; la venta continuará como cliente de mostrador.'
      );
      expect(component.boletasGeneradas().length).toBe(1);
    });

    it('should allow adding attraction even when aggregate quantity in cart exceeds capacity', async () => {
      await setupComponent(mockTurno);
      // mockAtraccion2 has cap=5, ninosActivos=1 => 4 available spots
      component.itemsSeleccionados.set([
        {
          atraccion: mockAtraccion2,
          modalidad: { tipo: 'EVENTOS_CAIDAS', etiqueta: '3 caídas', valor: 3, precio: 10000 },
          cantidad: 4
        }
      ]);

      const selectionToAdd: SeleccionCatalogoPOS = {
        atraccion: mockAtraccion2,
        modalidad: { tipo: 'EVENTOS_CAIDAS', etiqueta: '5 caídas', valor: 5, precio: 15000 },
        cantidad: 1
      };

      component.onAtraccionSeleccionada(selectionToAdd);

      expect(component.itemsSeleccionados().length).toBe(2);
      expect(notificationServiceSpy.warn).not.toHaveBeenCalled();
    });

    it('should clean menorAsignado from cart items when the child is removed from menoresOrden', async () => {
      await setupComponent(mockTurno);
      const child1 = { idMenor: 101, nombreCompleto: 'Santi Pérez', edad: 4 };
      const child2 = { idMenor: 102, nombreCompleto: 'Valentina Pérez', edad: 7 };

      component.menoresOrden.set([child1, child2]);
      component.itemsSeleccionados.set([
        {
          atraccion: mockAtraccion1,
          modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
          cantidad: 1,
          menorAsignado: child1
        },
        {
          atraccion: mockAtraccion2,
          modalidad: { tipo: 'EVENTOS_CAIDAS', etiqueta: '3 caídas', valor: 3, precio: 10000 },
          cantidad: 1,
          menorAsignado: child2
        }
      ]);

      // Remove child1, keeping only child2
      component.onMenoresOrdenChange([child2]);

      expect(component.menoresOrden().length).toBe(1);
      expect(component.itemsSeleccionados()[0].menorAsignado).toBeNull();
      expect(component.itemsSeleccionados()[1].menorAsignado).toEqual(child2);
    });

    it('should reset customer form and menoresOrden after payment confirmation and clear emission queue on shift close', async () => {
      await setupComponent(mockTurno);
      component.clienteForm.patchValue({
        numeroDocumento: '12345678',
        nombreCompleto: 'Carlos Ruiz',
        telefono: '3001112233'
      });
      component.menoresOrden.set([{ idMenor: 1, nombreCompleto: 'Leo Ruiz', edad: 5 }]);

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      component.onPagoConfirmado(resumen);

      expect(component.clienteForm.get('numeroDocumento')?.value).toBe('');
      expect(component.clienteForm.get('nombreCompleto')?.value).toBe('');
      expect(component.menoresOrden().length).toBe(0);
      expect(component.colaEmisionService.ordenes().length).toBeGreaterThan(0);

      // Now close shift via arqueo
      cajaServiceSpy.cerrarTurno.mockReturnValue(of({ ...mockTurno, estado: 'CERRADO' }));
      component.onArqueoConfirmado({
        idTurno: 42,
        montoEsperado: 159000,
        totalFisico: 159000,
        diferencia: 0,
        estadoBalance: 'CUADRADO',
        justificacion: '',
        desglose: []
      });
      expect(component.colaEmisionService.ordenes().length).toBe(0);
      expect(component.colaEmisionService.historialTicketsTurno().length).toBe(0);
    });
  });

  describe('Impresión Térmica POS (HU-21.05, HU-21.06, HU-21.07)', () => {
    let windowPrintSpy: ReturnType<typeof vi.spyOn>;

    beforeEach(() => {
      windowPrintSpy = vi.spyOn(window, 'print').mockImplementation(() => {});
    });

    afterEach(() => {
      windowPrintSpy.mockRestore();
    });

    it('should prepare order in printService without opening window.print automatically upon onPagoConfirmado (HU-21.06)', async () => {
      await setupComponent(mockTurno);
      const printSpy = vi.spyOn(component.printService, 'imprimirOrden');

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      component.onPagoConfirmado(resumen);

      expect(printSpy).not.toHaveBeenCalled();
      expect(windowPrintSpy).not.toHaveBeenCalled();
      const ordenPreparada = component.printService.ordenEnImpresion();
      expect(ordenPreparada?.granTotal).toBe(9000);
      expect(ordenPreparada?.boletas.length).toBe(1);
      expect(notificationServiceSpy.success).toHaveBeenCalledWith(
        expect.stringContaining('Orden liquidada exitosamente')
      );
    });

    it('should hide screen UI elements with .no-print and render ticket print template in .only-print container (HU-21.07)', async () => {
      await setupComponent(mockTurno);

      const header = fixture.debugElement.query(By.css('header.no-print'));
      const seccionCliente = fixture.debugElement.query(By.css('section.no-print'));
      const main = fixture.debugElement.query(By.css('main.no-print'));
      const footer = fixture.debugElement.query(By.css('footer.no-print'));

      expect(header).toBeTruthy();
      expect(seccionCliente).toBeTruthy();
      expect(main).toBeTruthy();
      expect(footer).toBeTruthy();

      const printContainer = fixture.debugElement.query(By.css('[data-testid="contenedor-impresion-pos"]'));
      expect(printContainer).toBeTruthy();
      expect(printContainer.nativeElement.classList.contains('only-print')).toBe(true);

      const printTemplate = fixture.debugElement.query(By.css('app-ticket-print-template'));
      expect(printTemplate).toBeTruthy();
    });

    it('should allow manual re-printing of an order from the emission queue', async () => {
      await setupComponent(mockTurno);
      const printSpy = vi.spyOn(component.printService, 'imprimirOrden');

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      const orden = component.colaEmisionService.encolarVenta(resumen, 'Juan Pérez');
      component.mostrarColaEmision.set(true);
      fixture.detectChanges();

      const btnReimprimir = fixture.debugElement.query(By.css(`[data-testid="btn-imprimir-orden-${orden.idOrden}"]`));
      expect(btnReimprimir).toBeTruthy();
      btnReimprimir.nativeElement.click();

      expect(printSpy).toHaveBeenCalledWith(orden);
      expect(windowPrintSpy).toHaveBeenCalled();
      expect(notificationServiceSpy.info).toHaveBeenCalledWith(
        expect.stringContaining(`Enviando orden #${orden.idOrden} a impresión`)
      );
    });

    it('should allow changing thermal paper width between 80mm and 58mm (HU-21.05)', async () => {
      await setupComponent(mockTurno);

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      component.colaEmisionService.encolarVenta(resumen, 'Juan Pérez');
      component.mostrarColaEmision.set(true);
      fixture.detectChanges();

      const btn58 = fixture.debugElement.query(By.css('[data-testid="btn-ancho-58mm"]'));
      const btn80 = fixture.debugElement.query(By.css('[data-testid="btn-ancho-80mm"]'));
      expect(btn58).toBeTruthy();
      expect(btn80).toBeTruthy();

      btn58.nativeElement.click();
      expect(component.printService.anchoPapelMm()).toBe(58);
      expect(notificationServiceSpy.info).toHaveBeenCalledWith(
        expect.stringContaining('58mm')
      );

      btn80.nativeElement.click();
      expect(component.printService.anchoPapelMm()).toBe(80);
      expect(notificationServiceSpy.info).toHaveBeenCalledWith(
        expect.stringContaining('80mm')
      );
    });
  });

  describe('Reimpresión Auditada de Boletas (HU-22.06, HU-22.07, HU-22.08)', () => {
    const mockResumenReimp: ResumenLiquidacionPOS = {
      items: [
        {
          atraccion: mockAtraccion1,
          modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
          cantidad: 1
        }
      ],
      totalBoletas: 1,
      subtotal: 7563,
      porcentajeIva: 19,
      impuestos: 1437,
      granTotal: 9000,
      metodoPago: 'EFECTIVO',
      montoRecibido: 10000,
      cambio: 1000
    };

    it('should display "Reimprimir última boleta" button in header when shift is active and tickets exist (HU-22.07 / SCRUM-383)', async () => {
      await setupComponent(mockTurno);

      // Initially no tickets emitted -> button not visible
      let btnReimp = fixture.debugElement.query(By.css('[data-testid="btn-reimprimir-ultima-boleta"]'));
      expect(btnReimp).toBeNull();

      // Enqueue a sale -> ticket emitted
      component.colaEmisionService.encolarVenta(mockResumenReimp, 'Carlos Rojas');
      fixture.detectChanges();

      btnReimp = fixture.debugElement.query(By.css('[data-testid="btn-reimprimir-ultima-boleta"]'));
      expect(btnReimp).toBeTruthy();
    });

    it('should open ReimpresionModalComponent when clicking "Reimprimir última boleta" button', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.encolarVenta(mockResumenReimp, 'Carlos Rojas');
      fixture.detectChanges();

      const btnReimp = fixture.debugElement.query(By.css('[data-testid="btn-reimprimir-ultima-boleta"]'));
      btnReimp.nativeElement.click();
      fixture.detectChanges();

      expect(component.mostrarModalReimpresion()).toBe(true);
      expect(component.ticketPendienteReimpresion()).toBeTruthy();
      expect(component.ticketPendienteReimpresion()?.atraccionNombre).toBe('Inflable Gigante');

      const modalEl = fixture.debugElement.query(By.css('app-reimpresion-modal'));
      expect(modalEl).toBeTruthy();
    });

    it('should process confirmed re-print: invoke ticketReimpresionService, print single ticket with ** REIMPRESIÓN ** and notify with toast (HU-22.08 / SCRUM-384)', async () => {
      await setupComponent(mockTurno);
      const orden = component.colaEmisionService.encolarVenta(mockResumenReimp, 'Carlos Rojas');
      const ticketObjetivo = orden.boletas[0];

      const reimpServiceSpy = vi.spyOn(component.ticketReimpresionService, 'solicitarReimpresion').mockReturnValue(of({
        idLog: 'LOG-999',
        ticketUuid: ticketObjetivo.uuid!,
        codigoBoleta: ticketObjetivo.codigoBoleta,
        motivo: 'Atasco de papel',
        marcaImpresion: '** REIMPRESIÓN **',
        fechaReimpresion: '2026-11-02T19:30:00Z'
      }));

      const printBoletasSpy = vi.spyOn(component.printService, 'imprimirBoletas');

      component.abrirModalReimpresionBoleta(ticketObjetivo);
      expect(component.mostrarModalReimpresion()).toBe(true);

      component.onConfirmarReimpresion({
        ticket: ticketObjetivo,
        motivo: 'Atasco de papel',
        codigoMotivo: 'ATASCO_PAPEL'
      });
      fixture.detectChanges();

      expect(reimpServiceSpy).toHaveBeenCalledWith(ticketObjetivo, { motivo: 'Atasco de papel' });
      expect(printBoletasSpy).toHaveBeenCalled();

      const boletasImpresas = printBoletasSpy.mock.calls[0][0];
      expect(boletasImpresas.length).toBe(1);
      expect(boletasImpresas[0].esReimpresion).toBe(true);
      expect(boletasImpresas[0].marcaImpresion).toBe('** REIMPRESIÓN **');

      expect(notificationServiceSpy.success).toHaveBeenCalledWith(
        expect.stringContaining('Reimpresión registrada (#LOG-999)')
      );
      expect(notificationServiceSpy.success).toHaveBeenCalledWith(
        expect.stringContaining('Atasco de papel')
      );

      expect(component.mostrarModalReimpresion()).toBe(false);
      expect(component.ticketPendienteReimpresion()).toBeNull();
    });

    it('should notify error toast if server responds with 409 Conflict when ticket is consumed', async () => {
      await setupComponent(mockTurno);
      const orden = component.colaEmisionService.encolarVenta(mockResumenReimp, 'Carlos Rojas');
      const ticketObjetivo = orden.boletas[0];

      vi.spyOn(component.ticketReimpresionService, 'solicitarReimpresion').mockReturnValue(
        throwError(() => new HttpErrorResponse({
          status: 409,
          statusText: 'Conflict',
          error: { message: 'La boleta ya fue consumida en la atracción.' }
        }))
      );

      component.onConfirmarReimpresion({
        ticket: ticketObjetivo,
        motivo: 'Falta de papel',
        codigoMotivo: 'FALTA_PAPEL'
      });
      fixture.detectChanges();

      expect(notificationServiceSpy.error).toHaveBeenCalledWith(
        expect.stringContaining('ya fue consumida')
      );
      expect(component.procesandoReimpresion()).toBe(false);
    });

    it('should allow re-printing an individual ticket from the carousel button', async () => {
      await setupComponent(mockTurno);
      const orden = component.colaEmisionService.encolarVenta(mockResumenReimp, 'Carlos Rojas');
      component.mostrarColaEmision.set(true);
      fixture.detectChanges();

      const btnReimpCarrusel = fixture.debugElement.query(By.css('[data-testid="btn-reimprimir-boleta-carrusel"]'));
      expect(btnReimpCarrusel).toBeTruthy();

      btnReimpCarrusel.nativeElement.click();
      fixture.detectChanges();

      expect(component.mostrarModalReimpresion()).toBe(true);
      expect(component.ticketPendienteReimpresion()?.codigoBoleta).toBe(orden.boletas[0].codigoBoleta);
    });
  });

  describe('Consulta de Boletas en POS (HU-23.04, HU-23.05, HU-23.06)', () => {
    it('should open ConsultaTicketsComponent modal when clicking "Consultar Boletas" button in header', async () => {
      await setupComponent(mockTurno);

      const btnConsultar = fixture.debugElement.query(By.css('[data-testid="btn-abrir-consulta-tickets"]'));
      expect(btnConsultar).toBeTruthy();

      btnConsultar.nativeElement.click();
      fixture.detectChanges();

      expect(component.mostrarConsultaTickets()).toBe(true);

      const modalConsulta = fixture.debugElement.query(By.css('[data-testid="modal-consulta-tickets"]'));
      expect(modalConsulta).toBeTruthy();

      const compConsulta = fixture.debugElement.query(By.css('app-consulta-tickets'));
      expect(compConsulta).toBeTruthy();
    });

    it('should connect reimprimirTicket from ConsultaTicketsComponent to abrirModalReimpresionBoleta', async () => {
      await setupComponent(mockTurno);
      component.mostrarConsultaTickets.set(true);
      fixture.detectChanges();

      const testTicket: Ticket = {
        codigoBoleta: 'TDN-TEST-123',
        atraccionId: 1,
        atraccionNombre: 'Inflable Gigante',
        modalidadEtiqueta: '15 min',
        menorNombre: 'Leo',
        precioUnitario: 9000,
        estado: 'PAGADO'
      };

      const consultaCompEl = fixture.debugElement.query(By.css('app-consulta-tickets'));
      expect(consultaCompEl).toBeTruthy();
      const consultaComp = consultaCompEl.componentInstance;

      consultaComp.reimprimirTicket.emit(testTicket);
      fixture.detectChanges();

      expect(component.mostrarModalReimpresion()).toBe(true);
      expect(component.ticketPendienteReimpresion()?.codigoBoleta).toBe('TDN-TEST-123');
    });
  });

  describe('Cabina POS Rápida: Niño Activo, Smart Stacking, Atajos y Post-Venta', () => {
    it('should preassign active minor when multiple minors exist and stack repeated items', async () => {
      await setupComponent(mockTurno);
      const lucas = { idMenor: 1, nombreCompleto: 'Lucas Gómez', edad: 5 };
      const sofia = { idMenor: 2, nombreCompleto: 'Sofía Gómez', edad: 8 };
      component.menoresOrden.set([lucas, sofia]);
      component.menorActivo.set(sofia);
      fixture.detectChanges();

      const seleccion: SeleccionCatalogoPOS = {
        atraccion: mockAtraccion1,
        modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 }
      };

      component.onAtraccionSeleccionada(seleccion);
      component.onAtraccionSeleccionada(seleccion);
      fixture.detectChanges();

      expect(component.itemsSeleccionados().length).toBe(1);
      expect(component.itemsSeleccionados()[0].cantidad).toBe(2);
      expect(component.itemsSeleccionados()[0].menorAsignado?.nombreCompleto).toBe('Sofía Gómez');
    });

    it('should toggle extended client fields with btn-editar-cliente for registered clients', async () => {
      vi.useFakeTimers();
      await setupComponent(mockTurno);
      clienteServiceSpy.buscarPorDocumento.mockReturnValue(of(mockCliente));

      component.clienteForm.get('numeroDocumento')!.setValue('1098765432');
      vi.advanceTimersByTime(350);
      fixture.detectChanges();

      expect(fixture.debugElement.query(By.css('[data-testid="input-nombre"]'))).toBeNull();

      const btnEditar = fixture.debugElement.query(By.css('[data-testid="btn-editar-cliente"]'));
      expect(btnEditar).toBeTruthy();
      btnEditar.nativeElement.click();
      fixture.detectChanges();

      expect(fixture.debugElement.query(By.css('[data-testid="input-nombre"]'))).toBeTruthy();
      vi.useRealTimers();
    });

    it('should support F3, Alt+2, F9 and F10 keyboard shortcuts', async () => {
      await setupComponent(mockTurno);
      component.itemsSeleccionados.set([
        {
          atraccion: mockAtraccion1,
          modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
          cantidad: 1
        }
      ]);
      fixture.detectChanges();

      // F3 focuses catalog search
      const catalogSearch = fixture.debugElement.query(By.css('[data-testid="input-buscar-catalogo"]')).nativeElement as HTMLInputElement;
      const focusSearchSpy = vi.spyOn(catalogSearch, 'focus');
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F3', cancelable: true }));
      expect(focusSearchSpy).toHaveBeenCalled();

      // Alt+2 selects TARJETA_DEBITO
      window.dispatchEvent(new KeyboardEvent('keydown', { key: '2', altKey: true, cancelable: true }));
      fixture.detectChanges();
      expect(component.posCartRef?.metodoPago()).toBe('TARJETA_DEBITO');

      // F9 submits payment immediately since TARJETA_DEBITO is valid
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F9', cancelable: true }));
      fixture.detectChanges();
      expect(component.itemsSeleccionados().length).toBe(0);
      expect(component.mostrarColaEmision()).toBe(true);

      // F10 opens ConsultaTickets modal
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', cancelable: true }));
      fixture.detectChanges();
      expect(component.mostrarConsultaTickets()).toBe(true);
    });

    it('should print and deliver order in 1 click via btn-imprimir-entregar-*', async () => {
      await setupComponent(mockTurno);
      const printSpy = vi.spyOn(component.printService, 'imprimirOrden');
      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      const orden = component.colaEmisionService.encolarVenta(resumen, 'Ana');
      component.mostrarColaEmision.set(true);
      fixture.detectChanges();

      const btnImprimirEntregar = fixture.debugElement.query(
        By.css(`[data-testid="btn-imprimir-entregar-${orden.idOrden}"]`)
      );
      expect(btnImprimirEntregar).toBeTruthy();
      btnImprimirEntregar.nativeElement.click();
      fixture.detectChanges();

      expect(printSpy).toHaveBeenCalledWith(orden);
      expect(component.colaEmisionService.cantidadOrdenesPendientes()).toBe(0);
      expect(component.mostrarColaEmision()).toBe(false);
    });

    it('should automatically print when autoImprimirAlCobrar toggle is enabled', async () => {
      await setupComponent(mockTurno);
      vi.spyOn(component.colaEmisionService, 'sincronizarVentaBackend').mockReturnValue(of(null));
      const printSpy = vi.spyOn(component.printService, 'imprimirOrden');
      component.autoImprimirAlCobrar.set(true);

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'TARJETA_DEBITO',
        montoRecibido: 9000,
        cambio: 0
      };

      component.onPagoConfirmado(resumen);
      fixture.detectChanges();

      expect(printSpy).toHaveBeenCalledTimes(1);
      expect(component.colaEmisionService.cantidadOrdenesPendientes()).toBe(0);
    });
  });

  describe('Hora aproximada de ingreso y factura térmica (Aforo lleno)', () => {
    it('debe mostrar los badges de ingreso aproximado en Cola de Emisión y carrusel cuando la boleta es diferida', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.limpiarTodo();

      const atraccionLlena: Atraccion = {
        ...mockAtraccion1,
        ninosActivos: 15,
        aforoDisponible: 0,
        tieneCupo: false,
        horaProximoIngreso: '2026-06-01T16:10:00',
        ingresoTexto: '16:10 (aprox.)'
      };

      const resumenLleno: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: atraccionLlena,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      component.colaEmisionService.encolarVenta(resumenLleno, 'Ana Torres');
      component.mostrarColaEmision.set(true);
      fixture.detectChanges();

      const badgeCola = fixture.debugElement.query(By.css('[data-testid="cola-ingreso-aprox-0"]'));
      expect(badgeCola).toBeTruthy();
      expect(badgeCola.nativeElement.textContent).toContain('16:10 (aprox.)');

      const badgeCarrusel = fixture.debugElement.query(By.css('[data-testid="carrusel-ingreso-aprox"]'));
      expect(badgeCarrusel).toBeTruthy();
      expect(badgeCarrusel.nativeElement.textContent).toContain('16:10 (aprox.)');
    });

    it('onPagoConfirmado debe esperar la confirmación del backend antes de encolar, limpiar carrito y habilitar impresión', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.limpiarTodo();
      component.autoImprimirAlCobrar.set(true);

      const syncSubject = new Subject<VentaResponseDTO | null>();
      vi.spyOn(component.colaEmisionService, 'sincronizarVentaBackend').mockReturnValue(
        syncSubject.asObservable()
      );

      const printSpy = vi.spyOn(component.printService, 'imprimirOrden');
      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: {
              ...mockAtraccion1,
              ninosActivos: 15,
              aforoDisponible: 0,
              tieneCupo: false,
              ingresoTexto: 'PRÓXIMO TURNO'
            },
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 7563,
        porcentajeIva: 19,
        impuestos: 1437,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };
      component.itemsSeleccionados.set(resumen.items);

      component.onPagoConfirmado(resumen);
      expect(component.procesandoPago()).toBe(true);
      expect(component.colaEmisionService.ordenes().length).toBe(0);
      expect(component.itemsSeleccionados().length).toBe(1);
      expect(printSpy).not.toHaveBeenCalled();

      syncSubject.next({
        idVenta: 901,
        subtotal: 7563,
        impuestos: 1437,
        montoTotal: 9000,
        montoRecibido: 10000,
        cambio: 1000,
        boletas: [
          {
            codigoBoleta: 'SRV-901',
            horaIngresoEstimada: '2026-06-01T16:25:00',
            ingresoTexto: '16:25 (aprox.)'
          }
        ]
      });
      syncSubject.complete();

      expect(component.procesandoPago()).toBe(false);
      expect(component.itemsSeleccionados().length).toBe(0);
      expect(printSpy).toHaveBeenCalledTimes(1);
      const ordenImpresa = printSpy.mock.calls[0][0];
      expect(ordenImpresa.ventaId).toBe(901);
      expect(ordenImpresa.boletas[0].ingresoTexto).toBe('16:25 (aprox.)');
    });

    it('onPagoConfirmado debe conservar el carrito intacto y no encolar boletas si el servidor rechaza la venta', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.limpiarTodo();
      const recaudadoInicial = component.turnoActual()?.totalRecaudado ?? 0;

      vi.spyOn(component.colaEmisionService, 'sincronizarVentaBackend').mockReturnValue(
        throwError(() => ({ error: { mensaje: 'Aforo agotado' } }))
      );
      const printSpy = vi.spyOn(component.printService, 'imprimirOrden');

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 9000,
        porcentajeIva: 0,
        impuestos: 0,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };
      component.itemsSeleccionados.set(resumen.items);

      component.onPagoConfirmado(resumen);

      expect(component.procesandoPago()).toBe(false);
      expect(component.colaEmisionService.ordenes().length).toBe(0);
      expect(component.itemsSeleccionados().length).toBe(1);
      expect(component.turnoActual()?.totalRecaudado ?? 0).toBe(recaudadoInicial);
      expect(printSpy).not.toHaveBeenCalled();
      expect(notificationServiceSpy.error).toHaveBeenCalledWith(
        expect.stringContaining('Aforo agotado')
      );
    });

    it('reimprimirOrdenFisica debe imprimir usando los datos reconciliados de la orden en cola', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.limpiarTodo();

      const ordenReconciliada = component.colaEmisionService.encolarVenta(
        {
          items: [
            {
              atraccion: mockAtraccion1,
              modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
              cantidad: 1
            }
          ],
          totalBoletas: 1,
          subtotal: 7563,
          porcentajeIva: 19,
          impuestos: 1437,
          granTotal: 9000,
          metodoPago: 'EFECTIVO',
          montoRecibido: 10000,
          cambio: 1000
        },
        'Cliente Demo'
      );
      component.colaEmisionService.reconciliarOrdenConBackend(ordenReconciliada.idOrden, {
        idVenta: 902,
        idOrden: ordenReconciliada.idOrden,
        subtotal: 7563,
        impuestos: 1437,
        montoTotal: 9000,
        montoRecibido: 10000,
        cambio: 1000,
        boletas: [
          {
            uuid: ordenReconciliada.boletas[0].uuid,
            codigoBoleta: 'SRV-902',
            horaIngresoEstimada: '2026-06-01T16:40:00',
            ingresoTexto: '16:40 (aprox.)'
          }
        ]
      });

      const printSpy = vi.spyOn(component.printService, 'imprimirOrden');
      component.imprimirYEntregarOrden(ordenReconciliada);

      expect(printSpy).toHaveBeenCalledTimes(1);
      const ordenImpresa = printSpy.mock.calls[0][0];
      expect(ordenImpresa.ventaId).toBe(902);
      expect(ordenImpresa.boletas[0].ingresoTexto).toBe('16:40 (aprox.)');
      expect(component.colaEmisionService.cantidadOrdenesPendientes()).toBe(0);
    });
  });

  describe('Fidelidad de Factura con Configuración del Administrador', () => {
    it('debe sincronizar configuración del Admin al iniciar, actualizar porcentajeIva en POS y reaccionar a CONFIGURACION_ACTUALIZADA por WebSocket', async () => {
      const configService = TestBed.inject(ConfiguracionService);
      const getConfigSpy = vi.spyOn(configService, 'getConfiguracion').mockReturnValue(
        of({
          id: 1,
          nombreComercial: 'Mundo Infantil Admin',
          razonSocial: 'Mundo Infantil SAS',
          nit: '901.999.888-1',
          direccion: 'Av. Principal # 10',
          telefono: '3112223344',
          ciudad: 'Cali',
          politicasSeguridad: 'Medias obligatorias en castillo.',
          anchoPapelMm: 58,
          mensajePie: 'Gracias por elegirnos',
          tiempoGraciaGeneralSegundos: 60,
          aplicaImpuesto: true,
          porcentajeImpuesto: 8
        })
      );

      await setupComponent(mockTurno);

      expect(getConfigSpy).toHaveBeenCalled();
      expect(component.porcentajeIvaConfig()).toBe(8);
      expect(component.printService.anchoPapelMm()).toBe(58);

      const printTemplate = fixture.debugElement.query(By.css('.only-print app-ticket-print-template'));
      expect(printTemplate).toBeTruthy();

      // Simular actualización posterior desde Administración vía WebSocket
      getConfigSpy.mockReturnValue(
        of({
          id: 1,
          nombreComercial: 'Territorio Renovado',
          razonSocial: 'Territorio SAS',
          nit: '900.000.111-2',
          direccion: 'Calle Nueva # 1',
          telefono: '3205556677',
          ciudad: 'Bogotá',
          politicasSeguridad: 'Regla actualizada Admin.',
          anchoPapelMm: 80,
          mensajePie: 'Hasta pronto',
          tiempoGraciaGeneralSegundos: 90,
          aplicaImpuesto: false,
          porcentajeImpuesto: 0
        })
      );

      const wsService = TestBed.inject(WebSocketService);
      wsService.emitOccupancyEvent({
        tipo: 'CONFIGURACION_ACTUALIZADA',
        atraccionId: 0,
        ninosActivos: 0
      });
      fixture.detectChanges();

      expect(component.porcentajeIvaConfig()).toBe(0);
      expect(component.printService.anchoPapelMm()).toBe(80);
      expect(component.printService.configParque()?.nombreComercial).toBe('Territorio Renovado');
      expect(notificationServiceSpy.info).toHaveBeenCalledWith(
        'Configuración de facturación actualizada por Administración.'
      );
    });

    it('debe omitir la hoja de factura por defecto en Taquilla POS y permitir activarla/sincronizarla desde carrito y cola', async () => {
      await setupComponent(mockTurno);
      component.colaEmisionService.limpiarTodo();

      const resumen: ResumenLiquidacionPOS = {
        items: [
          {
            atraccion: mockAtraccion1,
            modalidad: { tipo: 'TEMPORIZADA', etiqueta: '15 min', valor: 15, precio: 9000 },
            cantidad: 1
          }
        ],
        totalBoletas: 1,
        subtotal: 9000,
        porcentajeIva: 0,
        impuestos: 0,
        granTotal: 9000,
        metodoPago: 'EFECTIVO',
        montoRecibido: 10000,
        cambio: 1000
      };

      component.colaEmisionService.encolarVenta(resumen, 'Luis Gómez');
      component.itemsSeleccionados.set(resumen.items);
      component.mostrarColaEmision.set(true);
      fixture.detectChanges();

      // Por defecto, solo se renderiza la boleta QR y se omite la factura
      expect(component.printService.incluirFactura()).toBe(false);
      expect(fixture.debugElement.query(By.css('[data-testid="print-ticket-sheet-0"]'))).toBeTruthy();
      expect(fixture.debugElement.query(By.css('[data-testid="print-invoice-sheet"]'))).toBeFalsy();

      const toggleCart = fixture.debugElement.query(By.css('[data-testid="toggle-incluir-factura"]'))
        .nativeElement as HTMLInputElement;
      const toggleCola = fixture.debugElement.query(By.css('[data-testid="toggle-incluir-factura-cola"]'))
        .nativeElement as HTMLButtonElement;

      expect(toggleCart.checked).toBe(false);
      expect(toggleCola.getAttribute('aria-pressed')).toBe('false');

      // Activar desde el botón en Cola de Emisión
      toggleCola.click();
      fixture.detectChanges();

      expect(component.printService.incluirFactura()).toBe(true);
      expect(toggleCart.checked).toBe(true);
      expect(toggleCola.getAttribute('aria-pressed')).toBe('true');
      expect(fixture.debugElement.query(By.css('[data-testid="print-invoice-sheet"]'))).toBeTruthy();

      // Desactivar desde el checkbox del Carrito
      toggleCart.checked = false;
      toggleCart.dispatchEvent(new Event('change'));
      fixture.detectChanges();

      expect(component.printService.incluirFactura()).toBe(false);
      expect(toggleCola.getAttribute('aria-pressed')).toBe('false');
      expect(fixture.debugElement.query(By.css('[data-testid="print-invoice-sheet"]'))).toBeFalsy();

      localStorage.removeItem('tdn_pos_incluir_factura');
    });
  });
});
