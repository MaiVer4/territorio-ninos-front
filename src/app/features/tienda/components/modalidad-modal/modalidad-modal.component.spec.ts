import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ModalidadModalComponent } from './modalidad-modal.component';
import { CatalogoAtraccionOnline } from '../../../../core/models/tienda.model';

describe('ModalidadModalComponent', () => {
  let component: ModalidadModalComponent;
  let fixture: ComponentFixture<ModalidadModalComponent>;

  const atraccionMinutoBase: CatalogoAtraccionOnline = {
    id: 5,
    nombre: 'Zona Libre',
    descripcion: 'Juego libre',
    tipoAtraccion: 'TEMPORIZADA',
    cuposLibres: 10,
    capacidadMaxima: 10,
    edadMinima: 3,
    edadMaxima: 10,
    tarifaMinuto: 1000,
    duracionRecomendadaMinutos: 15,
    tarifasTiempo: [],
    tarifasEvento: []
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ModalidadModalComponent]
    }).compileComponents();

    fixture = TestBed.createComponent(ModalidadModalComponent);
    component = fixture.componentInstance;
  });

  it('debe calcular precioUnitario como tarifaMinuto * duracionBase cuando no hay bloques de tarifa', () => {
    component.atraccion = atraccionMinutoBase;
    fixture.detectChanges();

    expect(component.precioUnitario()).toBe(15000);
    expect(component.totalCalculado()).toBe(15000);

    component.aumentarCantidad();
    expect(component.totalCalculado()).toBe(30000);
  });

  it('debe validar el rango de edad reactivamente al cambiar atraccion o edadMenor', () => {
    component.atraccion = atraccionMinutoBase;
    component.nombreMenor.set('Sofía');
    component.edadMenor.set(2);
    expect(component.edadValida()).toBe(false);
    expect(component.formularioValido()).toBe(false);

    component.edadMenor.set(6);
    expect(component.edadValida()).toBe(true);
    expect(component.formularioValido()).toBe(true);
  });
});
