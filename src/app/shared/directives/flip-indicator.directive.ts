import {
  AfterViewInit,
  Directive,
  ElementRef,
  Input,
  OnChanges,
  SimpleChanges,
  inject
} from '@angular/core';

interface RelativePos {
  cx: number;
  cy: number;
  width: number;
}

/**
 * Aplica transición FLIP nativa (WAAPI) entre el botón activo previo ([aria-pressed="true"])
 * y el recién seleccionado en coordenadas relativas al contenedor (inmune al scroll) y sin deformar texto.
 */
@Directive({
  selector: '[appFlipIndicator]',
  standalone: true
})
export class FlipIndicatorDirective implements AfterViewInit, OnChanges {
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  @Input('appFlipIndicator') activeKey: unknown;

  private lastPos: RelativePos | null = null;
  private rafId: number | null = null;

  ngAfterViewInit(): void {
    this.lastPos = this.measureActiveRelative();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['activeKey'] || changes['activeKey'].firstChange) {
      return;
    }

    const prevPos = this.lastPos;
    if (this.rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.rafId);
    }

    const schedule =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : (cb: FrameRequestCallback) => window.setTimeout(cb, 0);

    this.rafId = schedule(() => {
      this.rafId = null;
      const nextEl = this.findActiveElement();
      if (!nextEl) {
        this.lastPos = null;
        return;
      }

      const nextPos = this.measureRelativeToHost(nextEl);
      this.lastPos = nextPos;

      if (!prevPos || !nextPos) {
        return;
      }

      const prefersReduced =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (prefersReduced || typeof nextEl.animate !== 'function') {
        return;
      }

      const dx = prevPos.cx - nextPos.cx;
      const dy = prevPos.cy - nextPos.cy;

      if (Math.abs(dx) > 420 || Math.abs(dy) > 120) {
        return;
      }

      if (Math.abs(dx) < 2 && Math.abs(dy) < 2) {
        return;
      }

      nextEl.animate(
        [
          { transform: `translate3d(${dx}px, ${dy}px, 0)` },
          { transform: 'translate3d(0, 0, 0)' }
        ],
        {
          duration: 220,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
        }
      );
    });
  }

  private findActiveElement(): HTMLElement | null {
    return this.host.nativeElement.querySelector('[aria-pressed="true"]');
  }

  private measureRelativeToHost(el: HTMLElement): RelativePos | null {
    const elRect = el.getBoundingClientRect();
    const hostRect = this.host.nativeElement.getBoundingClientRect();
    if (elRect.width === 0) return null;
    return {
      cx: elRect.left - hostRect.left + elRect.width / 2,
      cy: elRect.top - hostRect.top + elRect.height / 2,
      width: elRect.width
    };
  }

  private measureActiveRelative(): RelativePos | null {
    const el = this.findActiveElement();
    return el ? this.measureRelativeToHost(el) : null;
  }
}
