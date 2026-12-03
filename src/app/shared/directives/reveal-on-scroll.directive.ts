import {
  Directive,
  ElementRef,
  Input,
  OnDestroy,
  OnInit,
  inject
} from '@angular/core';

export type RevealVariant = 'ticket' | 'poster' | 'clean';

/**
 * Revela elementos al entrar visiblemente en viewport (y garantiza que nada
 * quede oculto al hacer scroll rápido) respetando prefers-reduced-motion.
 */
@Directive({
  selector: '[appRevealOnScroll]',
  standalone: true
})
export class RevealOnScrollDirective implements OnInit, OnDestroy {
  private readonly el = inject(ElementRef<HTMLElement>);

  @Input() revealDelay = 0;
  @Input() revealVariant: RevealVariant = 'ticket';

  private observer: IntersectionObserver | null = null;
  private scrollCleanup: (() => void) | null = null;

  ngOnInit(): void {
    const node = this.el.nativeElement;
    node.classList.add('tdn-reveal', `tdn-reveal--${this.revealVariant}`);
    node.style.setProperty('--tdn-reveal-delay', `${Math.max(0, this.revealDelay)}ms`);

    const prefersReduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const alreadyInOrAboveViewport =
      typeof window !== 'undefined' &&
      node.getBoundingClientRect().top < window.innerHeight * 0.90;

    if (prefersReduced || typeof IntersectionObserver === 'undefined' || alreadyInOrAboveViewport) {
      node.classList.add('tdn-revealed');
      return;
    }

    node.classList.add('tdn-reveal-pending');

    const revealNow = () => {
      node.classList.remove('tdn-reveal-pending');
      node.classList.add('tdn-revealed');
      this.cleanup();
    };

    this.observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.92) {
            revealNow();
            break;
          }
        }
      },
      { threshold: 0.06, rootMargin: '0px 0px -64px 0px' }
    );

    this.observer.observe(node);

    if (typeof window !== 'undefined') {
      const onScrollCheck = () => {
        if (node.getBoundingClientRect().top < window.innerHeight - 40) {
          revealNow();
        }
      };
      window.addEventListener('scroll', onScrollCheck, { passive: true });
      this.scrollCleanup = () => window.removeEventListener('scroll', onScrollCheck);
    }
  }

  ngOnDestroy(): void {
    this.cleanup();
  }

  private cleanup(): void {
    this.observer?.disconnect();
    this.observer = null;
    this.scrollCleanup?.();
    this.scrollCleanup = null;
  }
}
