import {
  Directive,
  ElementRef,
  Input,
  OnChanges,
  SimpleChanges,
  inject
} from '@angular/core';

/**
 * Ejecuta una micro-transición vertical (150ms WAAPI) cuando cambia un valor numérico
 * sin provocar saltos de ancho ni distracciones bajo prefers-reduced-motion.
 */
@Directive({
  selector: '[appNumericPulse]',
  standalone: true
})
export class NumericPulseDirective implements OnChanges {
  private readonly el = inject(ElementRef<HTMLElement>);

  @Input('appNumericPulse') value: unknown;

  ngOnChanges(changes: SimpleChanges): void {
    const change = changes['value'];
    if (!change || change.firstChange || change.currentValue === change.previousValue) {
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const node = this.el.nativeElement;
    if (prefersReduced || typeof node.animate !== 'function') {
      return;
    }

    node.animate(
      [
        { transform: 'translateY(-4px)', opacity: 0.55 },
        { transform: 'translateY(0)', opacity: 1 }
      ],
      {
        duration: 150,
        easing: 'cubic-bezier(0.16, 1, 0.3, 1)'
      }
    );
  }
}
