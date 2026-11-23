import { Pipe, PipeTransform } from '@angular/core';
import { formatearCOP } from '../../core/utils/pos.util';

@Pipe({
  name: 'cop',
  standalone: true,
  pure: true
})
export class CopCurrencyPipe implements PipeTransform {
  transform(valor: number | null | undefined): string {
    return formatearCOP(valor);
  }
}
