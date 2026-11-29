import { Injectable } from '@angular/core';
import { environment } from '../../../environments/environment';

/**
 * Servicio centralizado de logging para evitar exposición de trazas en consola de producción.
 */
@Injectable({
  providedIn: 'root'
})
export class LoggerService {
  private production = environment.production;

  setProductionForTesting(value: boolean): void {
    this.production = value;
  }

  debug(...args: unknown[]): void {
    if (!this.production) {
      console.debug(...args);
    }
  }

  info(...args: unknown[]): void {
    if (!this.production) {
      console.info(...args);
    }
  }

  warn(...args: unknown[]): void {
    if (!this.production) {
      console.warn(...args);
    }
  }

  error(...args: unknown[]): void {
    if (!this.production) {
      console.error(...args);
    }
  }
}
