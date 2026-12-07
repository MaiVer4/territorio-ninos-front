import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  OnInit,
  computed,
  effect,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TiendaService } from '../../../../core/services/tienda.service';
import { VentaCalculoService } from '../../../../core/services/venta-calculo.service';
import { getLocalDateIso } from '../../../../core/utils/date.util';
import {
  FaqItemTienda,
  FiltroCategoriaTienda,
  calcularPrecioDesde as calcularPrecioDesdeUtil,
  cardColorClass as cardColorClassUtil,
  esAtraccionPorCaidas,
  esAtraccionPorTiempo,
  obtenerTarifaSeleccionadaAtraccion
} from '../../../../core/utils/tienda.util';
import {
  CatalogoAtraccionOnline,
  ItemCarritoOnline,
  TarifaEventoItem,
  TarifaTiempoItem
} from '../../../../core/models/tienda.model';
import { DialogA11yDirective } from '../../../../shared/directives/dialog-a11y.directive';
import { FlipIndicatorDirective } from '../../../../shared/directives/flip-indicator.directive';
import { NumericPulseDirective } from '../../../../shared/directives/numeric-pulse.directive';
import { ModalidadModalComponent } from '../../components/modalidad-modal/modalidad-modal.component';
import { NormasModalComponent } from '../../components/normas-modal/normas-modal.component';
import { CarritoDrawerComponent } from '../../components/carrito-drawer/carrito-drawer.component';
import { TiendaCatalogoGridComponent } from '../../components/tienda-catalogo-grid/tienda-catalogo-grid.component';
import { TiendaAlquilerFiestasComponent } from '../../components/tienda-alquiler-fiestas/tienda-alquiler-fiestas.component';
import { TiendaFaqFooterComponent } from '../../components/tienda-faq-footer/tienda-faq-footer.component';
import { TiendaScrollMotionService } from '../../services/tienda-scroll-motion.service';

export type FiltroCategoria = FiltroCategoriaTienda;

