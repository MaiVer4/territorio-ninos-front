import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { AtraccionesComponent } from './atracciones.component';

describe('AtraccionesComponent', () => {
  let component: AtraccionesComponent;
  let fixture: ComponentFixture<AtraccionesComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AtraccionesComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideNoopAnimations()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AtraccionesComponent);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create', async () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    expect(req.request.params.get('incluirInactivas')).toBe('true');
    req.flush([]);
    await fixture.whenStable();

    expect(component).toBeTruthy();
    expect(component.cargando()).toBe(false);
    expect(component.errorCarga()).toBeNull();
  });

  it('debe cargar y renderizar las atracciones reales devueltas por el backend', async () => {
    fixture.detectChanges();

    const req = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    expect(req.request.params.get('incluirInactivas')).toBe('true');
    req.flush([
      {
        id: 1,
        nombre: 'Castillo Inflable',
        tipo: 'TIEMPO',
        estado: 'ACTIVO',
        capacidadMaxima: 15,
        tarifaMinuto: 1000,
        duracionMinutosBase: 15
      },
      {
        id: 2,
        nombre: 'Toro Mecánico',
        tipo: 'EVENTOS_CAIDAS',
        estado: 'ACTIVO',
        capacidadMaxima: 1,
        caidasLimite: 3,
        tarifaMinuto: 8000
      }
    ]);

    const tarifaReqs = httpMock.match(r => r.url.includes('/tarifas-'));
    tarifaReqs.forEach(tReq => tReq.flush([]));

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.atracciones().length).toBe(2);
    expect(component.cargando()).toBe(false);
    expect(component.errorCarga()).toBeNull();
    const html = fixture.nativeElement.textContent as string;
    expect(html).toContain('Castillo Inflable');
    expect(html).toContain('Toro Mecánico');
  });

  it('debe mostrar tarjeta de error con botón Reintentar ante fallo de red en lugar del empty state', async () => {
    fixture.detectChanges();

    const req = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    req.flush(null, { status: 0, statusText: 'Unknown Error' });

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.cargando()).toBe(false);
    expect(component.errorCarga()).toBeTruthy();
    const htmlError = fixture.nativeElement.textContent as string;
    expect(htmlError).toContain('No pudimos cargar las atracciones');
    expect(htmlError).not.toContain('No hay atracciones registradas');

    const retryBtn = Array.from(
      fixture.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>
    ).find(b => b.textContent?.includes('Reintentar'));
    expect(retryBtn).toBeTruthy();

    retryBtn!.click();
    fixture.detectChanges();

    const retryReq = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    retryReq.flush([
      {
        id: 5,
        nombre: 'Barco Pirata',
        tipo: 'TIEMPO',
        estado: 'ACTIVO',
        capacidadMaxima: 12,
        tarifaMinuto: 1200,
        duracionMinutosBase: 15
      }
    ]);

    const tarifaReqs = httpMock.match(r => r.url.includes('/tarifas-'));
    tarifaReqs.forEach(tReq => tReq.flush([]));

    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.errorCarga()).toBeNull();
    expect(component.atracciones().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Barco Pirata');
  });

  it('debe filtrar por estado y mostrar badges para los 4 estados', async () => {
    fixture.detectChanges();

    const req = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    req.flush([
      { id: 1, nombre: 'Atracción Activa', tipo: 'TEMPORIZADA', estado: 'ACTIVO', capacidadMaxima: 10, tarifaMinuto: 1000, duracionMinutosBase: 15 },
      { id: 2, nombre: 'Atracción Inactiva', tipo: 'TEMPORIZADA', estado: 'INACTIVO', capacidadMaxima: 10, tarifaMinuto: 1000, duracionMinutosBase: 15 },
      { id: 3, nombre: 'Atracción Mant', tipo: 'TEMPORIZADA', estado: 'MANTENIMIENTO', capacidadMaxima: 10, tarifaMinuto: 1000, duracionMinutosBase: 15 },
      { id: 4, nombre: 'Atracción Fuera', tipo: 'TEMPORIZADA', estado: 'FUERA_DE_SERVICIO', capacidadMaxima: 10, tarifaMinuto: 1000, duracionMinutosBase: 15 }
    ]);
    httpMock.match(r => r.url.includes('/tarifas-')).forEach(tReq => tReq.flush([]));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('[data-testid="badge-estado-1"]')?.textContent).toContain('Activa');
    expect(fixture.nativeElement.querySelector('[data-testid="badge-estado-2"]')?.textContent).toContain('Inactiva');
    expect(fixture.nativeElement.querySelector('[data-testid="badge-estado-3"]')?.textContent).toContain('Mantenimiento');
    expect(fixture.nativeElement.querySelector('[data-testid="badge-estado-4"]')?.textContent).toContain('Fuera de servicio');

    const btnInactivas = fixture.nativeElement.querySelector('[data-testid="filtro-estado-INACTIVO"]') as HTMLButtonElement;
    btnInactivas.click();
    fixture.detectChanges();

    expect(component.atraccionesFiltradas().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Atracción Inactiva');
    expect(fixture.nativeElement.textContent).not.toContain('Atracción Activa');
  });

  it('debe permitir toggle rápido ACTIVO <-> INACTIVO en 1 clic cuando no hay advertencias', async () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    req.flush([
      { id: 10, nombre: 'Piscina', tipo: 'TEMPORIZADA', estado: 'ACTIVO', capacidadMaxima: 10, tarifaMinuto: 1000, duracionMinutosBase: 15, ocupacionActiva: 0, tieneOperarioAsignado: false }
    ]);
    httpMock.match(r => r.url.includes('/tarifas-')).forEach(tReq => tReq.flush([]));
    fixture.detectChanges();

    const btnToggle = fixture.nativeElement.querySelector('[data-testid="btn-toggle-estado-10"]') as HTMLButtonElement;
    expect(btnToggle.textContent).toContain('Desactivar');
    btnToggle.click();

    const patchReq = httpMock.expectOne(r => r.url.includes('/atracciones/10/estado') && r.method === 'PATCH');
    expect(patchReq.request.params.get('estado')).toBe('INACTIVO');
    patchReq.flush({ id: 10, nombre: 'Piscina', estado: 'INACTIVO', ocupacionActiva: 0, tieneOperarioAsignado: false, reportesAbiertos: 0 });
    fixture.detectChanges();

    expect(component.atracciones()[0].estado).toBe('INACTIVO');
    expect(btnToggle.textContent).toContain('Activar');
  });

  it('debe permitir cambiar estado vía selector a MANTENIMIENTO', async () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    req.flush([
      { id: 11, nombre: 'Inflable', tipo: 'TEMPORIZADA', estado: 'ACTIVO', capacidadMaxima: 10, tarifaMinuto: 1000, duracionMinutosBase: 15 }
    ]);
    httpMock.match(r => r.url.includes('/tarifas-')).forEach(tReq => tReq.flush([]));
    fixture.detectChanges();

    const select = fixture.nativeElement.querySelector('[data-testid="select-estado-11"]') as HTMLSelectElement;
    select.value = 'MANTENIMIENTO';
    select.dispatchEvent(new Event('change'));

    const patchReq = httpMock.expectOne(r => r.url.includes('/atracciones/11/estado') && r.method === 'PATCH');
    expect(patchReq.request.params.get('estado')).toBe('MANTENIMIENTO');
    patchReq.flush({ id: 11, nombre: 'Inflable', estado: 'MANTENIMIENTO' });
    fixture.detectChanges();

    expect(component.atracciones()[0].estado).toBe('MANTENIMIENTO');
  });

  it('debe pedir confirmación preventiva al desactivar si hay niños jugando u operario asignado', async () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    req.flush([
      { id: 12, nombre: 'Trampolín', tipo: 'TEMPORIZADA', estado: 'ACTIVO', capacidadMaxima: 10, tarifaMinuto: 1000, duracionMinutosBase: 15, ocupacionActiva: 3, tieneOperarioAsignado: true }
    ]);
    httpMock.match(r => r.url.includes('/tarifas-')).forEach(tReq => tReq.flush([]));
    fixture.detectChanges();

    const btnToggle = fixture.nativeElement.querySelector('[data-testid="btn-toggle-estado-12"]') as HTMLButtonElement;
    btnToggle.click();
    fixture.detectChanges();

    httpMock.expectNone(r => r.url.includes('/atracciones/12/estado'));
    const modal = fixture.nativeElement.querySelector('[data-testid="modal-confirmar-estado"]');
    expect(modal).toBeTruthy();
    expect(modal.textContent).toContain('3 niño(s) jugando');
    expect(modal.textContent).toContain('operario asignado');
    expect(modal.textContent).toContain('estación con operación activa');

    const btnConfirmar = fixture.nativeElement.querySelector('[data-testid="btn-confirmar-estado"]') as HTMLButtonElement;
    expect(btnConfirmar.textContent).toContain('Confirmar y bloquear ingresos');
    btnConfirmar.click();

    const patchReq = httpMock.expectOne(r => r.url.includes('/atracciones/12/estado') && r.method === 'PATCH');
    expect(patchReq.request.params.get('estado')).toBe('INACTIVO');
    patchReq.flush({ id: 12, nombre: 'Trampolín', estado: 'INACTIVO', ocupacionActiva: 3, tieneOperarioAsignado: true, reportesAbiertos: 0 });
    fixture.detectChanges();

    expect(component.atracciones()[0].estado).toBe('INACTIVO');
  });

  it('debe pedir confirmación preventiva al reactivar si existen reportes abiertos', async () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    req.flush([
      { id: 13, nombre: 'Toro', tipo: 'EVENTOS_CAIDAS', estado: 'FUERA_DE_SERVICIO', capacidadMaxima: 1, tarifaMinuto: 5000, duracionMinutosBase: 15, reportesAbiertos: 2 }
    ]);
    httpMock.match(r => r.url.includes('/tarifas-')).forEach(tReq => tReq.flush([]));
    fixture.detectChanges();

    const btnToggle = fixture.nativeElement.querySelector('[data-testid="btn-toggle-estado-13"]') as HTMLButtonElement;
    btnToggle.click();
    fixture.detectChanges();

    httpMock.expectNone(r => r.url.includes('/atracciones/13/estado'));
    const modal = fixture.nativeElement.querySelector('[data-testid="modal-confirmar-estado"]');
    expect(modal).toBeTruthy();
    expect(modal.textContent).toContain('2 reporte(s) de daño o novedad abierto(s)');

    const btnConfirmar = fixture.nativeElement.querySelector('[data-testid="btn-confirmar-estado"]') as HTMLButtonElement;
    btnConfirmar.click();

    const patchReq = httpMock.expectOne(r => r.url.includes('/atracciones/13/estado') && r.method === 'PATCH');
    expect(patchReq.request.params.get('estado')).toBe('ACTIVO');
    patchReq.flush({ id: 13, nombre: 'Toro', estado: 'ACTIVO', reportesAbiertos: 2 });
    fixture.detectChanges();

    expect(component.atracciones()[0].estado).toBe('ACTIVO');
  });

  it('debe mostrar exactamente el mismo precio base en vista tarjetas y vista tabla', async () => {
    fixture.detectChanges();
    const req = httpMock.expectOne(r => r.url.endsWith('/atracciones'));
    req.flush([
      { id: 15, nombre: 'Inflable Arcoíris', tipo: 'TEMPORIZADA', estado: 'ACTIVO', capacidadMaxima: 12, tarifaMinuto: 1000, duracionMinutosBase: 15, tieneOperarioAsignado: true }
    ]);
    httpMock.match(r => r.url.includes('/tarifas-')).forEach(tReq => tReq.flush([]));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('$15.000');

    component.viewMode.set('table');
    fixture.detectChanges();

    const precioTabla = fixture.nativeElement.querySelector('[data-testid="tabla-precio-base"]')?.textContent;
    expect(precioTabla).toContain('$15.000');
    expect(fixture.nativeElement.textContent).toContain('Operario asignado');
  });
});
