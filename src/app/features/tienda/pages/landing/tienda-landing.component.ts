import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TiendaService } from '../../../../core/services/tienda.service';
import { getLocalDateIso } from '../../../../core/utils/date.util';
import {
  CatalogoAtraccionOnline,
  ItemCarritoOnline,
  TarifaEventoItem,
  TarifaTiempoItem
} from '../../../../core/models/tienda.model';
import { ModalidadModalComponent } from '../../components/modalidad-modal/modalidad-modal.component';
import { NormasModalComponent } from '../../components/normas-modal/normas-modal.component';
import { CarritoDrawerComponent } from '../../components/carrito-drawer/carrito-drawer.component';

export type FiltroCategoria = 'TODAS' | 'PEQUENOS' | 'GRANDES' | 'TIEMPO' | 'CAIDAS';

interface FaqItem {
  pregunta: string;
  respuesta: string;
  abierto: boolean;
}

@Component({
  selector: 'app-tienda-landing',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    ModalidadModalComponent,
    NormasModalComponent,
    CarritoDrawerComponent
  ],
  template: `
    <div class="min-h-screen overflow-x-hidden bg-[#fffaf1] text-[#152f55] font-sans selection:bg-[#f7c94a] selection:text-[#193c72]">
      
      <!-- 1. Top Announcement Bars [Figma Make + Datos en Vivo] -->
      <aside aria-label="Aviso comercial" class="w-full relative z-40 border-b border-transparent">
        <div class="bg-[#ff6044] px-4 py-2.5 text-center text-[11px] font-bold tracking-wide text-white sm:text-xs shadow-sm">
          <span class="mr-2">¡PARQUE ABIERTO HOY HASTA LAS 9:00 PM!</span>
          <span class="hidden font-medium opacity-95 md:inline">
            • {{ cuposTotalesLibres() }} cupos libres en vivo · Compra en línea y entra directo sin filas
          </span>
        </div>
        <div class="bg-[#193c72] px-4 py-2 text-center text-[11px] font-semibold text-white/90">
          <span class="mr-2">Pagos 100% seguros</span>
          <span class="font-normal text-white/70">con Nequi, PSE y Tarjetas</span>
        </div>
      </aside>

      <!-- 2. Header & Navbar [Figma Make 1:1 + Better-UI Polish] -->
      <header class="relative z-30 bg-[#fffaf1] border-b border-[#193c72]/10 backdrop-blur-sm">
        <div class="mx-auto flex h-[78px] max-w-[1440px] items-center justify-between px-5 lg:px-8">
          
          <!-- Logo Oficial con Chispas y Badge Amarillo -->
          <a routerLink="/" class="flex items-center gap-3 group" aria-label="Territorio de Niños, inicio">
            <span class="relative grid h-10 w-10 place-items-center rounded-full bg-[#f7c94a] text-[#193c72] motion-safe:group-hover:scale-105 motion-safe:transition-[transform] duration-150 ease-out border border-transparent">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4L12 3Z" />
                <path d="m18.5 14 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
              </svg>
              <span class="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#ff6044]"></span>
            </span>
            <span class="leading-none">
              <span class="block text-[9px] font-bold uppercase tracking-[.23em] text-[#ff6044]">Territorio de</span>
              <span class="font-display text-[21px] font-black tracking-tight text-[#193c72]">NIÑOS</span>
              <span class="ml-1 text-[8px] font-bold uppercase tracking-[.18em] text-[#60738e]">Parque de aventuras</span>
            </span>
          </a>

          <!-- Enlaces de Navegación -->
          <nav class="hidden items-center gap-6 text-[12px] font-bold xl:flex" aria-label="Navegación principal">
            <a href="#boletos" class="motion-safe:transition-[color] duration-150 ease-out hover:text-[#ff6044]">Boletas</a>
            <a href="#atracciones" class="motion-safe:transition-[color] duration-150 ease-out hover:text-[#ff6044]">Atracciones</a>
            <a href="#como-funciona" class="motion-safe:transition-[color] duration-150 ease-out hover:text-[#ff6044]">Cómo Funciona</a>
            <a href="#cumpleanos" class="motion-safe:transition-[color] duration-150 ease-out hover:text-[#ff6044]">Cumpleaños</a>
            <a href="#preguntas" class="motion-safe:transition-[color] duration-150 ease-out hover:text-[#ff6044]">Preguntas</a>
            <a href="#ubicacion" class="motion-safe:transition-[color] duration-150 ease-out hover:text-[#ff6044]">Ubicación</a>
          </nav>

          <!-- Acciones Comerciales -->
          <div class="flex items-center gap-1 sm:gap-2">
            <!-- Botón Mis Boletos -->
            <a
              routerLink="/mis-boletos"
              class="hidden sm:inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out hover:bg-white enabled:active:scale-[0.96] text-[#193c72] border border-transparent hover:border-[#193c72]/10"
              title="Consultar mis boletos comprados con QR">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Z" />
                <path d="M13 8v2M13 14v2" />
              </svg>
              <span>Mis Boletos</span>
            </a>

            <span class="hidden h-6 w-px bg-[#193c72]/15 sm:block" aria-hidden="true"></span>

            <a
              routerLink="/login"
              class="hidden rounded-full px-3.5 py-2 text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out hover:bg-white enabled:active:scale-[0.96] lg:block text-[#193c72] border border-transparent hover:border-[#193c72]/10">
              Personal & Taquilla
            </a>

            <!-- Botón Cesta Circular Navy con Badge Amarillo -->
            <button
              type="button"
              (click)="tiendaService.abrirCarrito()"
              class="relative ml-1 grid h-10 w-10 place-items-center rounded-full bg-[#193c72] text-white motion-safe:transition-[background-color,transform] duration-150 ease-out hover:bg-[#ff6044] enabled:active:scale-[0.96] border border-transparent"
              aria-label="Abrir cesta de compras">
              <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M6 8h12l-1 12H7L6 8Z" />
                <path d="M9 9V6a3 3 0 0 1 6 0v3" />
              </svg>
              @if (tiendaService.totalItems() > 0) {
                <span class="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-[#f7c94a] px-1 text-[10px] font-black text-[#193c72] shadow-sm">
                  {{ tiendaService.totalItems() }}
                </span>
              }
            </button>

            <!-- Toggle Menú Móvil -->
            <button
              type="button"
              (click)="menuMovilAbierto.set(!menuMovilAbierto())"
              class="ml-1 grid h-10 w-10 place-items-center rounded-full border border-[#193c72]/15 xl:hidden text-[#193c72] enabled:active:scale-[0.96] motion-safe:transition-[transform,background-color] duration-150"
              aria-label="Abrir menú de navegación">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                @if (menuMovilAbierto()) {
                  <path d="m6 6 12 12M18 6 6 18" />
                } @else {
                  <path d="M4 7h16M4 12h16M4 17h16" />
                }
              </svg>
            </button>
          </div>

        </div>

        <!-- Menú Móvil Desplegable -->
        @if (menuMovilAbierto()) {
          <div class="absolute left-0 top-full w-full border-t border-[#193c72]/10 bg-[#fffaf1] px-6 py-6 shadow-xl xl:hidden z-50 overscroll-contain">
            <nav class="grid gap-4 font-bold text-sm text-[#193c72]">
              <a (click)="menuMovilAbierto.set(false)" href="#boletos" class="hover:text-[#ff6044]">Boletas</a>
              <a (click)="menuMovilAbierto.set(false)" href="#atracciones" class="hover:text-[#ff6044]">Atracciones</a>
              <a (click)="menuMovilAbierto.set(false)" href="#como-funciona" class="hover:text-[#ff6044]">Cómo Funciona</a>
              <a (click)="menuMovilAbierto.set(false)" href="#cumpleanos" class="hover:text-[#ff6044]">Cumpleaños</a>
              <a (click)="menuMovilAbierto.set(false)" href="#preguntas" class="hover:text-[#ff6044]">Preguntas</a>
              <a (click)="menuMovilAbierto.set(false)" href="#ubicacion" class="hover:text-[#ff6044]">Ubicación</a>
              <a (click)="menuMovilAbierto.set(false)" routerLink="/mis-boletos" class="hover:text-[#ff6044]">Mis Boletos</a>
              <a (click)="menuMovilAbierto.set(false)" routerLink="/login" class="hover:text-[#ff6044]">Personal y Taquilla</a>
            </nav>
          </div>
        }
      </header>

      <main>
        
        <!-- 3. Hero Section con Fotografía Oficial del Carrusel [Figma Make 1:1] -->
        <section class="relative min-h-[680px] overflow-hidden bg-[#193c72] lg:min-h-[720px]">
          <!-- Imagen de Carrusel con contorno Better-UI -->
          <img
            src="/parque-hero.png"
            alt="Familias disfrutando del parque de atracciones infantil"
            class="absolute inset-0 h-full w-full object-cover object-[62%_center] outline outline-1 -outline-offset-1 outline-black/10" />

          <!-- Degradados de Profundidad Idénticos al Mockup -->
          <div class="absolute inset-0 bg-gradient-to-r from-[#102d5b] via-[#153767]/85 to-[#153767]/10" aria-hidden="true"></div>
          <div class="absolute inset-0 bg-gradient-to-t from-[#10274b]/65 via-transparent to-transparent" aria-hidden="true"></div>
          <div class="absolute -left-16 bottom-16 h-56 w-56 rounded-full border-[45px] border-[#f7c94a]/15 pointer-events-none" aria-hidden="true"></div>

          <div class="relative mx-auto flex min-h-[680px] max-w-[1440px] items-center px-5 py-16 lg:min-h-[720px] lg:px-8">
            <div class="max-w-[660px] text-white">
              <div class="mb-5 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-2 text-[11px] font-bold uppercase tracking-[.17em] backdrop-blur-sm">
                <span class="h-2 w-2 rounded-full bg-[#f7c94a]"></span>
                <span>Diversión para toda la familia</span>
              </div>
              <h1 class="font-display text-[50px] font-black leading-[.92] tracking-[-.045em] sm:text-[72px] lg:text-[88px]">
                Pequeñas<br />aventuras,<br /><span class="text-[#f7c94a]">grandes historias.</span>
              </h1>
              <p class="mt-7 max-w-lg text-base leading-relaxed text-white/85 sm:text-lg">
                Un territorio creado para que los niños exploren, rían y vivan momentos que recordarán para siempre. Compra tus boletas hoy y ahorra tiempo en la entrada.
              </p>
              <div class="mt-9 flex flex-wrap items-center gap-4">
                <a
                  href="#boletos"
                  class="group inline-flex items-center gap-4 rounded-full bg-[#ff6044] pl-7 pr-6 py-4 text-sm font-black text-white shadow-[0_10px_28px_rgba(255,96,68,.35)] border border-transparent motion-safe:transition-[transform,background-color,box-shadow] duration-150 ease-out hover:-translate-y-0.5 hover:bg-[#ff735a] enabled:active:scale-[0.96]">
                  <span>Comprar boletos</span>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="motion-safe:transition-[transform] duration-150 ease-out group-hover:translate-x-1">
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </a>
                <span class="flex items-center gap-2 text-xs font-bold text-white/80">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-[#f7c94a]">
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                  <span>Entrada inmediata sin filas</span>
                </span>
              </div>
            </div>
          </div>

          <!-- Barra de 4 Métricas Inferior [Figma Make 1:1 + Datos Reales del Parque] -->
          <div class="absolute bottom-0 left-0 right-0 mx-auto grid max-w-[1440px] grid-cols-2 border-t border-white/20 bg-[#102d5b]/80 text-white backdrop-blur-md md:grid-cols-4">
            
            <div class="flex items-center gap-3 border-r border-t border-white/15 p-4 md:border-t-0 lg:px-8 lg:py-5">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="shrink-0 text-[#f7c94a]">
                <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
              </svg>
              <span>
                <b class="block text-[10px] uppercase tracking-widest text-white/55">Horario Hoy</b>
                <span class="text-xs font-semibold sm:text-sm">10:00 AM – 9:00 PM</span>
              </span>
            </div>

            <div class="flex items-center gap-3 border-r border-t border-white/15 p-4 md:border-t-0 lg:px-8 lg:py-5">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="shrink-0 text-[#f7c94a]">
                <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" />
              </svg>
              <span>
                <b class="block text-[10px] uppercase tracking-widest text-white/55">Aforo en vivo</b>
                <span class="text-xs font-semibold sm:text-sm">{{ cuposTotalesLibres() }} cupos libres</span>
              </span>
            </div>

            <div class="flex items-center gap-3 border-r border-t border-white/15 p-4 md:border-t-0 lg:px-8 lg:py-5">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="shrink-0 text-[#f7c94a]">
                <circle cx="9" cy="9" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 6.5a3 3 0 0 1 0 5.8M17 15a4.5 4.5 0 0 1 3.5 4" />
              </svg>
              <span>
                <b class="block text-[10px] uppercase tracking-widest text-white/55">Diseñado para</b>
                <span class="text-xs font-semibold sm:text-sm">Niños de 1 a 12 años</span>
              </span>
            </div>

            <div class="flex items-center gap-3 border-t border-white/15 p-4 md:border-t-0 lg:px-8 lg:py-5">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="shrink-0 text-[#f7c94a]">
                <path d="M12 3 4.5 6v5c0 4.6 3.2 8 7.5 10 4.3-2 7.5-5.4 7.5-10V6L12 3Z" /><path d="m8.5 12 2.2 2.2 4.8-5" />
              </svg>
              <span>
                <b class="block text-[10px] uppercase tracking-widest text-white/55">Compra protegida</b>
                <span class="text-xs font-semibold sm:text-sm">Cambios hasta 24 h antes</span>
              </span>
            </div>

          </div>
        </section>

        <!-- 4. Sección de Boletos: Split Card [Figma Make 1:1 + Better-UI Radios Concéntricos] -->
        <section id="boletos" class="relative px-5 py-20 lg:px-8 lg:py-28">
          <div class="mx-auto max-w-[1240px]">
            <div class="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
              <div>
                <p class="mb-3 text-xs font-black uppercase tracking-[.2em] text-[#ff6044]">Tu aventura comienza aquí</p>
                <h2 class="font-display max-w-xl text-4xl font-black leading-tight tracking-tight sm:text-5xl">
                  Elige tu entrada<br />y prepárate para jugar
                </h2>
              </div>
              <p class="max-w-sm text-sm leading-relaxed text-[#5f7087]">
                Compra ahora, recibe tus boletos con código QR en tu pantalla y celular. Llega al parque y entra directo sin hacer filas en taquilla.
              </p>
            </div>

            <!-- Split Card Exacta con Radios Concéntricos (outer 28px, inner 16px + padding) -->
            <div class="grid overflow-hidden rounded-[28px] bg-white shadow-[0_24px_80px_rgba(25,60,114,.12)] border border-transparent lg:grid-cols-[1.25fr_.75fr]">
              
              <!-- Lado Izquierdo (Blanco) -->
              <div class="p-6 sm:p-10 lg:p-12">
                
                <!-- Selector Rápido de Atracción Real (Pills con Better-UI active scale) -->
                <div class="mb-6 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none" role="tablist" aria-label="Atracciones disponibles">
                  @for (atr of atraccionesReales(); track atr.id) {
                    <button
                      type="button"
                      (click)="seleccionarAtraccionHero(atr)"
                      role="tab"
                      [attr.aria-selected]="atraccionHeroSeleccionada()?.id === atr.id"
                      [class]="atraccionHeroSeleccionada()?.id === atr.id
                        ? 'bg-[#193c72] text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
                      class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out shrink-0 enabled:active:scale-[0.96]">
                      {{ atr.nombre }}
                    </button>
                  }
                </div>

                <div class="flex items-start justify-between gap-5">
                  <div>
                    <div class="flex items-center gap-2 mb-3">
                      <span class="inline-flex rounded-full bg-[#dff3ef] px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#247d74]">
                        {{ atraccionHeroSeleccionada()?.tipoAtraccion === 'TEMPORIZADA' ? '⏱️ Por Tiempo' : '🎯 Por Intentos' }}
                      </span>
                      @if (atraccionHeroSeleccionada()?.cuposLibres; as cupos) {
                        <span class="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700 border border-emerald-200/60">
                          <span class="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
                          {{ cupos }} cupos libres
                        </span>
                      }
                    </div>
                    <h3 class="font-display text-3xl font-black text-[#152f55]">
                      {{ atraccionHeroSeleccionada()?.nombre || 'Entrada Aventura' }}
                    </h3>
                    <p class="mt-2 text-sm text-[#718096]">
                      Acceso de juego seguro · Rango de edad: {{ atraccionHeroSeleccionada()?.edadMinima || 1 }} a {{ atraccionHeroSeleccionada()?.edadMaxima || 12 }} años
                    </p>
                  </div>
                  <div class="text-right shrink-0">
                    <p class="text-xs text-[#718096]">Desde</p>
                    <p class="font-display text-3xl font-black text-[#193c72]">
                      \${{ precioUnitarioHero() | number }}
                    </p>
                    <p class="text-[10px] text-[#718096]">por menor</p>
                  </div>
                </div>

                <!-- Selector de Minutos/Tarifas en Píldoras -->
                @if (atraccionHeroSeleccionada(); as atrActual) {
                  <div class="mt-6 flex flex-wrap gap-2">
                    @for (t of atrActual.tarifasTiempo; track t.id) {
                      <button
                        type="button"
                        (click)="seleccionarTarifaHero(t)"
                        [class]="tarifaHeroSeleccionada()?.id === t.id
                          ? 'border-[#193c72] bg-[#193c72] text-white shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'"
                        class="px-3.5 py-2 rounded-xl border text-xs font-bold motion-safe:transition-[background-color,border-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
                        ⏱️ {{ t.duracionMinutos }} min · \${{ t.precio | number }}
                      </button>
                    }
                    @for (e of atrActual.tarifasEvento; track e.id) {
                      <button
                        type="button"
                        (click)="seleccionarTarifaHero(e)"
                        [class]="tarifaHeroSeleccionada()?.id === e.id
                          ? 'border-[#193c72] bg-[#193c72] text-white shadow-sm'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'"
                        class="px-3.5 py-2 rounded-xl border text-xs font-bold motion-safe:transition-[background-color,border-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
                        🎯 {{ e.intentos }} caídas/turnos · \${{ e.precio | number }}
                      </button>
                    }
                  </div>
                }

                <div class="my-7 h-px bg-[#193c72]/10" aria-hidden="true"></div>

                <!-- 4 Beneficios con Checks -->
                <div class="grid gap-3 text-sm sm:grid-cols-2">
                  <span class="flex items-center gap-2.5">
                    <span class="grid h-6 w-6 place-items-center rounded-full bg-[#fff0e9] text-[#ff6044]">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 4 4L19 6" /></svg>
                    </span>
                    <span class="font-medium text-slate-800">Entrada sin filas en taquilla</span>
                  </span>
                  <span class="flex items-center gap-2.5">
                    <span class="grid h-6 w-6 place-items-center rounded-full bg-[#fff0e9] text-[#ff6044]">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 4 4L19 6" /></svg>
                    </span>
                    <span class="font-medium text-slate-800">Pulsera RFID al llegar</span>
                  </span>
                  <span class="flex items-center gap-2.5">
                    <span class="grid h-6 w-6 place-items-center rounded-full bg-[#fff0e9] text-[#ff6044]">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 4 4L19 6" /></svg>
                    </span>
                    <span class="font-medium text-slate-800">Zona de juegos acolchada</span>
                  </span>
                  <span class="flex items-center gap-2.5">
                    <span class="grid h-6 w-6 place-items-center rounded-full bg-[#fff0e9] text-[#ff6044]">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m5 12 4 4L19 6" /></svg>
                    </span>
                    <span class="font-medium text-slate-800">Acompañante adulto GRATIS</span>
                  </span>
                </div>

                <!-- Caja Beige de Fecha de Ingreso y Stepper (Radius concéntrico = 16px) -->
                <div class="mt-8 flex flex-col gap-4 rounded-2xl bg-[#f6f2e9] p-4 sm:flex-row sm:items-center sm:justify-between border border-transparent">
                  
                  <!-- Vigencia del Día -->
                  <div>
                    <div class="flex items-center gap-2 text-xs font-bold text-slate-700 mb-1.5">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-[#ff6044]">
                        <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
                      </svg>
                      <span>Fecha de ingreso:</span>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="px-2.5 py-1 rounded-lg bg-[#193c72] text-white shadow-xs text-xs font-bold">
                        Hoy ({{ fechaVisitaFormateada() }})
                      </span>
                      <span class="text-xs text-slate-600 font-semibold">
                        · Válido hoy en el parque
                      </span>
                    </div>
                  </div>

                  <!-- Stepper de Boletas -->
                  <div class="flex items-center justify-between gap-4 rounded-full bg-white p-1.5 shadow-xs border border-slate-200/60">
                    <button
                      type="button"
                      (click)="disminuirCantidadHero()"
                      [disabled]="cantidadHero() <= 1"
                      class="grid h-9 w-9 place-items-center rounded-full border border-[#193c72]/15 text-[#193c72] motion-safe:transition-[background-color,color,transform] duration-150 ease-out hover:bg-[#193c72] hover:text-white enabled:active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed"
                      aria-label="Quitar un boleto">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14" /></svg>
                    </button>
                    <span class="min-w-16 text-center select-none">
                      <b class="text-lg text-slate-900 font-black">{{ cantidadHero() }}</b>
                      <span class="ml-1 text-xs text-[#718096]">boletos</span>
                    </span>
                    <button
                      type="button"
                      (click)="aumentarCantidadHero()"
                      [disabled]="cantidadHero() >= 10"
                      class="grid h-9 w-9 place-items-center rounded-full bg-[#193c72] text-white motion-safe:transition-[background-color,transform] duration-150 ease-out hover:bg-[#ff6044] enabled:active:scale-[0.96] disabled:opacity-40 disabled:cursor-not-allowed"
                      aria-label="Agregar un boleto">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14" /></svg>
                    </button>
                  </div>

                </div>

                <!-- Opción de Personalización Avanzada con Modal -->
                @if (atraccionHeroSeleccionada(); as atr) {
                  <div class="mt-4 flex items-center justify-between text-xs text-slate-500 pt-1">
                    <span>¿Quieres asignar nombre y edad exacta al boleto?</span>
                    <button
                      type="button"
                      (click)="abrirModalAtraccion(atr)"
                      class="font-bold text-[#193c72] hover:text-[#ff6044] underline underline-offset-2 motion-safe:transition-[color] duration-150">
                      Personalizar boleta →
                    </button>
                  </div>
                }

              </div>

              <!-- Lado Derecho: Tu Cesta (Navy) -->
              <div class="flex flex-col justify-between bg-[#193c72] p-7 text-white sm:p-10 lg:p-12 border border-transparent">
                <div>
                  <div class="flex items-center justify-between">
                    <p class="text-xs font-bold uppercase tracking-[.16em] text-white/60">Tu cesta express</p>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-[#f7c94a]">
                      <path d="M6 8h12l-1 12H7L6 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" />
                    </svg>
                  </div>
                  <div class="mt-8 flex items-center justify-between border-b border-white/15 pb-4 text-sm">
                    <div>
                      <p class="font-bold text-white">{{ atraccionHeroSeleccionada()?.nombre || 'Entrada Aventura' }} × {{ cantidadHero() }}</p>
                      <p class="text-xs text-white/65 mt-0.5">Ingreso: Hoy ({{ fechaVisitaFormateada() }})</p>
                    </div>
                    <span class="font-display font-black text-lg">\${{ subtotalHeroCalculado() | number }}</span>
                  </div>
                  <div class="flex items-center justify-between pt-4 pb-2 text-xs text-white/75">
                    <span>IVA ({{ tiendaService.porcentajeImpuesto() }}%)</span>
                    <span class="font-mono font-semibold text-white/90">\${{ ivaHeroCalculado() | number }}</span>
                  </div>
                  <div class="flex items-center justify-between py-2 text-xs text-white/70">
                    <span>Acompañante adulto</span>
                    <span class="text-emerald-400 font-bold uppercase tracking-wider">Gratis</span>
                  </div>
                  <div class="flex items-center justify-between pb-4 text-xs text-white/70">
                    <span>Servicio de taquilla online</span>
                    <span class="text-emerald-400 font-bold uppercase tracking-wider">Incluido</span>
                  </div>
                </div>

                <div>
                  <div class="mb-6 flex items-end justify-between border-t border-white/15 pt-5">
                    <span class="font-bold text-white/90">Total a Pagar</span>
                    <span class="font-display text-4xl font-black text-white">
                      \${{ totalHeroCalculado() | number }}
                    </span>
                  </div>

                  <!-- Botón Principal con Optical Balance (pl-7 pr-6) y Better-UI Active Scale -->
                  <button
                    type="button"
                    (click)="agregarDesdeHero()"
                    [disabled]="cantidadHero() === 0 || tiendaService.cargandoCatalogo() || atraccionesReales().length === 0"
                    class="flex w-full items-center justify-between rounded-full bg-[#f7c94a] pl-7 pr-6 py-4 text-sm font-black text-[#193c72] shadow-lg border border-transparent motion-safe:transition-[background-color,transform] duration-150 ease-out hover:bg-white enabled:active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50">
                    <span>Continuar al pago</span>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="motion-safe:translate-x-0.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                  </button>

                  <p class="mt-4 flex items-center justify-center gap-2 text-[10px] text-white/60">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3 4.5 6v5c0 4.6 3.2 8 7.5 10 4.3-2 7.5-5.4 7.5-10V6L12 3Z" /><path d="m8.5 12 2.2 2.2 4.8-5" /></svg>
                    <span>Pago cifrado y 100% seguro (Nequi, PSE, Tarjetas)</span>
                  </p>
                </div>

              </div>

            </div>
          </div>
        </section>

        <!-- 5. Vitrina Dinámica de Atracciones [Figma Make + Filtros Interactivos + Datos Reales] -->
        <section id="atracciones" class="bg-[#193c72] px-5 py-20 text-white lg:px-8 lg:py-28">
          <div class="mx-auto max-w-[1240px]">
            
            <div class="flex flex-col justify-between gap-5 md:flex-row md:items-end">
              <div>
                <p class="mb-3 text-xs font-black uppercase tracking-[.2em] text-[#f7c94a]">Hay un mundo por descubrir</p>
                <h2 class="font-display text-4xl font-black tracking-tight sm:text-5xl">Diversión a su medida</h2>
              </div>
              <p class="max-w-sm text-sm leading-relaxed text-white/70">
                Atracciones acolchadas y seguras, supervisadas por personal capacitado para que los niños disfruten con tranquilidad.
              </p>
            </div>

            <!-- Barra de Filtros Interactiva por Categoría y Edad -->
            <div class="mt-10 flex flex-wrap items-center gap-2" role="tablist" aria-label="Filtrar atracciones">
              <button
                type="button"
                (click)="filtroActivo.set('TODAS')"
                [class]="filtroActivo() === 'TODAS'
                  ? 'bg-white text-[#193c72] shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
                class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
                Todas ({{ totalAtracciones() }})
              </button>
              <button
                type="button"
                (click)="filtroActivo.set('TIEMPO')"
                [class]="filtroActivo() === 'TIEMPO'
                  ? 'bg-white text-[#193c72] shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
                class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
                ⏱️ Por Tiempo
              </button>
              <button
                type="button"
                (click)="filtroActivo.set('CAIDAS')"
                [class]="filtroActivo() === 'CAIDAS'
                  ? 'bg-white text-[#193c72] shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
                class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
                🎯 Por Intentos / Retos
              </button>
              <button
                type="button"
                (click)="filtroActivo.set('PEQUENOS')"
                [class]="filtroActivo() === 'PEQUENOS'
                  ? 'bg-white text-[#193c72] shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
                class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
                👶 Pequeños (1 a 3 años)
              </button>
              <button
                type="button"
                (click)="filtroActivo.set('GRANDES')"
                [class]="filtroActivo() === 'GRANDES'
                  ? 'bg-white text-[#193c72] shadow-sm'
                  : 'bg-white/10 text-white/80 hover:bg-white/20 border border-white/10'"
                class="px-4 py-2 rounded-full text-xs font-bold motion-safe:transition-[background-color,color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
                🧒 Niños (4+ años)
              </button>
            </div>

            <!-- Grilla Dinámica de Atracciones con Paleta Vibrante de Figma Make -->
            <div class="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              @for (atr of atraccionesFiltradas(); track atr.id; let idx = $index) {
                <article
                  [class]="cardColorClass(idx)"
                  class="group flex min-h-[420px] flex-col justify-between overflow-hidden rounded-[28px] p-6 shadow-xl border border-transparent motion-safe:transition-[transform,box-shadow] duration-150 ease-out hover:-translate-y-1.5">
                  
                  <div>
                    <!-- Header de Tarjeta: Índice y Aforo en Vivo -->
                    <div class="flex items-start justify-between">
                      <span class="text-xs font-black tracking-widest opacity-75">0{{ idx + 1 }}</span>
                      <span class="inline-flex items-center gap-1 rounded-full bg-black/15 px-2.5 py-1 text-[10px] font-bold">
                        <span class="h-1.5 w-1.5 rounded-full bg-emerald-300"></span>
                        {{ atr.cuposLibres }} cupos libres
                      </span>
                    </div>

                    <!-- Elemento Gráfico Geométrico Exclusivo de Figma -->
                    <div class="my-5 flex h-20 items-center justify-center">
                      @if (idx % 3 === 0) {
                        <!-- Anillo Concéntrico (Castillo) -->
                        <div class="h-16 w-16 rounded-full border-[8px] border-white/40 shadow-[0_0_0_8px_rgba(255,255,255,.12)]"></div>
                      } @else if (idx % 3 === 1) {
                        <!-- Círculo Cruzado (Piscina Pelotas) -->
                        <div class="relative h-18 w-18 rounded-full border-4 border-white/40">
                          <span class="absolute left-1/2 top-1/2 h-20 w-1 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-white/25"></span>
                          <span class="absolute left-1/2 top-1/2 h-20 w-1 -translate-x-1/2 -translate-y-1/2 -rotate-45 bg-white/25"></span>
                        </div>
                      } @else {
                        <!-- Destello de Aventuras (Piscina de Arena) -->
                        <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="opacity-80">
                          <path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4L12 3Z" />
                          <path d="m18.5 14 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
                        </svg>
                      }
                    </div>

                    <!-- Título y Metadatos -->
                    <h3 class="font-display text-2xl font-black">
                      {{ atr.nombre }}
                    </h3>
                    <p class="mt-1 text-xs font-semibold opacity-85">
                      {{ atr.descripcion || 'Diversión infantil continua y segura' }}
                    </p>
                    <p class="mt-2 text-[11px] font-bold opacity-75">
                      👶 {{ atr.edadMinima }} a {{ atr.edadMaxima }} años • Capacidad: {{ atr.capacidadMaxima }} niños
                    </p>

                    <!-- Selector de Tarifas en la Tarjeta -->
                    @if (atr.tarifasTiempo.length) {
                      <div class="mt-4 flex flex-wrap gap-1.5">
                        @for (tarifa of atr.tarifasTiempo; track tarifa.id) {
                          <button
                            type="button"
                            (click)="seleccionarTarifaEnTarjeta(atr.id, tarifa)"
                            [class]="obtenerTarifaSeleccionada(atr)?.id === tarifa.id
                              ? 'bg-white text-slate-900 shadow-sm font-black'
                              : 'bg-black/15 text-white/90 hover:bg-black/25 font-semibold'"
                            class="px-2.5 py-1 rounded-lg text-[11px] motion-safe:transition-[background-color,color] duration-150 enabled:active:scale-[0.96]">
                            {{ tarifa.duracionMinutos }}m · \${{ tarifa.precio | number }}
                          </button>
                        }
                      </div>
                    } @else if (atr.tarifasEvento.length) {
                      <div class="mt-4 flex flex-wrap gap-1.5">
                        @for (tarifa of atr.tarifasEvento; track tarifa.id) {
                          <button
                            type="button"
                            (click)="seleccionarTarifaEnTarjeta(atr.id, tarifa)"
                            [class]="obtenerTarifaSeleccionada(atr)?.id === tarifa.id
                              ? 'bg-white text-slate-900 shadow-sm font-black'
                              : 'bg-black/15 text-white/90 hover:bg-black/25 font-semibold'"
                            class="px-2.5 py-1 rounded-lg text-[11px] motion-safe:transition-[background-color,color] duration-150 enabled:active:scale-[0.96]">
                            {{ tarifa.intentos }} caídas · \${{ tarifa.precio | number }}
                          </button>
                        }
                      </div>
                    }
                  </div>

                  <!-- Acciones de Compra y Configuración de Menor -->
                  <div class="mt-6 border-t border-black/10 pt-4">
                    
                    <div class="mb-3 flex items-center justify-between text-xs">
                      <!-- Stepper de Cantidad -->
                      <div class="flex items-center gap-2 rounded-full bg-black/15 px-2 py-1">
                        <button
                          type="button"
                          (click)="cambiarCantidadTarjeta(atr.id, -1)"
                          class="h-6 w-6 grid place-items-center rounded-full hover:bg-black/20 font-bold enabled:active:scale-[0.96]"
                          aria-label="Restar una boleta">
                          -
                        </button>
                        <span class="font-black px-1">{{ obtenerCantidadTarjeta(atr.id) }}</span>
                        <button
                          type="button"
                          (click)="cambiarCantidadTarjeta(atr.id, 1)"
                          class="h-6 w-6 grid place-items-center rounded-full hover:bg-black/20 font-bold enabled:active:scale-[0.96]"
                          aria-label="Sumar una boleta">
                          +
                        </button>
                      </div>

                      <!-- Subtotal -->
                      <div class="text-right">
                        <span class="text-[10px] block opacity-75 uppercase">Subtotal</span>
                        <span class="font-display text-lg font-black">
                          \${{ obtenerSubtotalTarjeta(atr) | number }}
                        </span>
                      </div>
                    </div>

                    <!-- Botón Principal: Agregar Boleta a Cesta -->
                    <button
                      type="button"
                      (click)="agregarDirectoDesdeTarjeta(atr)"
                      class="flex w-full items-center justify-between rounded-xl bg-white px-4 py-3 text-xs font-black text-[#193c72] shadow-sm motion-safe:transition-[transform,background-color] duration-150 ease-out hover:bg-slate-100 enabled:active:scale-[0.96]">
                      <span>Comprar Boleta</span>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
                    </button>

                    <!-- Enlaces Secundarios: Personalizar Menor & Normas -->
                    <div class="mt-2.5 flex items-center justify-between text-[11px] font-bold opacity-85">
                      <button
                        type="button"
                        (click)="abrirModalAtraccion(atr)"
                        class="hover:underline flex items-center gap-1 enabled:active:scale-[0.96]">
                        <span>✏️ Asignar menor</span>
                      </button>
                      <button
                        type="button"
                        (click)="abrirModalNormas(atr)"
                        class="hover:underline flex items-center gap-1 enabled:active:scale-[0.96]">
                        <span>🛡️ Normas de seguridad</span>
                      </button>
                    </div>

                  </div>

                </article>
              }
            </div>

          </div>
        </section>

        <!-- 6. Cómo Funciona en 3 Pasos [Figma Make 1:1] -->
        <section id="como-funciona" class="px-5 py-20 lg:px-8 lg:py-28">
          <div class="mx-auto max-w-[1100px] text-center">
            <p class="mb-3 text-xs font-black uppercase tracking-[.2em] text-[#ff6044]">Cero complicaciones</p>
            <h2 class="font-display text-4xl font-black tracking-tight sm:text-5xl">De tu celular a la diversión</h2>
            
            <div class="relative mt-14 grid gap-10 md:grid-cols-3">
              <div class="absolute left-[16%] right-[16%] top-9 hidden border-t-2 border-dashed border-[#193c72]/15 md:block" aria-hidden="true"></div>

              <!-- Paso 1 -->
              <div class="relative">
                <span class="relative mx-auto grid h-[72px] w-[72px] place-items-center rounded-full bg-white text-[#193c72] shadow-[0_10px_35px_rgba(25,60,114,.13)] border border-transparent">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" />
                  </svg>
                  <b class="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-[#ff6044] text-[10px] text-white">1</b>
                </span>
                <h3 class="mt-6 font-display text-xl font-black">Elige tu fecha</h3>
                <p class="mx-auto mt-2 max-w-[250px] text-sm leading-relaxed text-[#718096]">
                  Selecciona el día que mejor le quede a tu familia y tus atracciones favoritas.
                </p>
              </div>

              <!-- Paso 2 -->
              <div class="relative">
                <span class="relative mx-auto grid h-[72px] w-[72px] place-items-center rounded-full bg-white text-[#193c72] shadow-[0_10px_35px_rgba(25,60,114,.13)] border border-transparent">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M3 10h18M7 15h3" />
                  </svg>
                  <b class="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-[#ff6044] text-[10px] text-white">2</b>
                </span>
                <h3 class="mt-6 font-display text-xl font-black">Paga en línea</h3>
                <p class="mx-auto mt-2 max-w-[250px] text-sm leading-relaxed text-[#718096]">
                  Usa Nequi, PSE o tu tarjeta bancaria de forma 100% segura y cifrada.
                </p>
              </div>

              <!-- Paso 3 -->
              <div class="relative">
                <span class="relative mx-auto grid h-[72px] w-[72px] place-items-center rounded-full bg-white text-[#193c72] shadow-[0_10px_35px_rgba(25,60,114,.13)] border border-transparent">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M4 6h16v4a2 2 0 0 0 0 4v4H4v-4a2 2 0 0 0 0-4V6Z" /><path d="M13 8v2M13 14v2" />
                  </svg>
                  <b class="absolute -right-1 -top-1 grid h-6 w-6 place-items-center rounded-full bg-[#ff6044] text-[10px] text-white">3</b>
                </span>
                <h3 class="mt-6 font-display text-xl font-black">Entra directo</h3>
                <p class="mx-auto mt-2 max-w-[250px] text-sm leading-relaxed text-[#718096]">
                  Muestra tu código QR en tu celular en la entrada para recibir tu pulsera NFC.
                </p>
              </div>

            </div>

          </div>
        </section>

        <!-- 7. Banner de Cumpleaños Split [Figma Make 1:1] -->
        <section id="cumpleanos" class="mx-5 overflow-hidden rounded-[32px] bg-[#f7c94a] lg:mx-8 border border-transparent">
          <div class="mx-auto grid max-w-[1240px] lg:grid-cols-2">
            
            <div class="flex flex-col justify-center px-7 py-16 sm:px-12 lg:py-24">
              <p class="mb-3 text-xs font-black uppercase tracking-[.2em] text-[#ff6044]">Celebra con nosotros</p>
              <h2 class="font-display text-4xl font-black leading-tight tracking-tight sm:text-5xl text-[#193c72]">
                Su día especial<br />merece ser gigante.
              </h2>
              <p class="mt-5 max-w-md text-sm leading-relaxed text-[#334c6f]">
                Armamos una celebración llena de juegos, atracciones acolchadas, comida deliciosa y aventuras. Tú disfruta; nuestro equipo se encarga de todo.
              </p>
              <a
                href="#ubicacion"
                class="mt-8 inline-flex w-fit items-center gap-3 rounded-full bg-[#193c72] pl-6 pr-5 py-4 text-sm font-black text-white hover:bg-[#102d5b] motion-safe:transition-[background-color,transform] duration-150 ease-out enabled:active:scale-[0.96]">
                <span>Cotizar fiesta infantil</span>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </a>
            </div>

            <div class="relative min-h-[370px] overflow-hidden bg-[#ff6044] p-10">
              <div class="absolute -right-14 -top-14 h-64 w-64 rounded-full border-[55px] border-[#f7c94a]/70 pointer-events-none" aria-hidden="true"></div>
              <div class="absolute bottom-12 left-12 grid h-48 w-48 place-items-center rounded-full bg-white/15 text-white">
                <svg width="105" height="105" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                  <path d="m12 3 1.4 4.1L17.5 8.5l-4.1 1.4L12 14l-1.4-4.1-4.1-1.4 4.1-1.4L12 3Z" />
                  <path d="m18.5 14 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
                </svg>
              </div>
              <p class="absolute bottom-12 right-10 max-w-[150px] font-display text-2xl font-black leading-tight text-white">
                Fiestas que nunca se olvidan.
              </p>
            </div>

          </div>
        </section>

        <!-- 8. Sección de Preguntas Frecuentes [Figma Make 1:1 + Better-UI] -->
        <section id="preguntas" class="px-5 py-20 lg:px-8 lg:py-28">
          <div class="mx-auto grid max-w-[1100px] gap-12 lg:grid-cols-[.7fr_1.3fr]">
            
            <div>
              <p class="mb-3 text-xs font-black uppercase tracking-[.2em] text-[#ff6044]">Antes de venir</p>
              <h2 class="font-display text-4xl font-black tracking-tight text-[#152f55]">Preguntas<br />frecuentes</h2>
              <p class="mt-5 max-w-xs text-sm leading-relaxed text-[#718096]">
                ¿Tienes dudas sobre las edades, el ingreso o la compra online? Nuestro equipo está listo para ayudarte.
              </p>
              <a href="#ubicacion" class="mt-5 inline-flex items-center gap-2 text-sm font-black text-[#ff6044] hover:underline">
                <span>Contactar atención al cliente</span>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
              </a>
            </div>

            <div class="divide-y divide-[#193c72]/12 border-y border-[#193c72]/12">
              @for (faq of faqs(); track faq.pregunta; let idx = $index) {
                <div>
                  <button
                    type="button"
                    (click)="toggleFaq(idx)"
                    class="flex w-full items-center justify-between gap-5 py-6 text-left font-bold text-base hover:text-[#ff6044] motion-safe:transition-[color] duration-150 ease-out enabled:active:scale-[0.99]">
                    <span>{{ faq.pregunta }}</span>
                    <span
                      [class.rotate-180]="faq.abierto"
                      [class.bg-[#193c72]]="faq.abierto"
                      [class.text-white]="faq.abierto"
                      class="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#193c72]/15 motion-safe:transition-[transform,background-color,color] duration-150">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m8 10 4 4 4-4" /></svg>
                    </span>
                  </button>
                  @if (faq.abierto) {
                    <p class="max-w-2xl pb-6 pr-12 text-sm leading-relaxed text-[#718096]">
                      {{ faq.respuesta }}
                    </p>
                  }
                </div>
              }
            </div>

          </div>
        </section>

        <!-- 9. Ubicación (Pastilla Menta) [Figma Make 1:1] -->
        <section id="ubicacion" class="bg-[#dff3ef] px-5 py-16 lg:px-8">
          <div class="mx-auto flex max-w-[1100px] flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            
            <div class="flex items-center gap-5">
              <span class="grid h-16 w-16 place-items-center rounded-full bg-[#193c72] text-white shrink-0 shadow-sm">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" />
                </svg>
              </span>
              <span>
                <p class="text-xs font-black uppercase tracking-widest text-[#248378]">Ven a visitarnos</p>
                <h2 class="font-display mt-1 text-2xl font-black text-[#152f55]">Cali, Valle del Cauca</h2>
                <p class="mt-1 text-sm text-[#5f7087]">Abierto todos los días · 10:00 AM a 9:00 PM</p>
              </span>
            </div>

            <a
              href="https://maps.google.com/?q=Territorio+de+Ninos"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-3 rounded-full border-2 border-[#193c72] pl-6 pr-5 py-3.5 text-sm font-black text-[#193c72] motion-safe:transition-[background-color,color,transform] duration-150 ease-out hover:bg-[#193c72] hover:text-white enabled:active:scale-[0.96]">
              <span>Ver cómo llegar</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
            </a>

          </div>
        </section>

      </main>

      <!-- 10. Footer [Figma Make 1:1] -->
      <footer class="bg-[#102d5b] px-5 pb-8 pt-16 text-white lg:px-8 border-t border-white/10">
        <div class="mx-auto max-w-[1240px]">
          
          <div class="grid gap-10 border-b border-white/12 pb-12 md:grid-cols-4">
            <div class="md:col-span-2">
              <p class="font-display text-3xl font-black text-[#f7c94a]">
                TERRITORIO<br />DE NIÑOS
              </p>
              <p class="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
                Donde cada visita se convierte en una historia feliz para contar. Parque infantil bajo techo en Cali.
              </p>
            </div>

            <div>
              <p class="mb-4 text-xs font-black uppercase tracking-widest text-white/45">Explora</p>
              <div class="grid gap-2.5 text-sm font-semibold">
                <a href="#boletos" class="hover:text-[#f7c94a] motion-safe:transition-[color] duration-150">Boletas</a>
                <a href="#atracciones" class="hover:text-[#f7c94a] motion-safe:transition-[color] duration-150">Atracciones</a>
                <a href="#como-funciona" class="hover:text-[#f7c94a] motion-safe:transition-[color] duration-150">Cómo funciona</a>
                <a href="#cumpleanos" class="hover:text-[#f7c94a] motion-safe:transition-[color] duration-150">Cumpleaños</a>
              </div>
            </div>

            <div>
              <p class="mb-4 text-xs font-black uppercase tracking-widest text-white/45">Soporte y Boletos</p>
              <div class="grid gap-2.5 text-sm font-semibold">
                <a href="#preguntas" class="hover:text-[#f7c94a] motion-safe:transition-[color] duration-150">Preguntas frecuentes</a>
                <a routerLink="/mis-boletos" class="hover:text-[#f7c94a] motion-safe:transition-[color] duration-150">Consultar Mis boletos</a>
                <a routerLink="/login" class="hover:text-[#f7c94a] motion-safe:transition-[color] duration-150">Acceso Operativo</a>
              </div>
            </div>
          </div>

          <div class="flex flex-col justify-between gap-3 pt-7 text-[11px] text-white/45 sm:flex-row">
            <p>© {{ anioActual }} Territorio de Niños S.A.S. Todos los derechos reservados.</p>
            <p>Hecho para pequeñas grandes aventuras.</p>
          </div>

        </div>
      </footer>

    </div>

    <!-- Modal de Configuración Detallada de Boleta -->
    @if (atraccionSeleccionada()) {
      <app-modalidad-modal
        [atraccion]="atraccionSeleccionada()"
        (close)="atraccionSeleccionada.set(null)"
        (addToCart)="onItemAgregado($event)" />
    }

    <!-- Modal de Normas y Detalles -->
    @if (atraccionNormas()) {
      <app-normas-modal
        [atraccion]="atraccionNormas()"
        (cerrar)="atraccionNormas.set(null)"
        (comprar)="onComprarDesdeNormas()" />
    }

    <!-- Drawer del Carrito con Checkout Completo -->
    @if (tiendaService.carritoAbierto()) {
      <app-carrito-drawer
        (close)="tiendaService.cerrarCarrito()"
        (configurarAtraccion)="abrirModalAtraccion($event)" />
    }
  `
})
export class TiendaLandingComponent implements OnInit {
  readonly tiendaService = inject(TiendaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly atraccionSeleccionada = signal<CatalogoAtraccionOnline | null>(null);
  readonly atraccionNormas = signal<CatalogoAtraccionOnline | null>(null);
  readonly filtroActivo = signal<FiltroCategoria>('TODAS');
  readonly menuMovilAbierto = signal<boolean>(false);

  // Fecha de visita (vigente para hoy en zona horaria local)
  readonly fechaMinima = getLocalDateIso();
  readonly fechaVisita = signal<string>(getLocalDateIso());

  // Estado del Configurador Interactivo de Pases en el Hero / Split Card
  readonly atraccionHeroSeleccionada = signal<CatalogoAtraccionOnline | null>(null);
  readonly tarifaHeroSeleccionada = signal<TarifaTiempoItem | TarifaEventoItem | null>(null);
  readonly cantidadHero = signal<number>(1);

  // Estado por atracción para selección rápida en las tarjetas de la vitrina
  readonly tarifasSeleccionadasPorAtraccion = signal<Record<number, TarifaTiempoItem | TarifaEventoItem>>({});
  readonly cantidadesPorAtraccion = signal<Record<number, number>>({});

  readonly anioActual = new Date().getFullYear();

  readonly faqs = signal<FaqItem[]>([
    {
      pregunta: '¿Desde qué edad pagan los niños?',
      respuesta: 'Los niños menores de 1 año entran gratis como acompañantes. A partir de 1 año de edad, el menor requiere su boleto para disfrutar de las zonas de juego.',
      abierto: false
    },
    {
      pregunta: '¿Puedo cambiar la fecha de mi visita?',
      respuesta: 'Sí. Puedes solicitar cambio de fecha hasta 24 horas antes desde la sección Mis Boletos o comunicándote con nuestro equipo de atención.',
      abierto: false
    },
    {
      pregunta: '¿Qué incluye el boleto de entrada?',
      respuesta: 'Cada boleto incluye acceso seguro a la atracción seleccionada, supervisión de operarios certificados, uso de medias antideslizantes requeridas y seguro de cobertura.',
      abierto: false
    },
    {
      pregunta: '¿El adulto acompañante debe pagar entrada?',
      respuesta: '¡No! 1 adulto acompañante ingresa totalmente GRATIS por cada menor con boleto válido.',
      abierto: false
    }
  ]);

  // Solo mostramos atracciones reales activas y disponibles para venta en el parque
  readonly atraccionesReales = computed(() => {
    return this.tiendaService.catalogo().filter((a) => a.estado === 'ACTIVO' && a.disponibleParaCompra !== false);
  });

  readonly totalAtracciones = computed(() => this.atraccionesReales().length);

  // Cálculos de Aforo en Vivo
  readonly cuposTotalesLibres = computed(() => {
    const list = this.atraccionesReales();
    if (!list.length) return 40;
    return list.reduce((acc, a) => acc + (a.cuposLibres ?? a.capacidadMaxima ?? 10), 0);
  });

  readonly capacidadTotalParque = computed(() => {
    const list = this.atraccionesReales();
    if (!list.length) return 50;
    return list.reduce((acc, a) => acc + (a.capacidadMaxima ?? 10), 0);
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

  // Cálculo del precio unitario, subtotal, IVA y total para el pase express del Hero / Split Card
  readonly precioUnitarioHero = computed(() => {
    const tarifa = this.tarifaHeroSeleccionada();
    if (tarifa) return tarifa.precio;
    const atr = this.atraccionHeroSeleccionada() || this.atraccionesReales()[0];
    return this.calcularPrecioDesde(atr);
  });

  readonly subtotalHeroCalculado = computed(() => {
    return this.precioUnitarioHero() * this.cantidadHero();
  });

  readonly ivaHeroCalculado = computed(() => {
    return Math.round(this.subtotalHeroCalculado() * (this.tiendaService.porcentajeImpuesto() / 100));
  });

  readonly totalHeroCalculado = computed(() => {
    return this.subtotalHeroCalculado() + this.ivaHeroCalculado();
  });

  ngOnInit(): void {
    this.recargarCatalogo();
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

  seleccionarFechaHoy(): void {
    this.fechaVisita.set(getLocalDateIso());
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

  seleccionarAtraccionPorNombre(termino: string): void {
    const match = this.atraccionesReales().find((a) => a.nombre.toLowerCase().includes(termino.toLowerCase()));
    if (match) {
      this.seleccionarAtraccionHero(match);
      const el = document.getElementById('boletos');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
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
    const subtotal = this.subtotalHeroCalculado();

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
      edadMenor: atr.edadMinima || 4,
      horaIngresoEstimada: atr.horaProximoIngreso ?? null,
      ingresoTexto: atr.ingresoTexto || null
    };

    this.tiendaService.agregarAlCarrito(item);
    this.tiendaService.abrirCarrito();
  }

  // --- MÉTODOS DE SELECCIÓN EN TARJETAS DE LA VITRINA ---
  seleccionarTarifaEnTarjeta(atraccionId: number, tarifa: TarifaTiempoItem | TarifaEventoItem): void {
    this.tarifasSeleccionadasPorAtraccion.update((map) => ({
      ...map,
      [atraccionId]: tarifa
    }));
  }

  obtenerTarifaSeleccionada(atr: CatalogoAtraccionOnline): TarifaTiempoItem | TarifaEventoItem | null {
    const seleccion = this.tarifasSeleccionadasPorAtraccion()[atr.id];
    if (seleccion) return seleccion;

    if (this.isPorTiempo(atr) && atr.tarifasTiempo?.length) {
      return atr.tarifasTiempo[0];
    } else if (!this.isPorTiempo(atr) && atr.tarifasEvento?.length) {
      return atr.tarifasEvento[0];
    }
    return null;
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
      edadMenor: atr.edadMinima || 4,
      horaIngresoEstimada: atr.horaProximoIngreso ?? null,
      ingresoTexto: atr.ingresoTexto || null
    };

    this.tiendaService.agregarAlCarrito(item);
    this.tiendaService.abrirCarrito();
  }

  cardColorClass(idx: number): string {
    const colors = [
      'bg-[#ff6b47] text-white',      // Coral 01
      'bg-[#28b5a5] text-white',      // Teal / Menta 02
      'bg-[#f5c94f] text-slate-950',  // Amarillo dorado 03
      'bg-[#5266c6] text-white',      // Índigo 04
      'bg-[#e05638] text-white'       // Coral oscuro 05
    ];
    return colors[idx % colors.length];
  }

  isPorTiempo(atr: CatalogoAtraccionOnline | null | undefined): boolean {
    if (!atr) return true;
    const tipo = atr.tipoAtraccion || atr.tipo;
    return tipo === 'TEMPORIZADA' || (atr.tarifasTiempo?.length > 0 && (!atr.tarifasEvento || atr.tarifasEvento.length === 0));
  }

  isPorCaidas(atr: CatalogoAtraccionOnline | null | undefined): boolean {
    if (!atr) return false;
    const tipo = atr.tipoAtraccion || atr.tipo;
    return tipo === 'EVENTOS_CAIDAS' || (atr.tarifasEvento?.length > 0 && (!atr.tarifasTiempo || atr.tarifasTiempo.length === 0));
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
    if (!atr) return 15000;
    if (this.isPorTiempo(atr)) {
      if (atr.tarifasTiempo?.length) {
        return Math.min(...atr.tarifasTiempo.map((t) => t.precio));
      }
      return (atr.tarifaMinuto || 1000) * (atr.duracionRecomendadaMinutos || 15);
    } else {
      if (atr.tarifasEvento?.length) {
        return Math.min(...atr.tarifasEvento.map((t) => t.precio));
      }
      return 5000;
    }
  }
}