@Component({
  selector: 'app-tienda-landing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [TiendaScrollMotionService],
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    DialogA11yDirective,
    FlipIndicatorDirective,
    NumericPulseDirective,
    ModalidadModalComponent,
    NormasModalComponent,
    CarritoDrawerComponent,
    TiendaCatalogoGridComponent,
    TiendaAlquilerFiestasComponent,
    TiendaFaqFooterComponent
  ],
  template: `
    <div class="min-h-screen overflow-x-clip bg-[#FFF9EE] text-[#102542] font-sans">

      <!-- Skip link para teclado y lectores de pantalla (R-32 / R-39) -->
      <a
        href="#contenido-principal"
        class="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] focus:rounded-xl focus:bg-[#FFD23F] focus:px-4 focus:py-2.5 focus:text-sm focus:font-extrabold focus:text-[#102542] focus:border-2 focus:border-[#102542] focus:shadow-lg">
        Saltar al contenido principal
      </a>

      <!-- 1. Franja Única de Horario y Ubicación -->
      <aside aria-label="Horario y ubicación del parque" class="w-full bg-[#0F4C97] text-white border-b-2 border-[#102542]">
        <div class="pt-safe mx-auto flex max-w-[1360px] flex-wrap items-center justify-center gap-x-4 gap-y-1 px-4 py-2 text-center text-xs font-bold">
          <span>{{ tiendaService.configPublica().horarioAtencion }}</span>
          <span class="hidden sm:inline text-[#CBE0FF]" aria-hidden="true">•</span>
          <span class="hidden sm:inline text-[#CBE0FF]">{{ tiendaService.configPublica().direccion }}</span>
        </div>
      </aside>

      <!-- 2. Header Sticky Limpio (sin blur innecesario) -->
      <header
        [class.tdn-header-elevated]="headerElevado()"
        class="sticky top-0 z-40 bg-[#FFF9EE] border-b-2 border-[#102542] transition-shadow duration-200">
        <div class="mx-auto flex h-16 sm:h-[78px] max-w-[1360px] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">

          <a
            routerLink="/"
            class="flex min-w-0 min-h-[44px] items-center gap-3 rounded-xl px-1"
            aria-label="Territorio de Niños, ir al inicio">
            <img
              src="/images/logo-territorio.webp"
              alt="Territorio de Niños"
              width="365"
              height="183"
              class="h-10 sm:h-12 w-auto shrink-0 object-contain" />
            <span class="hidden 2xl:block leading-tight truncate">
              <span class="block text-xs font-extrabold uppercase tracking-wider text-[#B83118]">
                {{ tiendaService.configPublica().eslogan }}
              </span>
              <span class="block text-xs font-semibold text-[#435773]">
                {{ tiendaService.configPublica().ciudad }}
              </span>
            </span>
          </a>

          <nav class="hidden items-center gap-2 2xl:gap-4 text-[13px] font-bold text-[#102542] xl:flex" aria-label="Navegación principal">
            <a href="#atracciones" class="whitespace-nowrap shrink-0 rounded-lg px-2 py-1.5 hover:text-[#B83118] transition-colors">Atracciones</a>
            <a href="#alquiler-fiestas" class="whitespace-nowrap shrink-0 rounded-lg px-2 py-1.5 hover:text-[#B83118] transition-colors">Alquiler Fiestas</a>
            <a href="#promociones" class="inline-flex items-center whitespace-nowrap shrink-0 rounded-lg border-2 border-[#102542] bg-[#9E1B5E] hover:bg-[#7D144A] px-3 py-1.5 text-xs font-extrabold text-white transition-colors">Miércoles 2×1</a>
            <a href="#preguntas" class="whitespace-nowrap shrink-0 rounded-lg px-2 py-1.5 hover:text-[#B83118] transition-colors">Preguntas</a>
            <a href="#ubicacion" class="whitespace-nowrap shrink-0 rounded-lg px-2 py-1.5 hover:text-[#B83118] transition-colors">Ubicación</a>
          </nav>

          <div class="flex shrink-0 items-center gap-2">
            <a
              routerLink="/mis-boletos"
              class="hidden sm:inline-flex whitespace-nowrap min-h-[44px] items-center gap-2 rounded-xl border-2 border-[#102542] bg-white px-3.5 py-2 text-xs font-extrabold text-[#102542] hover:bg-[#E6F0FF] transition-colors"
              title="Consultar mis boletas compradas con QR">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ui-icon">
                <path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Z" />
                <path d="M13 8v2M13 14v2" />
              </svg>
              <span>Mis Boletas</span>
            </a>

            <button
              type="button"
              (click)="tiendaService.abrirCarrito()"
              class="tdn-btn-tactile relative inline-flex whitespace-nowrap min-h-[44px] items-center gap-2 rounded-xl bg-[#FFD23F] hover:bg-[#F5BE18] px-3.5 sm:px-4 py-2 text-xs font-extrabold text-[#102542]"
              aria-label="Abrir Tu Boletera">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="ui-icon">
                <path d="M6 8h12l-1 12H7L6 8Z" />
                <path d="M9 9V6a3 3 0 0 1 6 0v3" />
              </svg>
              <span class="hidden sm:inline">Tu Boletera</span>
              @if (tiendaService.totalItems() > 0) {
                <span
                  [appNumericPulse]="tiendaService.totalItems()"
                  class="tdn-pop grid h-5 min-w-5 place-items-center rounded-md bg-[#C9381E] px-1.5 text-[11px] font-black text-white tabular-nums">
                  {{ tiendaService.totalItems() }}
                </span>
              }
            </button>

            <button
              type="button"
              (click)="menuMovilAbierto.set(!menuMovilAbierto())"
              [attr.aria-expanded]="menuMovilAbierto()"
              aria-controls="menu-movil-panel"
              class="grid h-11 w-11 place-items-center rounded-xl border-2 border-[#102542] bg-white xl:hidden text-[#102542] hover:bg-[#F5ECDA]"
              aria-label="Abrir menú de navegación">
              @if (menuMovilAbierto()) {
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" class="ui-icon">
                  <path d="m6 6 12 12M18 6 6 18" />
                </svg>
              } @else {
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true" class="ui-icon">
                  <path d="M4 7h16M4 12h16M4 17h16" />
                </svg>
              }
            </button>
          </div>
        </div>

        <!-- Menú Móvil Accesible con Escape + Focus Trap -->
        @if (menuMovilAbierto()) {
          <div
            animate.leave="op-backdrop-leave"
            class="fixed inset-0 top-16 sm:top-[78px] bg-[#102542]/50 xl:hidden z-40 op-backdrop-enter"
            (click)="menuMovilAbierto.set(false)"
            aria-hidden="true"></div>
          <div
            id="menu-movil-panel"
            animate.leave="op-sheet-leave"
            appDialogA11y
            [lockBodyScroll]="true"
            (escapeClose)="menuMovilAbierto.set(false)"
            role="dialog"
            aria-modal="true"
            aria-label="Menú principal"
            class="absolute left-0 top-full w-full max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t-2 border-b-2 border-[#102542] bg-[#FFF9EE] px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-xl xl:hidden z-50 op-sheet-enter">
            <nav class="grid gap-1 font-bold text-sm text-[#102542]" aria-label="Navegación móvil">
              <a (click)="menuMovilAbierto.set(false)" href="#boletos" class="flex min-h-[44px] items-center rounded-xl px-3 hover:bg-[#F5ECDA]">Boleto Express</a>
              <a (click)="menuMovilAbierto.set(false)" href="#atracciones" class="flex min-h-[44px] items-center rounded-xl px-3 hover:bg-[#F5ECDA]">Atracciones</a>
              <a (click)="menuMovilAbierto.set(false)" href="#alquiler-fiestas" class="flex min-h-[44px] items-center rounded-xl px-3 hover:bg-[#F5ECDA]">Alquiler Fiestas</a>
              <a (click)="menuMovilAbierto.set(false)" href="#promociones" class="flex min-h-[44px] items-center rounded-xl px-3 hover:bg-[#F5ECDA]">Miércoles 2×1</a>
              <a (click)="menuMovilAbierto.set(false)" href="#preguntas" class="flex min-h-[44px] items-center rounded-xl px-3 hover:bg-[#F5ECDA]">Preguntas frecuentes</a>
              <a (click)="menuMovilAbierto.set(false)" href="#ubicacion" class="flex min-h-[44px] items-center rounded-xl px-3 hover:bg-[#F5ECDA]">Ubicación</a>
            </nav>

            <div class="mt-3 border-t-2 border-[#102542]/15 pt-3">
              <a
                (click)="menuMovilAbierto.set(false)"
                routerLink="/mis-boletos"
                class="tdn-btn-tactile flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F4C97] px-4 text-xs font-extrabold text-white">
                <span>Mis Boletas (QR)</span>
              </a>
            </div>
          </div>
        }
        <div data-motion-progress class="tdn-scroll-progress pointer-events-none" aria-hidden="true"></div>
      </header>

      <main id="contenido-principal" tabindex="-1">

        <!-- 3. Hero Soleado Asimétrico con Boleto Express del Día integrado -->
        <section id="boletos" class="relative overflow-hidden bg-[#0C3A75] text-white scroll-mt-20">
          <img
            data-motion-hero-img
            src="/parque-hero.webp"
            alt="Familias disfrutando del carrusel y la rueda de Chicago al atardecer en Territorio de Niños"
            width="1536"
            height="1024"
            fetchpriority="high"
            decoding="async"
            class="tdn-hero-parallax absolute inset-0 h-full w-full object-cover object-[68%_center]" />

          <!-- Scrim contenido únicamente detrás del contenido textual para mantener visible el parque soleado -->
          <div
            class="absolute inset-0 bg-gradient-to-b from-[#0C3A75]/90 via-[#0C3A75]/72 to-[#0C3A75]/88 lg:bg-gradient-to-r lg:from-[#0C3A75]/95 lg:via-[#0C3A75]/75 lg:to-[#0C3A75]/20"
            aria-hidden="true"></div>

          <div class="relative z-10 mx-auto grid max-w-[1360px] items-center gap-8 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 sm:pb-24 lg:grid-cols-[1.08fr_.92fr] lg:gap-10 lg:px-8 lg:pt-16 lg:pb-28">

            <!-- Columna Narrativa -->
            <div data-motion-hero-copy class="max-w-xl">
              <p class="tdn-hero-stagger font-sans text-sm font-extrabold uppercase tracking-wider text-[#FFD23F]" style="--stagger-i: 0;">
                Parque infantil al aire libre · Armenia, Quindío
              </p>
              <h1 class="tdn-hero-stagger mt-3 font-display text-[40px] font-bold leading-[1.02] tracking-[-0.02em] sm:text-6xl lg:text-[66px] text-white" style="--stagger-i: 1;">
                Pequeñas aventuras, <span class="text-[#FFD23F]">grandes historias.</span>
              </h1>
              <p class="tdn-hero-stagger mt-5 max-w-lg text-base leading-relaxed text-[#FFF9EE]" style="--stagger-i: 2;">
                Compra tus boletas en línea y recibe tu código QR al instante en pantalla y correo. Al llegar al parque, presenta tu QR directamente al operario de la atracción.
              </p>

              <div class="tdn-hero-stagger mt-7 flex flex-col sm:flex-row sm:items-center gap-3.5" style="--stagger-i: 3;">
                <a
                  href="#atracciones"
                  class="tdn-btn-tactile inline-flex min-h-[52px] items-center justify-center rounded-2xl bg-[#C9381E] hover:bg-[#A82B14] px-7 py-3.5 text-sm font-extrabold text-white">
                  Ver atracciones y precios
                </a>
                <a
                  href="#alquiler-fiestas"
                  class="inline-flex min-h-[52px] items-center justify-center rounded-2xl border-2 border-[#FFF9EE] bg-[#0C3A75]/75 hover:bg-[#0F4C97] px-6 py-3.5 text-sm font-extrabold text-[#FFF9EE] transition-colors">
                  Alquiler para fiestas
                </a>
              </div>

              <ul class="tdn-hero-stagger mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs font-bold text-[#CBE0FF]" style="--stagger-i: 4;">
                <li class="inline-flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" class="text-[#FFD23F] shrink-0" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
                  <span>Ingreso directo con código QR</span>
                </li>
                <li class="inline-flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" class="text-[#FFD23F] shrink-0" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
                  <span>1 adulto acompañante entra gratis</span>
                </li>
                <li class="inline-flex items-center gap-1.5">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" class="text-[#FFD23F] shrink-0" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg>
                  <span>Frente al Estadio Centenario</span>
                </li>
              </ul>
            </div>

            <!-- Columna Derecha: Boleto Express del Día (Único configurador rápido) -->
            <div data-motion-hero-card class="min-w-0">
            <div class="tdn-hero-stagger tdn-card-ticket rounded-[28px] bg-[#FFF9EE] text-[#102542] p-5 sm:p-7 min-w-0" style="--stagger-i: 2;">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-4 border-b-2 border-dashed border-[#102542]/20">
                <div>
                  <span class="block text-xs font-extrabold uppercase tracking-wider text-[#B83118]">Boleto Express del Día</span>
                  <span class="font-display text-xl sm:text-2xl font-bold text-[#102542]">Compra rápida para hoy</span>
                </div>
                <span class="rounded-lg border-2 border-[#102542] bg-[#FFD23F] px-3 py-1 text-xs font-extrabold text-[#102542] tabular-nums">
                  Hoy · {{ fechaVisitaFormateada() }}
                </span>
              </div>

              @if (tiendaService.cargandoCatalogo() && atraccionesReales().length === 0) {
                <div role="status" class="my-5 flex items-center gap-3 rounded-xl border-2 border-[#102542]/15 bg-white p-4 text-xs font-bold text-[#435773]">
                  <span class="inline-block h-4 w-4 shrink-0 rounded-full border-2 border-[#0F4C97] border-t-transparent motion-safe:animate-spin" aria-hidden="true"></span>
                  <span>Cargando atracciones disponibles…</span>
                </div>
              } @else if (tiendaService.errorCatalogo() && atraccionesReales().length === 0) {
                <div role="alert" class="my-5 flex flex-col gap-3 rounded-xl border-2 border-[#B91C1C] bg-[#FEF2F2] p-4 text-xs text-[#B91C1C] sm:flex-row sm:items-center sm:justify-between">
                  <span class="font-bold">{{ tiendaService.errorCatalogo() }}</span>
                  <button
                    type="button"
                    (click)="recargarCatalogo()"
                    class="tdn-btn-tactile min-h-[44px] shrink-0 rounded-xl bg-[#0F4C97] px-4 py-2 text-xs font-extrabold text-white">
                    Reintentar
                  </button>
                </div>
              }

              <!-- Selector de atracción en el boleto -->
              @if (atraccionesReales().length > 0) {
                <div class="mt-4">
                  <p class="mb-2 text-xs font-bold text-[#435773]">1. Elige la atracción:</p>
                  <div
                    [appFlipIndicator]="atraccionHeroSeleccionada()?.id"
                    class="flex items-center gap-2 overflow-x-auto pb-1.5 scrollbar-none snap-x snap-mandatory">
                    @for (atr of atraccionesReales(); track atr.id) {
                      <button
                        type="button"
                        (click)="seleccionarAtraccionHero(atr)"
                        [attr.aria-pressed]="atraccionHeroSeleccionada()?.id === atr.id"
                        [class]="atraccionHeroSeleccionada()?.id === atr.id
                          ? 'bg-[#0F4C97] text-white border-[#102542]'
                          : 'bg-white text-[#102542] border-[#102542]/25 hover:border-[#102542]'"
                        class="tdn-touch-press min-h-[44px] px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold shrink-0 snap-start transition-colors">
                        {{ atr.nombre }}
                      </button>
                    }
                  </div>
                </div>
              }

              <!-- Resumen atracción seleccionada -->
              <div class="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-2xl border-2 border-[#102542]/15 bg-white p-4">
                <div class="min-w-0">
                  <div class="flex flex-wrap items-center gap-2 mb-1.5">
                    <span class="rounded-md bg-[#E6F0FF] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0F4C97]">
                      {{ atraccionHeroSeleccionada()?.tipoAtraccion === 'EVENTOS_CAIDAS' ? 'Por intentos' : 'Por tiempo' }}
                    </span>
                    @if (atraccionHeroSeleccionada()?.cuposLibres; as cupos) {
                      <span class="inline-flex items-center gap-1 rounded-md bg-[#E3F6EE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0B6647] tabular-nums">
                        <span class="h-1.5 w-1.5 rounded-full bg-[#0B6647]" aria-hidden="true"></span>
                        {{ cupos }} cupos libres
                      </span>
                    }
                  </div>
                  <h2 class="font-display text-xl sm:text-2xl font-bold text-[#102542] break-words">
                    {{ atraccionHeroSeleccionada()?.nombre || 'Boleta de atracción' }}
                  </h2>
                  <p class="mt-0.5 text-xs font-semibold text-[#435773]">
                    Edad: {{ atraccionHeroSeleccionada()?.edadMinima || 1 }} a {{ atraccionHeroSeleccionada()?.edadMaxima || 12 }} años
                  </p>
                </div>

                <div class="text-right shrink-0">
                  <span class="block text-xs font-bold text-[#435773]">Valor unitario</span>
                  <span
                    [appNumericPulse]="precioUnitarioHero()"
                    class="inline-block font-display text-2xl font-bold text-[#0F4C97] tabular-nums">
                    \${{ precioUnitarioHero() | number }}
                  </span>
                </div>
              </div>

              <!-- Tarifas de la atracción -->
              @if (atraccionHeroSeleccionada(); as atrActual) {
                <div class="mt-4">
                  <p class="mb-2 text-xs font-bold text-[#435773]">2. Elige duración o paquetes:</p>
                  <div
                    [appFlipIndicator]="tarifaHeroSeleccionada()?.id"
                    class="grid grid-cols-2 gap-2">
                    @for (t of atrActual.tarifasTiempo; track t.id) {
                      <button
                        type="button"
                        (click)="seleccionarTarifaHero(t)"
                        [attr.aria-pressed]="tarifaHeroSeleccionada()?.id === t.id"
                        [class]="tarifaHeroSeleccionada()?.id === t.id
                          ? 'border-[#102542] bg-[#0F4C97] text-white'
                          : 'border-[#102542]/20 bg-white text-[#102542] hover:border-[#102542]'"
                        class="tdn-touch-press min-h-[44px] px-3 py-2 rounded-xl border-2 text-xs font-extrabold tabular-nums transition-colors">
                        {{ t.duracionMinutos }} min · \${{ t.precio | number }}
                      </button>
                    }
                    @for (e of atrActual.tarifasEvento; track e.id) {
                      <button
                        type="button"
                        (click)="seleccionarTarifaHero(e)"
                        [attr.aria-pressed]="tarifaHeroSeleccionada()?.id === e.id"
                        [class]="tarifaHeroSeleccionada()?.id === e.id
                          ? 'border-[#102542] bg-[#0F4C97] text-white'
                          : 'border-[#102542]/20 bg-white text-[#102542] hover:border-[#102542]'"
                        class="tdn-touch-press min-h-[44px] px-3 py-2 rounded-xl border-2 text-xs font-extrabold tabular-nums transition-colors">
                        {{ e.intentos }} caídas · \${{ e.precio | number }}
                      </button>
                    }
                  </div>
                </div>
              }

              <!-- Cantidad y Total -->
              <div class="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F5ECDA] p-3.5">
                <div class="flex items-center gap-2">
                  <button
                    type="button"
                    (click)="disminuirCantidadHero()"
                    [disabled]="cantidadHero() <= 1"
                    class="tdn-touch-press grid h-11 w-11 place-items-center rounded-xl border-2 border-[#102542] bg-white text-base font-black text-[#102542] hover:bg-[#FFD23F] disabled:opacity-40"
                    aria-label="Restar una boleta">
                    -
                  </button>
                  <span class="min-w-16 text-center tabular-nums">
                    <b [appNumericPulse]="cantidadHero()" class="inline-block font-display text-xl font-bold text-[#102542]">{{ cantidadHero() }}</b>
                    <span class="ml-1 text-xs font-bold text-[#435773]">{{ cantidadHero() === 1 ? 'boleta' : 'boletas' }}</span>
                  </span>
                  <button
                    type="button"
                    (click)="aumentarCantidadHero()"
                    [disabled]="cantidadHero() >= 10"
                    class="tdn-touch-press grid h-11 w-11 place-items-center rounded-xl border-2 border-[#102542] bg-[#0F4C97] text-base font-black text-white hover:bg-[#0C3A75] disabled:opacity-40"
                    aria-label="Sumar una boleta">
                    +
                  </button>
                </div>

                <div class="text-right">
                  <span class="block text-xs font-bold text-[#435773]">Total (IVA {{ tiendaService.porcentajeImpuesto() }}% incl.)</span>
                  <span [appNumericPulse]="totalHeroCalculado()" class="inline-block font-display text-2xl font-bold text-[#102542] tabular-nums">
                    \${{ totalHeroCalculado() | number }} COP
                  </span>
                </div>
              </div>

              <!-- Acciones -->
              <div class="mt-4 space-y-2.5">
                <button
                  type="button"
                  (click)="agregarDesdeHero()"
                  [disabled]="cantidadHero() === 0 || tiendaService.cargandoCatalogo() || atraccionesReales().length === 0"
                  class="tdn-btn-tactile flex w-full min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-[#FFD23F] hover:bg-[#F5BE18] px-6 py-3.5 text-sm font-extrabold text-[#102542] disabled:opacity-50">
                  <span>Agregar y continuar al pago</span>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                </button>

                    @if (atraccionHeroSeleccionada(); as atr) {
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="font-semibold text-[#435773]">Acompañante adulto gratis</span>
                    <button
                      type="button"
                      (click)="abrirModalAtraccion(atr)"
                      class="min-h-[44px] px-2 font-extrabold text-[#0F4C97] hover:text-[#B83118] underline underline-offset-4">
                      Asignar nombre del menor
                    </button>
                  </div>
                }
              </div>
            </div>
            </div>
          </div>

          <!-- Onda orgánica separadora hacia Crema Sol (#FFF9EE) -->
          <div class="pointer-events-none relative z-10 -mb-px w-full overflow-hidden leading-none" aria-hidden="true">
            <svg data-motion-hero-wave viewBox="0 0 1440 72" fill="none" preserveAspectRatio="none" class="block h-9 sm:h-14 w-full">
              <path d="M0 32C240 72 480 0 720 32C960 64 1200 12 1440 36V72H0V32Z" fill="#FFF9EE" />
            </svg>
          </div>
        </section>

        <!-- 4. Vitrina Asimétrica de Atracciones (Sin duplicar configurador) -->
        <app-tienda-catalogo-grid
          [atraccionesFiltradas]="atraccionesFiltradas()"
          [totalAtracciones]="totalAtracciones()"
          [filtroActivo]="filtroActivo()"
          [tarifasSeleccionadas]="tarifasSeleccionadasPorAtraccion()"
          [cantidades]="cantidadesPorAtraccion()"
          (filtroChange)="filtroActivo.set($event)"
          (seleccionarTarifa)="seleccionarTarifaEnTarjeta($event.atraccionId, $event.tarifa)"
          (cambiarCantidad)="cambiarCantidadTarjeta($event.atraccionId, $event.delta)"
          (agregarDirecto)="agregarDirectoDesdeTarjeta($event)"
          (abrirModal)="abrirModalAtraccion($event)"
          (abrirNormas)="abrirModalNormas($event)" />

        <!-- 5. Mundo Alquiler para Fiestas -->
        <app-tienda-alquiler-fiestas
          [paquetes]="tiendaService.paquetesAlquiler()"
          [cargando]="tiendaService.cargandoAlquileres()"
          [configPublica]="tiendaService.configPublica()" />

      </main>

      <!-- 6. Afiche Miércoles 2x1, Preguntas Frecuentes, Ubicación y Footer -->
      <app-tienda-faq-footer
        [faqs]="faqs()"
        [anioActual]="anioActual"
        [configPublica]="tiendaService.configPublica()"
        (toggleFaq)="toggleFaq($event)" />

      <!-- Barra Flotante Móvil de Boletera Activa -->
      @if (tiendaService.totalItems() > 0 && !tiendaService.carritoAbierto()) {
        <div
          animate.leave="tdn-mobile-bar-leave"
          role="status"
          aria-live="polite"
          class="tdn-mobile-bar-enter fixed bottom-0 inset-x-0 z-30 md:hidden px-4 pt-2 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] bg-gradient-to-t from-[#FFF9EE] via-[#FFF9EE]/95 to-transparent pointer-events-none">
          <button
            type="button"
            (click)="tiendaService.abrirCarrito()"
            class="tdn-btn-tactile pointer-events-auto flex w-full min-h-[54px] items-center justify-between gap-3 rounded-2xl bg-[#0C3A75] text-white ps-4 pe-3.5 py-2.5">
            <div class="flex items-center gap-3 min-w-0">
              <span
                [appNumericPulse]="tiendaService.totalItems()"
                class="grid h-8 min-w-8 px-1.5 place-items-center rounded-lg bg-[#FFD23F] text-xs font-black text-[#102542] tabular-nums">
                {{ tiendaService.totalItems() }}
              </span>
              <div class="text-left min-w-0">
                <span class="block text-[11px] font-bold uppercase tracking-wider text-[#CBE0FF]">Tu Boletera</span>
                <span
                  [appNumericPulse]="tiendaService.totalPagar()"
                  class="block text-sm font-black tabular-nums truncate">\${{ tiendaService.totalPagar() | number }} COP</span>
              </div>
            </div>
            <span class="inline-flex items-center gap-1.5 rounded-xl bg-[#C9381E] px-3.5 py-2 text-xs font-extrabold text-white shrink-0">
              <span>Ver boletera</span>
            </span>
          </button>
        </div>
      }

    </div>

    <!-- Modal de Configuración Detallada de Boleta -->
    @if (atraccionSeleccionada()) {
      <app-modalidad-modal
        animate.leave="op-backdrop-leave"
        [atraccion]="atraccionSeleccionada()"
        (close)="atraccionSeleccionada.set(null)"
        (addToCart)="onItemAgregado($event)" />
    }

    <!-- Modal de Normas y Detalles -->
    @if (atraccionNormas()) {
      <app-normas-modal
        animate.leave="op-backdrop-leave"
        [atraccion]="atraccionNormas()"
        (cerrar)="atraccionNormas.set(null)"
        (comprar)="onComprarDesdeNormas()" />
    }

    <!-- Drawer de Tu Boletera con Checkout Completo -->
    @if (tiendaService.carritoAbierto()) {
      <app-carrito-drawer
        animate.leave="op-backdrop-leave"
        (close)="tiendaService.cerrarCarrito()"
        (configurarAtraccion)="abrirModalAtraccion($event)" />
    }
  `
})
export class TiendaLandingComponent implements OnInit {
  readonly tiendaService = inject(TiendaService);
  private readonly ventaCalculoService = inject(VentaCalculoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly hostEl: ElementRef<HTMLElement> = inject(ElementRef);
  private readonly scrollMotion = inject(TiendaScrollMotionService);
  private motionRafId: number | null = null;

  readonly atraccionSeleccionada = signal<CatalogoAtraccionOnline | null>(null);
  readonly atraccionNormas = signal<CatalogoAtraccionOnline | null>(null);
  readonly filtroActivo = signal<FiltroCategoria>('TODAS');
  readonly menuMovilAbierto = signal<boolean>(false);
  readonly headerElevado = signal<boolean>(false);

  // Fecha de visita (vigente para hoy en zona horaria local)
  readonly fechaMinima = getLocalDateIso();
  readonly fechaVisita = signal<string>(getLocalDateIso());

  // Estado del Configurador Express en el Hero
  readonly atraccionHeroSeleccionada = signal<CatalogoAtraccionOnline | null>(null);
  readonly tarifaHeroSeleccionada = signal<TarifaTiempoItem | TarifaEventoItem | null>(null);
  readonly cantidadHero = signal<number>(1);

  // Estado por atracción para selección rápida en las tarjetas de la vitrina
  readonly tarifasSeleccionadasPorAtraccion = signal<Record<number, TarifaTiempoItem | TarifaEventoItem>>({});
  readonly cantidadesPorAtraccion = signal<Record<number, number>>({});

  readonly anioActual = new Date().getFullYear();

  readonly faqs = signal<FaqItemTienda[]>([
    {
      pregunta: '¿Desde qué edad pagan boleta los niños?',
      respuesta: 'Los bebés menores de 1 año ingresan sin costo como acompañantes. A partir de 1 año de edad, cada niño requiere su boleta según el rango de edad permitido en la atracción.',
      abierto: false
    },
    {
      pregunta: '¿Cómo ingreso al parque con mi compra en línea?',
      respuesta: 'Al finalizar la compra verás tus boletas digitales con código QR en pantalla y también en tu correo electrónico. Presenta el código QR al operario de cada atracción para iniciar el turno.',
      abierto: false
    },
    {
      pregunta: '¿El adulto acompañante debe pagar entrada?',
      respuesta: 'No. Por cada niño con boleta válida ingresa 1 adulto acompañante sin costo adicional a las zonas perimetrales.',
      abierto: false
    },
    {
      pregunta: '¿Qué normas de seguridad debo tener en cuenta?',
      respuesta: 'En inflables, camas elásticas y piscina de pelotas es obligatorio usar medias antideslizantes. No se permite el ingreso con alimentos, bebidas ni objetos en los bolsillos.',
      abierto: false
    },
    {
      pregunta: '¿Cómo funciona el Miércoles 2×1 y el Mall de Comidas?',
      respuesta: 'Todos los miércoles tenemos 2×1 en atracciones disponibles y descuentos en nuestro Mall de Comidas. Aplica únicamente para compra presencial en el punto físico frente al Estadio Centenario y está sujeto al clima.',
      abierto: false
    },
    {
      pregunta: '¿Qué pasa si llueve, siendo un parque al aire libre?',
      respuesta: 'Nuestras atracciones operan al aire libre frente al Estadio Centenario. En caso de lluvia temporal pausamos la operación por seguridad de los niños y coordinamos la reanudación o reprogramación en taquilla.',
      abierto: false
    },
    {
      pregunta: '¿Qué incluye el Alquiler para Fiestas y cómo se reserva?',
      respuesta: 'Cada paquete se reserva en línea desde esta página (pago total o anticipo) e incluye 4 horas de servicio, 1 operario capacitado y transporte gratis dentro de Armenia. Para otros municipios del Quindío el transporte se cotiza aparte.',
      abierto: false
    }
  ]);

  readonly atraccionesReales = computed(() => {
    return this.tiendaService.catalogo().filter((a) => a.estado === 'ACTIVO' && a.disponibleParaCompra !== false);
  });

  readonly totalAtracciones = computed(() => this.atraccionesReales().length);

  readonly cuposTotalesLibres = computed(() => {
    const list = this.atraccionesReales();
    if (!list.length) return 0;
    return list.reduce((acc, a) => acc + (a.cuposLibres ?? a.capacidadMaxima ?? 10), 0);
  });

  readonly fechaVisitaFormateada = computed(() => {
    const f = this.fechaVisita();
    if (!f) return 'Hoy';
    const partes = f.split('-');
    if (partes.length === 3) {
      return `${partes[2]}/${partes[1]}/${partes[0]}`;
    }
    return f;
  });

  readonly atraccionesFiltradas = computed(() => {
    const list = this.atraccionesReales();
    const filtro = this.filtroActivo();

    switch (filtro) {
      case 'PEQUENOS':
        return list.filter((a) => (a.edadMinima ?? 1) <= 3);
      case 'GRANDES':
        return list.filter((a) => (a.edadMaxima ?? 12) >= 4);
      case 'TIEMPO':
        return list.filter((a) => this.isPorTiempo(a));
      case 'CAIDAS':
        return list.filter((a) => this.isPorCaidas(a));
      case 'TODAS':
      default:
        return list;
    }
  });

  readonly precioUnitarioHero = computed(() => {
    const tarifa = this.tarifaHeroSeleccionada();
    if (tarifa) return tarifa.precio;
    const atr = this.atraccionHeroSeleccionada() || this.atraccionesReales()[0];
    return this.calcularPrecioDesde(atr);
  });

  readonly totalHeroCalculado = computed(() => {
    return this.precioUnitarioHero() * this.cantidadHero();
  });

  readonly subtotalHeroCalculado = computed(() => {
    return this.ventaCalculoService.calcularSubtotalBase(
      this.totalHeroCalculado(),
      this.tiendaService.porcentajeImpuesto(),
      'INCLUIDO'
    );
  });

  readonly ivaHeroCalculado = computed(() => {
    return this.ventaCalculoService.calcularImpuestos(
      this.totalHeroCalculado(),
      this.tiendaService.porcentajeImpuesto(),
      'INCLUIDO'
    );
  });

  constructor() {
    effect(() => {
      this.atraccionesFiltradas();
      this.tiendaService.paquetesAlquiler();
      this.tiendaService.configPublica();
      this.scheduleMotionRefresh();
    });

    this.destroyRef.onDestroy(() => {
      if (this.motionRafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(this.motionRafId);
        this.motionRafId = null;
      }
      this.scrollMotion.destroy();
    });
  }

  private scheduleMotionRefresh(): void {
    if (typeof window === 'undefined') return;
    if (this.motionRafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.motionRafId);
    }
    const schedule =
      typeof requestAnimationFrame === 'function'
        ? requestAnimationFrame
        : (cb: FrameRequestCallback) => window.setTimeout(cb, 0);
    this.motionRafId = schedule(() => {
      this.motionRafId = null;
      this.scrollMotion.refresh(this.hostEl.nativeElement);
    });
  }

