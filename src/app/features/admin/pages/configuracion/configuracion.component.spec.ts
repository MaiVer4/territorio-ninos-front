import { TestBed, ComponentFixture } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { ConfiguracionComponent } from './configuracion.component';
import { ConfiguracionService } from '../../../../core/services/configuracion.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { of } from 'rxjs';
import { ConfiguracionParque } from '../../../../core/models/configuracion.model';

describe('ConfiguracionComponent', () => {
  let component: ConfiguracionComponent;
  let fixture: ComponentFixture<ConfiguracionComponent>;

  const mockConfig: ConfiguracionParque = {
    id: 1,
    nombreComercial: 'Territorio de Niños',
    razonSocial: 'Territorio de Niños S.A.S.',
    nit: '901.458.789-2',
    direccion: 'Av. Bolívar # 14N-55',
    telefono: '+57 310 456 7890',
    ciudad: 'Armenia, Quindío',
    politicasSeguridad: 'Uso obligatorio de medias antideslizantes.',
    anchoPapelMm: 80,
    mensajePie: '¡Gracias por su visita!',
    tiempoGraciaGeneralSegundos: 60,
    pieTicketLegal: 'Resolución DIAN vigente.'
  };

  let configServiceSpy: {
    getConfiguracion: ReturnType<typeof vi.fn>;
    updateConfiguracion: ReturnType<typeof vi.fn>;
  };
  let notificationSpy: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    configServiceSpy = {
      getConfiguracion: vi.fn().mockReturnValue(of(mockConfig)),
      updateConfiguracion: vi.fn().mockReturnValue(of(mockConfig))
    };
    notificationSpy = {
      success: vi.fn(),
      error: vi.fn()
    };

    TestBed.configureTestingModule({
      imports: [ConfiguracionComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: ConfiguracionService, useValue: configServiceSpy },
        { provide: NotificationService, useValue: notificationSpy }
      ]
    });

    fixture = TestBed.createComponent(ConfiguracionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should be created and load configuration', () => {
    expect(component).toBeTruthy();
    expect(configServiceSpy.getConfiguracion).toHaveBeenCalled();
    expect(component.form.get('nombreComercial')?.value).toBe('Territorio de Niños');
    expect(component.form.get('nit')?.value).toBe('901.458.789-2');
    expect(component.form.get('tiempoGraciaGeneralSegundos')?.value).toBe(60);
  });

  it('should prevent submission when required fields are empty (Escenario 2 HU-13)', () => {
    component.form.patchValue({ nombreComercial: '', nit: '' });
    component.onSubmit();

    expect(configServiceSpy.updateConfiguracion).not.toHaveBeenCalled();
    expect(notificationSpy.error).toHaveBeenCalledWith('Debes completar todos los campos obligatorios del establecimiento.');
  });

  it('should validate and reject negative tiempoGraciaGeneralSegundos (HU-12)', () => {
    component.form.patchValue({ tiempoGraciaGeneralSegundos: -5 });
    expect(component.form.get('tiempoGraciaGeneralSegundos')?.invalid).toBe(true);

    component.onSubmit();
    expect(configServiceSpy.updateConfiguracion).not.toHaveBeenCalled();
  });

  it('should allow quick shortcut buttons to set tiempoGraciaGeneralSegundos (HU-12)', () => {
    component.setTiempoGracia(120);
    expect(component.form.get('tiempoGraciaGeneralSegundos')?.value).toBe(120);
    expect(component.form.get('tiempoGraciaGeneralSegundos')?.valid).toBe(true);
  });

  it('should submit successfully when form is valid (Escenario 1 HU-13)', () => {
    component.form.patchValue({
      nombreComercial: 'Territorio de Niños Armenia',
      nit: '901.458.789-2',
      tiempoGraciaGeneralSegundos: 90
    });

    component.onSubmit();
    expect(configServiceSpy.updateConfiguracion).toHaveBeenCalled();
    const sentPayload = configServiceSpy.updateConfiguracion.mock.calls[0][0];
    expect(sentPayload.tiempoGraciaGeneralSegundos).toBe(90);
    expect(sentPayload.nombreParque).toBe('Territorio de Niños Armenia');
    expect(notificationSpy.success).toHaveBeenCalledWith('Parámetros del parque y boletas guardados exitosamente.');
  });

  it('should dynamically update previewConfig when form values change', () => {
    component.form.patchValue({ nombreComercial: 'Nuevo Parque TDN' });
    expect(component.previewConfig().nombreComercial).toBe('Nuevo Parque TDN');
  });

  it('should include aplicaImpuesto and porcentajeImpuesto on submit and sync PrintService', () => {
    component.setPorcentajeImpuesto(19);
    component.onSubmit();

    const sentPayload = configServiceSpy.updateConfiguracion.mock.calls[0][0];
    expect(sentPayload.aplicaImpuesto).toBe(true);
    expect(sentPayload.porcentajeImpuesto).toBe(19);
  });

  it('should toggle porcentajeImpuesto validators dynamically when aplicaImpuesto changes', () => {
    component.form.patchValue({ aplicaImpuesto: true, porcentajeImpuesto: -1 });
    expect(component.form.get('porcentajeImpuesto')?.hasError('min')).toBe(true);

    component.form.patchValue({ porcentajeImpuesto: 105 });
    expect(component.form.get('porcentajeImpuesto')?.hasError('max')).toBe(true);

    component.form.patchValue({ aplicaImpuesto: false });
    expect(component.form.get('porcentajeImpuesto')?.valid).toBe(true);
    expect(component.form.get('porcentajeImpuesto')?.value).toBe(0);

    component.form.patchValue({ aplicaImpuesto: true, porcentajeImpuesto: 19 });
    expect(component.form.get('porcentajeImpuesto')?.valid).toBe(true);
  });

  it('should preserve existing pieTicketLegal on submit and set aplicaImpuesto false when setPorcentajeImpuesto(0)', () => {
    component.setPorcentajeImpuesto(0);
    expect(component.form.get('aplicaImpuesto')?.value).toBe(false);
    expect(component.form.get('porcentajeImpuesto')?.value).toBe(0);

    component.onSubmit();
    const sentPayload = configServiceSpy.updateConfiguracion.mock.calls[0][0];
    expect(sentPayload.pieTicketLegal).toBe('Resolución DIAN vigente.');
    expect(sentPayload.aplicaImpuesto).toBe(false);
  });
});
