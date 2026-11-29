import { TestBed } from '@angular/core/testing';
import { LoggerService } from './logger.service';

describe('LoggerService', () => {
  let service: LoggerService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(LoggerService);
  });

  it('emite logs cuando no está en producción y los silencia en producción', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    service.setProductionForTesting(false);
    service.warn('aviso dev');
    service.error('error dev');
    expect(warnSpy).toHaveBeenCalledWith('aviso dev');
    expect(errorSpy).toHaveBeenCalledWith('error dev');

    warnSpy.mockClear();
    errorSpy.mockClear();

    service.setProductionForTesting(true);
    service.warn('aviso prod');
    service.error('error prod');
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();

    warnSpy.mockRestore();
    errorSpy.mockRestore();
  });
});
