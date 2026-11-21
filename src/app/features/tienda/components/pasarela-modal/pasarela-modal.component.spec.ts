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
});