  ngOnInit(): void {
    this.recargarCatalogo();
    if (typeof window !== 'undefined') {
      const onScroll = () => {
        const elevado = (window.scrollY || 0) > 24;
        if (elevado !== this.headerElevado()) {
          this.headerElevado.set(elevado);
        }
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      this.destroyRef.onDestroy(() => window.removeEventListener('scroll', onScroll));
      onScroll();
    }
    this.tiendaService
      .obtenerConfiguracionPublica()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => {} });
    this.tiendaService
      .obtenerCatalogoAlquileres()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({ error: () => {} });
  }

  recargarCatalogo(): void {
    this.tiendaService
      .obtenerCatalogo()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (catalogo) => {
          if (catalogo && catalogo.length > 0 && !this.atraccionHeroSeleccionada()) {
            const primerActivo =
              catalogo.find((a) => a.estado === 'ACTIVO' && a.disponibleParaCompra !== false) || catalogo[0];
            this.seleccionarAtraccionHero(primerActivo);
          }
        },
        error: () => {
          // El estado de error ya se refleja en tiendaService.errorCatalogo()
        }
      });
  }

  seleccionarAtraccionHero(atr: CatalogoAtraccionOnline): void {
    this.atraccionHeroSeleccionada.set(atr);
    if (this.isPorTiempo(atr) && atr.tarifasTiempo?.length) {
      this.tarifaHeroSeleccionada.set(atr.tarifasTiempo[0]);
    } else if (!this.isPorTiempo(atr) && atr.tarifasEvento?.length) {
      this.tarifaHeroSeleccionada.set(atr.tarifasEvento[0]);
    } else {
      this.tarifaHeroSeleccionada.set(null);
    }
  }

  seleccionarTarifaHero(tarifa: TarifaTiempoItem | TarifaEventoItem): void {
    this.tarifaHeroSeleccionada.set(tarifa);
  }

  aumentarCantidadHero(): void {
    this.cantidadHero.update((c) => Math.min(10, c + 1));
  }

  disminuirCantidadHero(): void {
    this.cantidadHero.update((c) => Math.max(1, c - 1));
  }

  agregarDesdeHero(): void {
    const atr = this.atraccionHeroSeleccionada() || this.atraccionesReales()[0];
    if (!atr) return;

    const tarifa = this.tarifaHeroSeleccionada();
    const cantidad = this.cantidadHero();
    const esTiempo = this.isPorTiempo(atr);
    const precioUnitario = this.precioUnitarioHero();
    const subtotal = this.totalHeroCalculado();

    const duracion = esTiempo
      ? (tarifa && 'duracionMinutos' in tarifa ? tarifa.duracionMinutos : (atr.duracionRecomendadaMinutos || 15))
      : null;
    const intentos = !esTiempo && tarifa && 'intentos' in tarifa ? tarifa.intentos : null;

    const item: ItemCarritoOnline = {
      id: 'hero_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      atraccionId: atr.id,
      nombreAtraccion: atr.nombre,
      tipoAtraccion: esTiempo ? 'TEMPORIZADA' : 'EVENTOS_CAIDAS',
      tipoTarifa: esTiempo ? 'TIEMPO' : 'EVENTO',
      tarifaTiempoId: esTiempo && tarifa ? tarifa.id : null,
      tarifaEventoId: !esTiempo && tarifa ? tarifa.id : null,
      duracionMinutos: duracion,
      intentos: intentos,
      precioUnitario,
      cantidad,
      subtotal,
      nombreMenor: '',
      edadMenor: atr.edadMinima ?? 4,
      horaIngresoEstimada: atr.horaProximoIngreso ?? null,
      ingresoTexto: atr.ingresoTexto || null
    };

    this.tiendaService.agregarAlCarrito(item);
    this.tiendaService.abrirCarrito();
  }

  seleccionarTarifaEnTarjeta(atraccionId: number, tarifa: TarifaTiempoItem | TarifaEventoItem): void {
    this.tarifasSeleccionadasPorAtraccion.update((map) => ({
      ...map,
      [atraccionId]: tarifa
    }));
  }

  obtenerTarifaSeleccionada(atr: CatalogoAtraccionOnline): TarifaTiempoItem | TarifaEventoItem | null {
    return obtenerTarifaSeleccionadaAtraccion(atr, this.tarifasSeleccionadasPorAtraccion()[atr.id]);
  }

  obtenerCantidadTarjeta(atraccionId: number): number {
    return this.cantidadesPorAtraccion()[atraccionId] || 1;
  }

  cambiarCantidadTarjeta(atraccionId: number, delta: number): void {
    this.cantidadesPorAtraccion.update((map) => {
      const actual = map[atraccionId] || 1;
      const nuevo = Math.max(1, Math.min(10, actual + delta));
      return { ...map, [atraccionId]: nuevo };
    });
  }

  obtenerSubtotalTarjeta(atr: CatalogoAtraccionOnline): number {
    const tarifa = this.obtenerTarifaSeleccionada(atr);
    const cantidad = this.obtenerCantidadTarjeta(atr.id);
    const precioUnitario = tarifa?.precio || this.calcularPrecioDesde(atr);
    return precioUnitario * cantidad;
  }

  agregarDirectoDesdeTarjeta(atr: CatalogoAtraccionOnline): void {
    const tarifa = this.obtenerTarifaSeleccionada(atr);
    const cantidad = this.obtenerCantidadTarjeta(atr.id);
    const esTiempo = this.isPorTiempo(atr);
    const precioUnitario = tarifa?.precio || this.calcularPrecioDesde(atr);
    const subtotal = precioUnitario * cantidad;

    const duracion = esTiempo
      ? (tarifa && 'duracionMinutos' in tarifa ? tarifa.duracionMinutos : (atr.duracionRecomendadaMinutos || 15))
      : null;
    const intentos = !esTiempo && tarifa && 'intentos' in tarifa ? tarifa.intentos : null;

    const item: ItemCarritoOnline = {
      id: 'card_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
      atraccionId: atr.id,
      nombreAtraccion: atr.nombre,
      tipoAtraccion: esTiempo ? 'TEMPORIZADA' : 'EVENTOS_CAIDAS',
      tipoTarifa: esTiempo ? 'TIEMPO' : 'EVENTO',
      tarifaTiempoId: esTiempo && tarifa ? tarifa.id : null,
      tarifaEventoId: !esTiempo && tarifa ? tarifa.id : null,
      duracionMinutos: duracion,
      intentos: intentos,
      precioUnitario,
      cantidad,
      subtotal,
      nombreMenor: '',
      edadMenor: atr.edadMinima ?? 4,
      horaIngresoEstimada: atr.horaProximoIngreso ?? null,
      ingresoTexto: atr.ingresoTexto || null
    };

    this.tiendaService.agregarAlCarrito(item);
    this.tiendaService.abrirCarrito();
  }

  cardColorClass(idx: number): string {
    return cardColorClassUtil(idx);
  }

  isPorTiempo(atr: CatalogoAtraccionOnline | null | undefined): boolean {
    return esAtraccionPorTiempo(atr);
  }

  isPorCaidas(atr: CatalogoAtraccionOnline | null | undefined): boolean {
    return esAtraccionPorCaidas(atr);
  }

  abrirModalAtraccion(atr: CatalogoAtraccionOnline): void {
    this.atraccionNormas.set(null);
    this.atraccionSeleccionada.set(atr);
  }

  abrirModalNormas(atr: CatalogoAtraccionOnline): void {
    this.atraccionNormas.set(atr);
  }

  onComprarDesdeNormas(): void {
    const atr = this.atraccionNormas();
    if (atr) {
      this.abrirModalAtraccion(atr);
    }
  }

  onItemAgregado(item: ItemCarritoOnline): void {
    this.tiendaService.agregarAlCarrito(item);
    this.atraccionSeleccionada.set(null);
    this.tiendaService.abrirCarrito();
  }

  toggleFaq(index: number): void {
    this.faqs.update((items) =>
      items.map((item, i) =>
        i === index ? { ...item, abierto: !item.abierto } : item
      )
    );
  }

  calcularPrecioDesde(atr: CatalogoAtraccionOnline | null | undefined): number {
    return calcularPrecioDesdeUtil(atr);
  }
}
