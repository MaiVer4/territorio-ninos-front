import {
  Directive,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  OnInit,
  Output,
  inject
} from '@angular/core';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])'
].join(', ');

/**
 * Aporta accesibilidad APG a modales, drawers y menús:
 * cierre con Escape, trampa de foco con Tab/Shift+Tab, bloqueo de scroll y restauración de foco.
 */
@Directive({
  selector: '[appDialogA11y]',
  standalone: true
})
export class DialogA11yDirective implements OnInit, OnDestroy {
  private static readonly activeStack: DialogA11yDirective[] = [];

  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef);

  @Input() canClose = true;
  @Input() lockBodyScroll = true;
  @Output() readonly escapeClose = new EventEmitter<void>();

  private previousActiveElement: HTMLElement | null = null;
  private focusTimer: ReturnType<typeof setTimeout> | null = null;
  private registeredBodyLock = false;

  private readonly onKeydown = (event: KeyboardEvent): void => {
    const topDialog = DialogA11yDirective.activeStack[DialogA11yDirective.activeStack.length - 1];
    if (topDialog !== this) {
      return;
    }

    if (event.key === 'Escape') {
      if (this.canClose) {
        event.preventDefault();
        event.stopPropagation();
        this.escapeClose.emit();
      }
      return;
    }

    if (event.key === 'Tab') {
      this.trapFocus(event);
    }
  };

  ngOnInit(): void {
    if (typeof document === 'undefined') return;

    this.previousActiveElement = document.activeElement as HTMLElement | null;
    DialogA11yDirective.activeStack.push(this);

    const host = this.el.nativeElement;
    if (!host.hasAttribute('tabindex')) {
      host.setAttribute('tabindex', '-1');
    }

    if (this.lockBodyScroll) {
      document.body.style.overflow = 'hidden';
      this.registeredBodyLock = true;
    }

    document.addEventListener('keydown', this.onKeydown, true);

    this.focusTimer = setTimeout(() => {
      this.focusTimer = null;
      const focusables = this.getFocusableElements();
      if (focusables.length > 0) {
        focusables[0].focus();
      } else {
        host.focus();
      }
    }, 0);
  }

  ngOnDestroy(): void {
    if (typeof document === 'undefined') return;

    if (this.focusTimer !== null) {
      clearTimeout(this.focusTimer);
      this.focusTimer = null;
    }

    document.removeEventListener('keydown', this.onKeydown, true);

    const index = DialogA11yDirective.activeStack.indexOf(this);
    if (index >= 0) {
      DialogA11yDirective.activeStack.splice(index, 1);
    }

    if (this.registeredBodyLock && !DialogA11yDirective.activeStack.some((d) => d.registeredBodyLock)) {
      document.body.style.overflow = '';
    }

    if (
      this.previousActiveElement &&
      this.previousActiveElement.isConnected &&
      typeof this.previousActiveElement.focus === 'function'
    ) {
      this.previousActiveElement.focus();
    }
  }

  private getFocusableElements(): HTMLElement[] {
    const nodes = Array.from(
      this.el.nativeElement.querySelectorAll(FOCUSABLE_SELECTOR)
    ) as HTMLElement[];
    return nodes.filter(
      (node) =>
        !node.hasAttribute('disabled') &&
        node.getAttribute('aria-hidden') !== 'true' &&
        node.tabIndex !== -1 &&
        node.offsetParent !== null
    );
  }

  private trapFocus(event: KeyboardEvent): void {
    const focusables = this.getFocusableElements();
    if (focusables.length === 0) {
      event.preventDefault();
      this.el.nativeElement.focus();
      return;
    }

    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (event.shiftKey) {
      if (!active || active === first || !this.el.nativeElement.contains(active)) {
        event.preventDefault();
        last.focus();
      }
    } else if (!active || active === last || !this.el.nativeElement.contains(active)) {
      event.preventDefault();
      first.focus();
    }
  }
}
