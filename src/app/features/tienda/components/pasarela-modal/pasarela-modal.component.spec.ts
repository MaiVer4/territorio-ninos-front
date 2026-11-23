import { ComponentFixture, TestBed } from '@angular/core/testing';
import { PasarelaModalComponent } from './pasarela-modal.component';

describe('PasarelaModalComponent', () => {
  let component: PasarelaModalComponent;
  let fixture: ComponentFixture<PasarelaModalComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PasarelaModalComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(PasarelaModalComponent);
    component = fixture.componentInstance;
    component.totalPagar = 25000;
    fixture.detectChanges();
  });

  it('no debe emitir pagoCompletado si el modal se destruye antes de finalizar el temporizador', () => {
    vi.useFakeTimers();
    const emitSpy = vi.spyOn(component.pagoCompletado, 'emit');

    component.simularPago();
    expect(component.procesando()).toBe(true);

    fixture.destroy();
    vi.advanceTimersByTime(1500);

    expect(emitSpy).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it('debe emitir pagoCompletado tras completar el temporizador cuando sigue montado', () => {
    vi.useFakeTimers();
    const emitSpy = vi.spyOn(component.pagoCompletado, 'emit');

    component.metodoSeleccionado.set('PSE');
    component.simularPago();
    vi.advanceTimersByTime(1300);

    expect(component.procesando()).toBe(false);
    expect(emitSpy).toHaveBeenCalledWith(expect.objectContaining({ metodo: 'PSE' }));
    vi.useRealTimers();
  });

  it('no debe emitir cancelar mientras procesando() es true y debe emitir cuando está inactivo', () => {
    vi.useFakeTimers();
    const cancelSpy = vi.spyOn(component.cancelar, 'emit');

    component.intentarCancelar();
    expect(cancelSpy).toHaveBeenCalledTimes(1);

    component.simularPago();
    expect(component.procesando()).toBe(true);

    component.intentarCancelar();
    expect(cancelSpy).toHaveBeenCalledTimes(1);

    fixture.destroy();
    vi.useRealTimers();
  });

  it('no debe iniciar simularPago si los datos del método elegido son inválidos', () => {
    component.metodoSeleccionado.set('NEQUI');
    component.telefonoNequi.set('123');
    expect(component.datosPagoValidos()).toBe(false);
    component.simularPago();
    expect(component.procesando()).toBe(false);

    component.metodoSeleccionado.set('TARJETA');
    component.numeroTarjeta.set('1234');
    expect(component.datosPagoValidos()).toBe(false);
    component.simularPago();
    expect(component.procesando()).toBe(false);
  });

  it('debe rechazar tarjeta expirada o totalPagar menor o igual a cero', () => {
    component.metodoSeleccionado.set('TARJETA');
    component.expTarjeta.set('01/20');
    expect(component.datosPagoValidos()).toBe(false);

    component.expTarjeta.set('12/29');
    expect(component.datosPagoValidos()).toBe(true);

    component.totalPagar = 0;
    expect(component.datosPagoValidos()).toBe(false);
  });
});
