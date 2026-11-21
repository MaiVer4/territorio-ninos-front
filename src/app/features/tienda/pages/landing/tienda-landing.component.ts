import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TiendaService } from '../../../../core/services/tienda.service';
import {
  CatalogoAtraccionOnline,
  ItemCarritoOnline,
  TarifaEventoItem,
  TarifaTiempoItem
} from '../../../../core/models/tienda.model';
import { ModalidadModalComponent } from '../../components/modalidad-modal/modalidad-modal.component';
import { NormasModalComponent } from '../../components/normas-modal/normas-modal.component';
import { CarritoDrawerComponent } from '../../components/carrito-drawer/carrito-drawer.component';

type FiltroCategoria = 'TODAS' | 'PEQUENOS' | 'GRANDES' | 'TIEMPO' | 'CAIDAS';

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
    ModalidadModalComponent,
    NormasModalComponent,
    CarritoDrawerComponent
  ],
  template: `
    <div class="min-h-screen bg-[#F8FAFC] text-slate-800 font-sans flex flex-col selection:bg-emerald-500 selection:text-white scroll-smooth relative overflow-x-hidden">

      <!-- 1. Top Announcement Bar (Ticker Oficial de Parque) -->
      <aside aria-label="Aviso comercial" class="bg-gradient-to-r from-emerald-700 via-teal-700 to-emerald-800 text-white text-[11px] font-black py-2.5 px-4 shadow-sm relative z-50">
        <div class="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <div class="flex items-center gap-2">
            <span class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/20 text-white text-[10px] uppercase font-black tracking-wider">
              <span class="w-2 h-2 rounded-full bg-emerald-300 motion-safe:animate-pulse"></span>
              En Vivo
            </span>
            <span class="tracking-wide">🟢 PARQUE ABIERTO HOY • 1:00 PM – 8:00 PM</span>
          </div>
          <div class="flex items-center gap-4 text-emerald-100 font-extrabold text-[11px]">
            <span class="hidden md:inline">⚡ Compra tus boletas en línea y entra directo con tu código QR</span>
            <a href="#atracciones" class="text-white underline decoration-emerald-400 hover:text-emerald-200 transition-colors">
              Comprar Boletas ↓
            </a>
          </div>
        </div>
      </aside>

      <!-- 2. Navbar Comercial Flotante (Pill Design Estilo E-Commerce de Parques) -->
      <header class="sticky top-4 z-40 max-w-7xl w-[94%] mx-auto my-2">
        <div class="rounded-full bg-white/90 backdrop-blur-md border border-slate-200/80 shadow-[0_8px_30px_rgb(0,0,0,0.06)] px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          
          <!-- Logo de Marca -->
          <a routerLink="/tienda" class="flex items-center gap-2.5 group">
            <div class="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-600 via-teal-500 to-amber-400 flex items-center justify-center text-white text-xl shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform duration-150">
              🎪
            </div>
            <div class="flex flex-col">
              <span class="font-display font-black text-slate-950 text-base sm:text-lg tracking-tight leading-none">
                Territorio de Niños
              </span>
              <span class="text-[10px] text-emerald-600 font-extrabold uppercase tracking-widest mt-0.5">
                Tickets & Aventuras
              </span>
            </div>
          </a>

          <!-- Navegación de Contenido -->
          <nav class="hidden md:flex items-center gap-1 text-xs font-black text-slate-600 uppercase tracking-wider">
            <a href="#atracciones" class="px-4 py-2 rounded-full hover:bg-slate-100/80 hover:text-emerald-700 transition-[background-color,color] duration-150">
              Boletas
            </a>
            <a href="#como-funciona" class="px-4 py-2 rounded-full hover:bg-slate-100/80 hover:text-emerald-700 transition-[background-color,color] duration-150">
              Cómo Funciona
            </a>
            <a href="#cumpleanos" class="px-4 py-2 rounded-full hover:bg-slate-100/80 hover:text-emerald-700 transition-[background-color,color] duration-150">
              Cumpleaños
            </a>
            <a href="#ubicacion" class="px-4 py-2 rounded-full hover:bg-slate-100/80 hover:text-emerald-700 transition-[background-color,color] duration-150">
              Ubicación
            </a>
          </nav>

          <!-- Acciones Comerciales -->
          <div class="flex items-center gap-2.5">
            <!-- Botón Mis Boletos -->
            <a
              routerLink="/tienda/mis-boletos"
              class="px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-full border border-slate-200/90 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-extrabold text-xs transition-[transform,background-color,border-color] duration-150 enabled:active:scale-[0.96] flex items-center gap-1.5 shadow-2xs"
              title="Consultar mis boletas compradas">
              <svg class="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
              </svg>
              <span class="hidden sm:inline">Mis Boletos</span>
            </a>

            <!-- Acceso a Colaboradores -->
            <a
              routerLink="/login"
              class="p-2 sm:px-3 sm:py-2 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-[background-color,color] duration-150 text-xs font-bold"
              title="Acceso funcionarios y taquilla">
              <span class="hidden sm:inline">Taquilla</span>
              <span class="sm:hidden">🔑</span>
            </a>

            <!-- Cesta de Compras -->
            <button
              type="button"
              (click)="tiendaService.abrirCarrito()"
              class="relative px-4 py-2.5 rounded-full bg-slate-900 hover:bg-slate-800 text-white font-black text-xs shadow-md shadow-slate-900/20 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96] flex items-center gap-2"
              aria-label="Abrir carrito de compras">
              <svg class="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              <span class="hidden sm:inline">Bolsa</span>
              @if (tiendaService.totalItems() > 0) {
                <span class="w-5 h-5 rounded-full bg-emerald-500 text-slate-950 font-black text-[11px] flex items-center justify-center motion-safe:animate-bounce">
                  {{ tiendaService.totalItems() }}
                </span>
              }
            </button>
          </div>

        </div>
      </header>

      <!-- 3. Hero Section Interactivo: "Tickets para Parque de Aventuras" -->
      <section class="relative pt-10 pb-16 sm:pt-16 sm:pb-24 overflow-hidden">
        
        <!-- Auras de Color y Resplandor Ambiental -->
        <div class="absolute -top-32 -left-32 w-[520px] h-[520px] bg-emerald-300/30 rounded-full blur-[110px] pointer-events-none"></div>
        <div class="absolute top-1/4 -right-32 w-[540px] h-[540px] bg-amber-200/30 rounded-full blur-[120px] pointer-events-none"></div>
        <div class="absolute bottom-0 left-1/3 w-[450px] h-[450px] bg-teal-200/20 rounded-full blur-[100px] pointer-events-none"></div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 relative z-10">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            
            <!-- Columna Izquierda: Copy Persuasivo y Llamado a la Acción -->
            <div class="lg:col-span-6 space-y-6 text-center lg:text-left">

              <!-- Badge Temático Oficial -->
              <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200/80 text-emerald-800 text-xs font-black uppercase tracking-wider">
                <span>🎟️</span>
                <span>Boletería Digital Oficial • Parque de Aventuras</span>
              </div>

              <!-- Titular Principal con Font Display -->
              <h1 class="font-display text-4xl sm:text-6xl lg:text-[64px] font-black text-slate-950 tracking-tight leading-[1.06]">
                Donde la diversión <br class="hidden sm:inline" />
                <span class="bg-gradient-to-r from-emerald-600 via-teal-500 to-amber-500 bg-clip-text text-transparent">
                  no hace filas
                </span>
              </h1>

              <!-- Subtítulo Comercial -->
              <p class="text-base sm:text-lg text-slate-600 font-medium leading-relaxed max-w-xl mx-auto lg:mx-0">
                Elige tu atracción favorita, selecciona los minutos de juego y recibe tus boletos con código QR en tu celular al instante. ¡Tus pequeños entran directo sin filas en taquilla!
              </p>

              <!-- Botones de Acción (Pill Design) -->
              <div class="pt-2 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
                <a
                  href="#atracciones"
                  class="w-full sm:w-auto px-8 py-4 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-sm shadow-xl shadow-emerald-500/30 hover:shadow-emerald-500/40 enabled:active:scale-[0.96] transition-[transform,background-color,box-shadow] duration-150 flex items-center justify-center gap-2.5 group">
                  <svg class="w-5 h-5 group-hover:scale-110 transition-transform duration-150" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
                  </svg>
                  <span>Ver Boletas y Atracciones</span>
                  <span class="group-hover:translate-x-1 transition-transform duration-150">↓</span>
                </a>

                <a
                  href="#cumpleanos"
                  class="w-full sm:w-auto px-7 py-4 rounded-full bg-white hover:bg-slate-50 text-slate-800 font-extrabold text-sm border border-slate-200 shadow-xs enabled:active:scale-[0.96] transition-[transform,background-color] duration-150 flex items-center justify-center gap-2">
                  <span>🎂 Fiestas y Cumpleaños</span>
                </a>
              </div>

              <!-- Sellos de Confianza Social Proof -->
              <div class="pt-6 border-t border-slate-200/70 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-extrabold text-slate-700">
                <div class="flex items-center justify-center lg:justify-start gap-1.5">
                  <span class="text-amber-500 text-sm">★★★★★</span>
                  <span>4.9 (+2.4k familias)</span>
                </div>
                <div class="flex items-center justify-center lg:justify-start gap-1.5">
                  <span>🛡️</span>
                  <span>Operarios Calificados</span>
                </div>
                <div class="flex items-center justify-center lg:justify-start gap-1.5">
                  <span>🧼</span>
                  <span>Higiene Continua</span>
                </div>
                <div class="flex items-center justify-center lg:justify-start gap-1.5">
                  <span>☕</span>
                  <span>Padres Gratis + WiFi</span>
                </div>
              </div>

            </div>

            <!-- Columna Derecha: Configurador Interactivo de Pases de Aventura (Inspirado en Mockup Figma Make) -->
            <div class="lg:col-span-6 flex justify-center">
              <div class="relative w-full max-w-md">
                
                <!-- Resplandor Detrás del Boletero -->
                <div class="absolute -inset-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-amber-400 rounded-[38px] opacity-35 blur-xl"></div>
                
                <!-- Tarjeta Principal de Boleto Interactivo (Adventure Pass Builder) -->
                <div class="relative rounded-[32px] bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950 p-6 sm:p-7 text-white shadow-2xl border border-white/10 overflow-hidden">
                  
                  <!-- Muescas de Perforación Lateral Troqueladas -->
                  <div class="absolute top-[68%] -left-3.5 w-7 h-7 rounded-full bg-[#F8FAFC] border-r border-slate-200/90 shadow-inner z-20"></div>
                  <div class="absolute top-[68%] -right-3.5 w-7 h-7 rounded-full bg-[#F8FAFC] border-l border-slate-200/90 shadow-inner z-20"></div>

                  <!-- Header del Boleto -->
                  <div class="flex items-center justify-between pb-4 border-b border-white/10">
                    <div class="flex items-center gap-2">
                      <span class="text-2xl">🎫</span>
                      <div>
                        <span class="font-display font-black text-sm uppercase tracking-wide block leading-none text-white">
                          Configura tu Pase Digital
                        </span>
                        <span class="text-[10px] text-emerald-400 font-extrabold uppercase tracking-widest">
                          Boletería Express en Vivo
                        </span>
                      </div>
                    </div>
                    <span class="px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black border border-emerald-500/30">
                      VÁLIDO HOY
                    </span>
                  </div>

                  <!-- Paso 1: Selecciona la Atracción Real -->
                  <div class="py-4 space-y-3">
                    <label class="block text-[11px] font-black uppercase tracking-wider text-slate-300">
                      1. Selecciona la Atracción
                    </label>

                    <div class="grid grid-cols-3 gap-2">
                      @for (atr of atraccionesReales(); track atr.id) {
                        <button
                          type="button"
                          (click)="seleccionarAtraccionHero(atr)"
                          [class]="atraccionHeroSeleccionada()?.id === atr.id
                            ? 'bg-emerald-500 text-slate-950 font-black shadow-lg shadow-emerald-500/30 border-emerald-400'
                            : 'bg-white/10 text-white hover:bg-white/15 border-white/10'"
                          class="p-2.5 rounded-2xl border text-center transition-[transform,background-color,border-color] duration-150 enabled:active:scale-[0.96] flex flex-col items-center justify-center gap-1">
                          <span class="text-lg">
                            {{ atr.nombre.toLowerCase().includes('castillo') ? '🏰' : atr.nombre.toLowerCase().includes('arena') ? '🏖️' : '🏐' }}
                          </span>
                          <span class="text-[10px] font-extrabold leading-tight line-clamp-1">
                            {{ atr.nombre }}
                          </span>
                        </button>
                      }
                    </div>
                  </div>

                  <!-- Paso 2: Selecciona la Duración / Tarifa -->
                  @if (atraccionHeroSeleccionada(); as atrActual) {
                    <div class="py-2 space-y-2.5">
                      <div class="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-300">
                        <span>2. Duración / Modalidad</span>
                        <span class="text-emerald-400 font-bold">
                          {{ isPorTiempo(atrActual) ? '⏱️ Por Tiempo' : '🎯 Por Caídas' }}
                        </span>
                      </div>

                      <div class="grid grid-cols-2 gap-2">
                        @if (isPorTiempo(atrActual) && atrActual.tarifasTiempo.length > 0) {
                          @for (t of atrActual.tarifasTiempo; track t.id) {
                            <button
                              type="button"
                              (click)="seleccionarTarifaHero(t)"
                              [class]="tarifaHeroSeleccionada()?.id === t.id
                                ? 'bg-white text-slate-950 font-black shadow-md border-white'
                                : 'bg-white/10 text-slate-200 hover:bg-white/15 border-white/10 font-bold'"
                              class="p-2.5 rounded-2xl border text-left transition-[transform,background-color,border-color] duration-150 enabled:active:scale-[0.96] flex items-center justify-between">
                              <span class="text-xs">⏱️ {{ t.duracionMinutos }} min</span>
                              <span class="font-mono text-xs font-black text-emerald-400">
                                \${{ t.precio | number }}
                              </span>
                            </button>
                          }
                        } @else if (!isPorTiempo(atrActual) && atrActual.tarifasEvento.length > 0) {
                          @for (t of atrActual.tarifasEvento; track t.id) {
                            <button
                              type="button"
                              (click)="seleccionarTarifaHero(t)"
                              [class]="tarifaHeroSeleccionada()?.id === t.id
                                ? 'bg-white text-slate-950 font-black shadow-md border-white'
                                : 'bg-white/10 text-slate-200 hover:bg-white/15 border-white/10 font-bold'"
                              class="p-2.5 rounded-2xl border text-left transition-[transform,background-color,border-color] duration-150 enabled:active:scale-[0.96] flex items-center justify-between">
                              <span class="text-xs">🎯 {{ t.intentos }} caídas</span>
                              <span class="font-mono text-xs font-black text-emerald-400">
                                \${{ t.precio | number }}
                              </span>
                            </button>
                          }
                        } @else {
                          <div class="col-span-2 p-2.5 rounded-2xl bg-white/10 text-xs font-extrabold text-slate-200 flex items-center justify-between">
                            <span>Tarifa estándar recomendada</span>
                            <span class="font-mono text-emerald-400 font-black">
                              \${{ calcularPrecioDesde(atrActual) | number }} COP
                            </span>
                          </div>
                        }
                      </div>
                    </div>
                  }

                  <!-- Paso 3: Selector de Cantidad de Boletas -->
                  <div class="pt-3 pb-4 flex items-center justify-between">
                    <span class="text-xs font-black uppercase tracking-wider text-slate-300">
                      3. Cantidad de Niños
                    </span>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        (click)="disminuirCantidadHero()"
                        [disabled]="cantidadHero() <= 1"
                        class="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white font-black text-sm flex items-center justify-center transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                        -
                      </button>
                      <span class="w-7 text-center font-mono font-black text-white text-base">
                        {{ cantidadHero() }}
                      </span>
                      <button
                        type="button"
                        (click)="aumentarCantidadHero()"
                        [disabled]="cantidadHero() >= 5"
                        class="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 disabled:opacity-40 text-white font-black text-sm flex items-center justify-center transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                        +
                      </button>
                    </div>
                  </div>

                  <!-- Línea Punteada de Perforación de Boleto -->
                  <div class="border-b-2 border-dashed border-white/20 my-2 -mx-7 relative z-10"></div>

                  <!-- Resumen en Vivo del Pase y Botón de Compra Directa -->
                  <div class="pt-3 space-y-3.5">
                    <div class="flex items-center justify-between">
                      <div>
                        <span class="text-[10px] uppercase font-bold text-slate-400 block">Total a Pagar</span>
                        <span class="text-2xl font-black font-mono text-white tracking-tight">
                          \${{ totalHeroCalculado() | number }} <span class="text-xs font-sans text-emerald-400">COP</span>
                        </span>
                      </div>
                      <div class="text-right text-[11px] text-slate-300 font-extrabold">
                        <span>Acompañante adulto:</span>
                        <strong class="text-emerald-400 block font-black">¡GRATIS!</strong>
                      </div>
                    </div>

                    <div class="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        (click)="agregarDesdeHero()"
                        class="col-span-2 py-3.5 px-6 rounded-2xl bg-gradient-to-r from-emerald-500 via-teal-400 to-emerald-500 hover:from-emerald-400 hover:to-teal-500 text-slate-950 font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-500/25 transition-[transform,background-color,box-shadow] duration-150 enabled:active:scale-[0.96] flex items-center justify-center gap-2">
                        <svg class="w-4 h-4 text-slate-950" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
                        </svg>
                        <span>Agregar Boleta a la Bolsa</span>
                      </button>
                    </div>
                  </div>

                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- 4. Vitrina E-Commerce de Boletos Troquelados (Atracciones Reales) -->
      <section id="atracciones" class="max-w-7xl w-full mx-auto px-4 sm:px-6 py-14 sm:py-20 relative">
        
        <!-- Encabezado de Sección y Píldoras de Filtro -->
        <div class="space-y-6 mb-10">
          <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <span class="text-xs font-black uppercase tracking-widest text-emerald-700 block mb-1">
                Catálogo Oficial en Tiempo Real
              </span>
              <h2 class="font-display text-3xl sm:text-5xl font-black text-slate-950 tracking-tight">
                Elige tus Boletas de Aventura
              </h2>
              <p class="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                Pases oficiales troquelados para cada atracción. Selecciona la duración, ajusta la cantidad y agrégalas a tu bolsa con un clic.
              </p>
            </div>

            <!-- Botón de Actualizar Aforo -->
            <button
              type="button"
              (click)="recargarCatalogo()"
              class="self-start sm:self-auto px-4 py-2 rounded-full border border-slate-200/90 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-2 shadow-2xs transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]"
              title="Consultar cupos en tiempo real">
              <svg class="w-3.5 h-3.5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              <span>Actualizar Aforo</span>
            </button>
          </div>

          <!-- Píldoras de Filtro Horizontal (Mobile Touch-Friendly) -->
          <div class="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            <button
              type="button"
              (click)="filtroActivo.set('TODAS')"
              [class]="filtroActivo() === 'TODAS'
                ? 'bg-slate-900 text-white shadow-md shadow-slate-900/20'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80'"
              class="px-5 py-2.5 rounded-full text-xs font-black shrink-0 transition-[transform,background-color,color] duration-150 enabled:active:scale-[0.96] flex items-center gap-1.5">
              <span>🎟️ Todas las Boletas</span>
              <span class="text-[10px] px-2 py-0.5 rounded-full bg-slate-700 text-white font-mono">
                {{ totalAtracciones() }}
              </span>
            </button>

            <button
              type="button"
              (click)="filtroActivo.set('TIEMPO')"
              [class]="filtroActivo() === 'TIEMPO'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80'"
              class="px-4 py-2.5 rounded-full text-xs font-black shrink-0 transition-[transform,background-color,color] duration-150 enabled:active:scale-[0.96] flex items-center gap-1.5">
              <span>⏱️ Por Tiempo</span>
            </button>

            <button
              type="button"
              (click)="filtroActivo.set('CAIDAS')"
              [class]="filtroActivo() === 'CAIDAS'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80'"
              class="px-4 py-2.5 rounded-full text-xs font-black shrink-0 transition-[transform,background-color,color] duration-150 enabled:active:scale-[0.96] flex items-center gap-1.5">
              <span>🎯 Por Caídas</span>
            </button>

            <button
              type="button"
              (click)="filtroActivo.set('PEQUENOS')"
              [class]="filtroActivo() === 'PEQUENOS'
                ? 'bg-teal-600 text-white shadow-md shadow-teal-600/20'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80'"
              class="px-4 py-2.5 rounded-full text-xs font-black shrink-0 transition-[transform,background-color,color] duration-150 enabled:active:scale-[0.96] flex items-center gap-1.5">
              <span>🧸 Primera Infancia (0-3 años)</span>
            </button>

            <button
              type="button"
              (click)="filtroActivo.set('GRANDES')"
              [class]="filtroActivo() === 'GRANDES'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/80'"
              class="px-4 py-2.5 rounded-full text-xs font-black shrink-0 transition-[transform,background-color,color] duration-150 enabled:active:scale-[0.96] flex items-center gap-1.5">
              <span>🚀 Exploradores (4+ años)</span>
            </button>
          </div>
        </div>

        <!-- Estado de Carga -->
        @if (tiendaService.cargandoCatalogo()) {
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            @for (item of [1, 2, 3]; track item) {
              <div class="h-96 rounded-[32px] bg-slate-200/70 motion-safe:animate-pulse"></div>
            }
          </div>
        } @else if (atraccionesFiltradas().length === 0) {
          <!-- Estado Vacío -->
          <div class="p-12 text-center rounded-[32px] bg-white border border-slate-200/80 space-y-3">
            <span class="text-4xl">🎪</span>
            <h3 class="font-display font-black text-lg text-slate-900">No encontramos atracciones con este filtro</h3>
            <p class="text-xs text-slate-500 max-w-sm mx-auto">
              Prueba seleccionando la categoría "Todas las Boletas" para ver todas las atracciones del parque.
            </p>
            <button
              type="button"
              (click)="filtroActivo.set('TODAS')"
              class="px-5 py-2.5 rounded-full bg-emerald-600 text-white font-black text-xs hover:bg-emerald-700 transition-colors">
              Mostrar Todas las Boletas
            </button>
          </div>
        } @else {
          <!-- Grilla de Tarjetas de Boleto Troquelado (Voucher Ticket Style) -->
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            @for (atr of atraccionesFiltradas(); track atr.id) {
              <div
                class="group relative rounded-[32px] bg-white border border-slate-200/90 shadow-[0_8px_30px_rgb(0,0,0,0.06)] hover:shadow-[0_20px_45px_-10px_rgba(0,0,0,0.12)] transition-[transform,box-shadow] duration-200 flex flex-col justify-between overflow-hidden">

                <!-- Muescas de Perforación Lateral Troqueladas -->
                <div class="absolute top-[48%] -left-3.5 w-7 h-7 rounded-full bg-[#F8FAFC] border-r border-slate-200/90 shadow-inner z-20"></div>
                <div class="absolute top-[48%] -right-3.5 w-7 h-7 rounded-full bg-[#F8FAFC] border-l border-slate-200/90 shadow-inner z-20"></div>

                <div>
                  <!-- Banner Visual Temático con Zoom y Badges Flotantes -->
                  <div class="relative h-48 bg-slate-950 overflow-hidden">
                    <img
                      [src]="obtenerImagenAtraccion(atr)"
                      [alt]="atr.nombre"
                      (error)="onImageError($event, atr)"
                      class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out opacity-90" />

                    <!-- Gradiente de Contraste para Badges -->
                    <div class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent"></div>

                    <!-- Badges Flotantes Superiores en Cristal (Glassmorphism) -->
                    <div class="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 pointer-events-none">
                      <!-- Badge Categoría Correcta (Por Tiempo vs Por Caídas) -->
                      <span
                        [class]="isPorTiempo(atr)
                          ? 'bg-emerald-600/95 text-white'
                          : 'bg-indigo-600/95 text-white'"
                        class="px-3.5 py-1.5 rounded-full text-[11px] font-black uppercase tracking-wider backdrop-blur-md shadow-md">
                        {{ isPorTiempo(atr) ? '⏱️ Por Tiempo' : '🎯 Por Caídas' }}
                      </span>

                      <!-- Badge Aforo en Vivo -->
                      @if (atr.cuposLibres > 0) {
                        <span class="px-3 py-1.5 rounded-full text-[11px] font-black bg-emerald-500/90 text-white backdrop-blur-md shadow-md flex items-center gap-1.5">
                          <span class="w-2 h-2 rounded-full bg-white motion-safe:animate-pulse"></span>
                          <span>{{ atr.cuposLibres }} cupos</span>
                        </span>
                      } @else {
                        <span class="px-3 py-1.5 rounded-full text-[11px] font-black bg-amber-500/95 text-slate-950 backdrop-blur-md shadow-md">
                          Lleno · {{ textoIngresoCatalogo(atr) }}
                        </span>
                      }
                    </div>

                    <!-- Badges Flotantes Inferiores sobre Imagen -->
                    <div class="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 pointer-events-none">
                      <!-- Nombre de la Atracción Real -->
                      <div class="max-w-[70%]">
                        <span class="text-[9px] uppercase font-black tracking-widest text-emerald-300 block mb-0.5">
                          Pase de Aventura
                        </span>
                        <h3 class="font-display text-xl font-black text-white leading-tight drop-shadow-md">
                          {{ atr.nombre }}
                        </h3>
                      </div>

                      <!-- Chip de Precio Base Flotante en Cristal -->
                      <div class="px-3 py-1.5 rounded-full bg-white/95 backdrop-blur-md text-slate-950 font-black shadow-lg text-right flex items-baseline gap-1">
                        <span class="text-[9px] uppercase font-extrabold text-slate-500">Desde</span>
                        <span class="text-sm font-black font-mono text-emerald-700">
                          \${{ calcularPrecioDesde(atr) | number }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- Línea Punteada Troquelada de Separación de Pase -->
                  <div class="border-b-2 border-dashed border-slate-200/90 my-0 relative z-10"></div>

                  <!-- Cuerpo del Boleto: Selector de Duración, Tiempos y Precios -->
                  <div class="p-6 space-y-4">
                    
                    <!-- Chips de Especificaciones (Edad, Aforo y Categoría) -->
                    <div class="flex flex-wrap items-center gap-2 text-xs font-extrabold text-slate-600">
                      <span class="inline-flex items-center gap-1.5 bg-slate-100 px-3 py-1 rounded-full">
                        <span>👶</span>
                        <span>{{ atr.edadMinima }} a {{ atr.edadMaxima }} años</span>
                      </span>

                      <span class="inline-flex items-center gap-1 bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full">
                        <span>👥</span>
                        <span>Máx. {{ atr.capacidadMaxima }} niños</span>
                      </span>
                    </div>

                    <!-- Selector Interactivo de Duración / Tarifa en la Tarjeta -->
                    <div class="space-y-2">
                      <span class="text-[10px] font-black uppercase tracking-wider text-slate-400 block">
                        {{ isPorTiempo(atr) ? 'Selecciona la duración de juego:' : 'Selecciona el paquete de caídas:' }}
                      </span>

                      <div class="grid grid-cols-2 gap-2">
                        @if (isPorTiempo(atr)) {
                          @if (atr.tarifasTiempo.length > 0) {
                            @for (tarifa of atr.tarifasTiempo; track tarifa.id) {
                              <button
                                type="button"
                                (click)="seleccionarTarifaEnTarjeta(atr.id, tarifa)"
                                [class]="obtenerTarifaSeleccionada(atr)?.id === tarifa.id
                                  ? 'border-emerald-600 bg-emerald-50/90 text-emerald-950 ring-2 ring-emerald-500/20 font-black'
                                  : 'border-slate-200/80 hover:border-slate-300 bg-slate-50/60 text-slate-700 font-bold'"
                                class="p-2.5 rounded-2xl border text-left transition-[transform,background-color,border-color] duration-150 enabled:active:scale-[0.96] flex items-center justify-between">
                                <span class="text-xs">⏱️ {{ tarifa.duracionMinutos }}m</span>
                                <span class="font-mono text-xs font-black text-emerald-700">
                                  \${{ tarifa.precio | number }}
                                </span>
                              </button>
                            }
                          } @else {
                            <div class="col-span-2 p-2.5 rounded-2xl bg-emerald-50 text-emerald-900 border border-emerald-200 flex items-center justify-between text-xs font-black">
                              <span>⏱️ {{ atr.duracionRecomendadaMinutos || 15 }} minutos</span>
                              <span class="font-mono">\${{ calcularPrecioDesde(atr) | number }} COP</span>
                            </div>
                          }
                        } @else {
                          @if (atr.tarifasEvento.length > 0) {
                            @for (tarifa of atr.tarifasEvento; track tarifa.id) {
                              <button
                                type="button"
                                (click)="seleccionarTarifaEnTarjeta(atr.id, tarifa)"
                                [class]="obtenerTarifaSeleccionada(atr)?.id === tarifa.id
                                  ? 'border-indigo-600 bg-indigo-50/90 text-indigo-950 ring-2 ring-indigo-500/20 font-black'
                                  : 'border-slate-200/80 hover:border-slate-300 bg-slate-50/60 text-slate-700 font-bold'"
                                class="p-2.5 rounded-2xl border text-left transition-[transform,background-color,border-color] duration-150 enabled:active:scale-[0.96] flex items-center justify-between">
                                <span class="text-xs">🎯 {{ tarifa.intentos }} caídas</span>
                                <span class="font-mono text-xs font-black text-indigo-700">
                                  \${{ tarifa.precio | number }}
                                </span>
                              </button>
                            }
                          } @else {
                            <div class="col-span-2 p-2.5 rounded-2xl bg-indigo-50 text-indigo-900 border border-indigo-200 flex items-center justify-between text-xs font-black">
                              <span>🎯 1 caída / intento</span>
                              <span class="font-mono">\${{ calcularPrecioDesde(atr) | number }} COP</span>
                            </div>
                          }
                        }
                      </div>
                    </div>

                    <!-- Control de Cantidad y Subtotal de la Tarjeta -->
                    <div class="pt-2 flex items-center justify-between border-t border-slate-100">
                      <div>
                        <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">Subtotal</span>
                        <span class="font-display font-black text-xl text-slate-900 font-mono">
                          \${{ obtenerSubtotalTarjeta(atr) | number }} <span class="text-[10px] text-slate-400 font-sans">COP</span>
                        </span>
                      </div>

                      <div class="flex items-center gap-2">
                        <button
                          type="button"
                          (click)="cambiarCantidadTarjeta(atr.id, -1)"
                          [disabled]="obtenerCantidadTarjeta(atr.id) <= 1"
                          class="w-8 h-8 rounded-xl border border-slate-200 bg-white text-slate-700 font-black text-sm flex items-center justify-center disabled:opacity-40 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                          -
                        </button>
                        <span class="w-6 text-center font-mono font-black text-slate-900 text-sm">
                          {{ obtenerCantidadTarjeta(atr.id) }}
                        </span>
                        <button
                          type="button"
                          (click)="cambiarCantidadTarjeta(atr.id, 1)"
                          [disabled]="obtenerCantidadTarjeta(atr.id) >= 5"
                          class="w-8 h-8 rounded-xl border border-slate-200 bg-white text-slate-700 font-black text-sm flex items-center justify-center disabled:opacity-40 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                          +
                        </button>
                      </div>
                    </div>

                  </div>
                </div>

                <!-- Botones de Acción (Pill Design) -->
                <div class="p-6 pt-0 space-y-2">
                  <div class="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      (click)="abrirModalNormas(atr)"
                      class="py-3 px-2 rounded-full border border-slate-200/90 hover:border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-extrabold text-xs transition-[transform,background-color] duration-150 enabled:active:scale-[0.96] flex items-center justify-center gap-1 shadow-2xs"
                      title="Ver normas y reglas de seguridad">
                      <span>Normas</span>
                    </button>

                    <button
                      type="button"
                      (click)="agregarDirectoDesdeTarjeta(atr)"
                      class="col-span-2 py-3 px-4 rounded-full bg-gradient-to-r from-emerald-500 via-teal-500 to-emerald-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs shadow-md shadow-emerald-500/25 transition-[transform,background-color,box-shadow] duration-150 enabled:active:scale-[0.96] flex items-center justify-center gap-1.5">
                      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4" />
                      </svg>
                      <span>Agregar a la Bolsa</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    (click)="abrirModalAtraccion(atr)"
                    class="w-full py-2 text-[11px] font-bold text-slate-500 hover:text-emerald-700 transition-colors text-center block">
                    ⚙️ Personalizar nombre del menor antes de agregar
                  </button>
                </div>

              </div>
            }
          </div>
        }

      </section>

      <!-- 5. Paso a Paso: Cómo Funciona en 3 Pasos (Proceso E-Commerce Lúdico) -->
      <section id="como-funciona" class="bg-white py-16 sm:py-24 border-y border-slate-200/80 relative">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          
          <div class="text-center max-w-2xl mx-auto space-y-2">
            <span class="text-xs font-black uppercase tracking-widest text-emerald-700">Simple, Rápido y Seguro</span>
            <h2 class="font-display text-3xl sm:text-5xl font-black text-slate-950 tracking-tight">
              ¿Cómo Comprar y Entrar en 3 Pasos?
            </h2>
            <p class="text-xs sm:text-sm text-slate-500 font-medium">
              Diseñado para que los padres compren en minutos desde el carro o el transporte antes de llegar.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            <!-- Paso 1 -->
            <div class="p-8 rounded-[32px] bg-slate-50 border border-slate-200/60 space-y-4 relative hover:shadow-lg transition-shadow">
              <span class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-white font-black text-lg flex items-center justify-center shadow-md shadow-emerald-500/25">
                01
              </span>
              <h3 class="font-display text-lg font-black text-slate-900">1. Elige la atracción y duración</h3>
              <p class="text-xs text-slate-600 leading-relaxed font-medium">
                Selecciona tus boletas troqueladas con los minutos de juego que prefieras y agrégalas a tu bolsa en un toque.
              </p>
            </div>

            <!-- Paso 2 -->
            <div class="p-8 rounded-[32px] bg-slate-50 border border-slate-200/60 space-y-4 relative hover:shadow-lg transition-shadow">
              <span class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-white font-black text-lg flex items-center justify-center shadow-md shadow-teal-500/25">
                02
              </span>
              <h3 class="font-display text-lg font-black text-slate-900">2. Paga seguro en línea</h3>
              <p class="text-xs text-slate-600 leading-relaxed font-medium">
                Paga en segundos con Nequi, PSE o tarjeta sin crear cuentas pesadas. Recibes tus boletos digitales de inmediato en tu pantalla.
              </p>
            </div>

            <!-- Paso 3 -->
            <div class="p-8 rounded-[32px] bg-slate-50 border border-slate-200/60 space-y-4 relative hover:shadow-lg transition-shadow">
              <span class="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-400 text-slate-950 font-black text-lg flex items-center justify-center shadow-md shadow-amber-400/25">
                03
              </span>
              <h3 class="font-display text-lg font-black text-slate-900">3. Muestra el QR y ¡a jugar!</h3>
              <p class="text-xs text-slate-600 leading-relaxed font-medium">
                Llegas al parque, el operario escanea tu código QR en 2 segundos desde tu celular y tus pequeños ingresan a disfrutar sin filas.
              </p>
            </div>
          </div>
        </div>
      </section>

      <!-- 6. Zona Comercial de Fiestas y Cumpleaños (Paquetes VIP) -->
      <section id="cumpleanos" class="py-16 sm:py-24 bg-gradient-to-b from-purple-950 via-slate-950 to-slate-950 text-white relative overflow-hidden">
        
        <!-- Elementos de luz decorativos -->
        <div class="absolute top-0 right-0 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl pointer-events-none"></div>
        <div class="absolute bottom-0 left-0 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none"></div>

        <div class="max-w-7xl mx-auto px-4 sm:px-6 relative z-10 space-y-12">
          <div class="text-center max-w-2xl mx-auto space-y-3">
            <span class="inline-block px-4 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-black uppercase tracking-widest border border-purple-500/30">
              Celebraciones Mágicas
            </span>
            <h2 class="font-display text-3xl sm:text-5xl font-black tracking-tight text-white">
              ¡Celebra el Mejor Cumpleaños!
            </h2>
            <p class="text-xs sm:text-sm text-purple-200/80 font-medium">
              Paquetes todo incluido con anfitrión exclusivo, dinámicas, torta y atracciones liberadas para que los padres solo se dediquen a disfrutar.
            </p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
            <!-- Plan 1 -->
            <div class="p-8 rounded-[36px] bg-white/5 border border-white/10 space-y-6 flex flex-col justify-between backdrop-blur-md hover:bg-white/10 transition-[background-color] duration-150">
              <div class="space-y-3">
                <span class="text-xs font-black uppercase tracking-wider text-purple-300 block">Plan Aventurero</span>
                <h3 class="font-display text-2xl font-black text-white">Hasta 10 niños</h3>
                <p class="text-xs text-slate-300 font-medium">Ideal para celebraciones íntimas y familiares.</p>
                <ul class="text-xs text-slate-300 space-y-2.5 pt-4 border-t border-white/10 font-medium">
                  <li class="flex items-center gap-2"><span class="text-emerald-400 font-black">✓</span> 2 atracciones incluidas</li>
                  <li class="flex items-center gap-2"><span class="text-emerald-400 font-black">✓</span> Invitaciones digitales personalizadas</li>
                  <li class="flex items-center gap-2"><span class="text-emerald-400 font-black">✓</span> Anfitrión de juegos y dinámicas</li>
                </ul>
              </div>
              <a
                href="#ubicacion"
                class="w-full py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-black text-xs text-center border border-white/20 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                Consultar en Recepción
              </a>
            </div>

            <!-- Plan 2 (Destacado VIP) -->
            <div class="p-8 rounded-[36px] bg-gradient-to-b from-amber-400/10 via-amber-400/5 to-white/5 border-2 border-amber-400 space-y-6 flex flex-col justify-between shadow-2xl relative backdrop-blur-md">
              <span class="absolute -top-3.5 right-8 px-4 py-1 rounded-full bg-amber-400 text-slate-950 text-[10px] font-black uppercase tracking-widest shadow-md">
                ⭐ Más Elegido
              </span>
              <div class="space-y-3">
                <span class="text-xs font-black uppercase tracking-wider text-amber-400 block">Plan Mágico VIP</span>
                <h3 class="font-display text-2xl font-black text-white">Hasta 20 niños</h3>
                <p class="text-xs text-amber-100 font-medium">3 horas completas con todas las atracciones liberadas.</p>
                <ul class="text-xs text-slate-200 space-y-2.5 pt-4 border-t border-amber-400/20 font-medium">
                  <li class="flex items-center gap-2"><span class="text-amber-400 font-black">✓</span> Acceso ilimitado a todas las atracciones</li>
                  <li class="flex items-center gap-2"><span class="text-amber-400 font-black">✓</span> Torta temática y refrigerios premium</li>
                  <li class="flex items-center gap-2"><span class="text-amber-400 font-black">✓</span> Animación profesional y fotografías HD</li>
                  <li class="flex items-center gap-2"><span class="text-amber-400 font-black">✓</span> Salón privado decorado para piñata</li>
                </ul>
              </div>
              <a
                href="#ubicacion"
                class="w-full py-4 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-500 hover:to-orange-500 text-slate-950 font-black text-xs text-center shadow-lg shadow-amber-400/30 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                Consultar Plan VIP
              </a>
            </div>

            <!-- Plan 3 (Escolar) -->
            <div class="p-8 rounded-[36px] bg-white/5 border border-white/10 space-y-6 flex flex-col justify-between backdrop-blur-md hover:bg-white/10 transition-[background-color] duration-150">
              <div class="space-y-3">
                <span class="text-xs font-black uppercase tracking-wider text-blue-300 block">Plan Escolar & Grupos</span>
                <h3 class="font-display text-2xl font-black text-white">+30 niños</h3>
                <p class="text-xs text-slate-300 font-medium">Tarifas especiales para colegios, jardines y empresas.</p>
                <ul class="text-xs text-slate-300 space-y-2.5 pt-4 border-t border-white/10 font-medium">
                  <li class="flex items-center gap-2"><span class="text-blue-400 font-black">✓</span> Descuentos por volumen grupal</li>
                  <li class="flex items-center gap-2"><span class="text-blue-400 font-black">✓</span> Coordinador operativo dedicado</li>
                  <li class="flex items-center gap-2"><span class="text-blue-400 font-black">✓</span> Horarios matutinos exclusivos</li>
                </ul>
              </div>
              <a
                href="#ubicacion"
                class="w-full py-3.5 rounded-full bg-white/10 hover:bg-white/20 text-white font-black text-xs text-center border border-white/20 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                Consultar Grupos
              </a>
            </div>
          </div>
        </div>
      </section>

      <!-- 7. Pilares de Confianza / Por Qué Elegirnos -->
      <section id="beneficios" class="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <div class="text-center max-w-2xl mx-auto space-y-2 mb-14">
          <span class="text-xs font-black uppercase tracking-widest text-emerald-700">Tranquilidad Total</span>
          <h2 class="font-display text-3xl sm:text-5xl font-black text-slate-950 tracking-tight">
            ¿Por Qué las Familias Nos Eligen?
          </h2>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            Diseñamos cada atracción pensando tanto en la felicidad de los niños como en la paz mental de los papás.
          </p>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div class="p-8 rounded-[32px] bg-white border border-slate-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.04)] space-y-3">
            <span class="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 text-2xl flex items-center justify-center mb-4">🛡️</span>
            <h3 class="font-display text-lg font-black text-slate-900">Seguridad Certificada</h3>
            <p class="text-xs text-slate-600 leading-relaxed font-medium">
              Estructuras acolchadas de alto impacto, mallas de protección reforzadas y revisiones técnicas diarias.
            </p>
          </div>

          <div class="p-8 rounded-[32px] bg-white border border-slate-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.04)] space-y-3">
            <span class="w-12 h-12 rounded-2xl bg-teal-100 text-teal-800 text-2xl flex items-center justify-center mb-4">🧼</span>
            <h3 class="font-display text-lg font-black text-slate-900">Higiene Continua</h3>
            <p class="text-xs text-slate-600 leading-relaxed font-medium">
              Desinfección periódica con vapor y agentes antibacteriales grado hospitalario seguros para niños.
            </p>
          </div>

          <div class="p-8 rounded-[32px] bg-white border border-slate-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.04)] space-y-3">
            <span class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 text-2xl flex items-center justify-center mb-4">☕</span>
            <h3 class="font-display text-lg font-black text-slate-900">Zona para Padres</h3>
            <p class="text-xs text-slate-600 leading-relaxed font-medium">
              Cafetería climatizada con vista directa a las áreas de juego, WiFi gratuito y conexión para dispositivos.
            </p>
          </div>

          <div class="p-8 rounded-[32px] bg-white border border-slate-200/80 shadow-[0_4px_20px_rgba(0,0,0,0.04)] space-y-3">
            <span class="w-12 h-12 rounded-2xl bg-purple-100 text-purple-800 text-2xl flex items-center justify-center mb-4">👥</span>
            <h3 class="font-display text-lg font-black text-slate-900">Acompañantes Gratis</h3>
            <p class="text-xs text-slate-600 leading-relaxed font-medium">
              Los adultos acudientes no pagan entrada para ingresar a las zonas perimetrales del parque infantil.
            </p>
          </div>
        </div>
      </section>

      <!-- 8. Preguntas Frecuentes (FAQ Accordion) -->
      <section class="bg-slate-50 py-16 sm:py-24 border-t border-slate-200/80">
        <div class="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          
          <div class="text-center space-y-2">
            <span class="text-xs font-black uppercase tracking-widest text-emerald-700">Respuestas Claras</span>
            <h2 class="font-display text-3xl sm:text-5xl font-black text-slate-950 tracking-tight">
              Preguntas Frecuentes
            </h2>
            <p class="text-xs sm:text-sm text-slate-500 font-medium">
              Todo lo que necesitas saber antes de comprar y llegar al parque.
            </p>
          </div>

          <div class="space-y-3">
            @for (faq of faqs(); track faq.pregunta; let idx = $index) {
              <div class="rounded-2xl bg-white border border-slate-200/80 overflow-hidden shadow-2xs">
                <button
                  type="button"
                  (click)="toggleFaq(idx)"
                  class="w-full p-5 text-left font-display font-black text-slate-900 text-sm flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors">
                  <span>{{ faq.pregunta }}</span>
                  <span class="text-lg text-emerald-600 font-bold shrink-0">
                    {{ faq.abierto ? '−' : '+' }}
                  </span>
                </button>
                @if (faq.abierto) {
                  <div class="px-5 pb-5 text-xs text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {{ faq.respuesta }}
                  </div>
                }
              </div>
            }
          </div>

        </div>
      </section>

      <!-- 9. Ubicación, Horarios y Contacto Directo -->
      <section id="ubicacion" class="bg-white py-16 sm:py-24 border-t border-slate-200/80">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-10 items-center">
            
            <!-- Información de Llegada y Horarios -->
            <div class="space-y-6">
              <span class="text-xs font-black uppercase tracking-widest text-emerald-700 block">Visítanos Hoy</span>
              <h2 class="font-display text-3xl sm:text-5xl font-black text-slate-950 tracking-tight">
                ¿Dónde Estamos y Cuáles son los Horarios?
              </h2>
              
              <div class="space-y-4 text-xs font-medium text-slate-600">
                <div class="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <strong class="font-display font-black text-slate-900 block text-base">📍 Ubicación del Parque</strong>
                  <p>Parque Infantil Territorio de Niños • Calle Principal de Atracciones, Cali, Valle del Cauca.</p>
                  <div class="pt-3 flex items-center gap-2">
                    <a
                      href="https://maps.google.com/?q=Territorio+de+Ninos"
                      target="_blank"
                      rel="noopener noreferrer"
                      class="px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition-[transform,background-color] duration-150 enabled:active:scale-[0.96] shadow-md shadow-emerald-600/20">
                      Abrir en Google Maps ↗
                    </a>
                  </div>
                </div>

                <div class="p-6 rounded-3xl bg-slate-50 border border-slate-200/80 space-y-2">
                  <strong class="font-display font-black text-slate-900 block text-base">⏰ Horarios de Atención</strong>
                  <p><strong>Lunes a Viernes:</strong> 1:00 PM – 8:00 PM</p>
                  <p><strong>Sábados, Domingos y Festivos:</strong> 10:00 AM – 9:00 PM</p>
                </div>
              </div>
            </div>

            <!-- Banner Visual del Parque -->
            <div class="rounded-[40px] bg-gradient-to-br from-emerald-600 via-teal-700 to-indigo-800 p-8 sm:p-10 text-white shadow-2xl flex flex-col justify-between min-h-[340px]">
              <div class="space-y-3">
                <span class="text-4xl">🎪</span>
                <h3 class="font-display text-3xl font-black">¡Te esperamos para vivir un día mágico!</h3>
                <p class="text-xs sm:text-sm text-emerald-100 font-medium leading-relaxed">
                  Recuerda traer calcetines para los pequeños. Si no tienes, también disponemos de medias antideslizantes oficiales del parque en la entrada.
                </p>
              </div>

              <div class="pt-6 border-t border-white/20 flex items-center justify-between text-xs font-black">
                <span>🚗 Parqueadero propio</span>
                <span>❄️ Zonas 100% climatizadas</span>
              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- 10. Floating Sticky Bottom Bar (Móvil First cuando hay items en bolsa) -->
      @if (tiendaService.totalItems() > 0) {
        <aside
          aria-label="Resumen de bolsa de boletos"
          class="fixed bottom-4 left-4 right-4 z-40 sm:hidden">
          <button
            type="button"
            (click)="tiendaService.abrirCarrito()"
            class="w-full p-4 rounded-full bg-slate-950 text-white shadow-2xl flex items-center justify-between border border-white/20 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
            <div class="flex items-center gap-2.5">
              <span class="w-7 h-7 rounded-full bg-emerald-500 text-slate-950 font-black text-xs flex items-center justify-center">
                {{ tiendaService.totalItems() }}
              </span>
              <span class="text-xs font-black uppercase tracking-wider">Ver Mi Bolsa</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="font-mono font-black text-sm text-emerald-400">
                \${{ tiendaService.totalPagar() | number }} COP
              </span>
              <span>→</span>
            </div>
          </button>
        </aside>
      }

      <!-- 11. Footer Comercial E-Commerce Completo -->
      <footer class="bg-slate-950 text-white pt-16 pb-12 border-t border-slate-800">
        <div class="max-w-7xl mx-auto px-4 sm:px-6">
          
          <div class="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-slate-800/80">
            <!-- Columna 1: Marca -->
            <div class="space-y-4">
              <div class="flex items-center gap-2">
                <span class="text-2xl">🎪</span>
                <span class="font-display font-black text-xl text-white">Territorio de Niños</span>
              </div>
              <p class="text-xs text-slate-400 leading-relaxed font-medium">
                Parque de diversiones infantil premium. Boletas oficiales en línea para disfrutar sin filas ni esperas.
              </p>
              <div class="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
                <span>Sistema oficial en línea activo</span>
              </div>
            </div>

            <!-- Columna 2: Navegación -->
            <div class="space-y-3">
              <h4 class="font-display font-black text-sm uppercase tracking-wider text-white">Explorar</h4>
              <ul class="text-xs text-slate-400 space-y-2 font-medium">
                <li><a href="#atracciones" class="hover:text-white transition-colors">Atracciones y Precios</a></li>
                <li><a href="#como-funciona" class="hover:text-white transition-colors">Cómo Funciona</a></li>
                <li><a href="#cumpleanos" class="hover:text-white transition-colors">Fiestas y Cumpleaños</a></li>
                <li><a routerLink="/tienda/mis-boletos" class="hover:text-white transition-colors">Mis Boletos Digitales</a></li>
              </ul>
            </div>

            <!-- Columna 3: Medios de Pago -->
            <div class="space-y-3">
              <h4 class="font-display font-black text-sm uppercase tracking-wider text-white">Medios de Pago</h4>
              <p class="text-xs text-slate-400 font-medium">Aceptamos transacciones directas y seguras:</p>
              <div class="flex flex-wrap items-center gap-2 pt-1 text-[11px] font-black">
                <span class="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-purple-400">Nequi</span>
                <span class="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-blue-400">PSE</span>
                <span class="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-white">Visa</span>
                <span class="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-amber-400">Mastercard</span>
              </div>
            </div>

            <!-- Columna 4: Legal & Personal -->
            <div class="space-y-3">
              <h4 class="font-display font-black text-sm uppercase tracking-wider text-white">Personal y Accesos</h4>
              <ul class="text-xs text-slate-400 space-y-2 font-medium">
                <li><a routerLink="/login" class="hover:text-emerald-400 transition-colors">Acceso Operarios y Taquilla</a></li>
                <li><a routerLink="/tienda/mis-boletos" class="hover:text-emerald-400 transition-colors">Verificar Boleta QR</a></li>
              </ul>
            </div>
          </div>

          <!-- Bottom Copyright -->
          <div class="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 font-medium text-center sm:text-left">
            <p>© {{ anioActual }} Territorio de Niños S.A.S. Todos los derechos reservados.</p>
            <p>Parque Infantil Temático • Cali, Colombia</p>
          </div>

        </div>
      </footer>

    </div>

    <!-- Modal de Configuración de Boleta -->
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

    <!-- Drawer del Carrito con Cross-Selling -->
    @if (tiendaService.carritoAbierto()) {
      <app-carrito-drawer
        (close)="tiendaService.cerrarCarrito()"
        (configurarAtraccion)="abrirModalAtraccion($event)" />
    }
  `
})
export class TiendaLandingComponent implements OnInit {
  readonly tiendaService = inject(TiendaService);

  readonly atraccionSeleccionada = signal<CatalogoAtraccionOnline | null>(null);
  readonly atraccionNormas = signal<CatalogoAtraccionOnline | null>(null);
  readonly filtroActivo = signal<FiltroCategoria>('TODAS');

  // Estado del Configurador Interactivo de Pases en el Hero
  readonly atraccionHeroSeleccionada = signal<CatalogoAtraccionOnline | null>(null);
  readonly tarifaHeroSeleccionada = signal<TarifaTiempoItem | TarifaEventoItem | null>(null);
  readonly cantidadHero = signal<number>(1);

  // Estado por atracción para selección rápida en las tarjetas de la vitrina
  readonly tarifasSeleccionadasPorAtraccion = signal<Record<number, TarifaTiempoItem | TarifaEventoItem>>({});
  readonly cantidadesPorAtraccion = signal<Record<number, number>>({});

  readonly anioActual = new Date().getFullYear();

  readonly faqs = signal<FaqItem[]>([
    {
      pregunta: '¿Qué pasa si compro boletas en línea hoy y llego más tarde?',
      respuesta: 'Tus boletas son válidas durante todo el día de la compra (hasta la hora de cierre del parque). No te preocupes si hay tráfico o imprevistos: al llegar, tu código QR estará 100% activo en el sistema.',
      abierto: false
    },
    {
      pregunta: '¿Los adultos o acudientes acompañantes pagan entrada?',
      respuesta: '¡No! Los acudientes ingresan gratis a las zonas perimetrales y cafetería del parque. Solo se paga por los niños que ingresan a disfrutar de las atracciones.',
      abierto: false
    },
    {
      pregunta: '¿Cómo le muestro el boleto al operario al llegar?',
      respuesta: 'Simplemente entra a la sección "Mis Boletos" desde tu celular. Allí verás el código QR de cada niño en alta resolución. El operario lo escaneará con su lector óptico en menos de 2 segundos.',
      abierto: false
    },
    {
      pregunta: '¿Qué ropa o calzado deben llevar los niños?',
      respuesta: 'Ropa cómoda para jugar y es obligatorio el uso de calcetines o medias por higiene. No se permite el ingreso con zapatos dentro de las áreas acolchadas o piscinas de pelotas/arena.',
      abierto: false
    },
    {
      pregunta: '¿Qué métodos de pago puedo usar en la página?',
      respuesta: 'Aceptamos Nequi, PSE (cuentas de ahorros y corrientes de todos los bancos de Colombia) y tarjetas de crédito o débito Visa y Mastercard.',
      abierto: false
    }
  ]);

  // Solo mostramos atracciones reales activas y disponibles para venta en el parque
  readonly atraccionesReales = computed(() => {
    return this.tiendaService.catalogo().filter((a) => a.estado === 'ACTIVO' && a.disponibleParaCompra !== false);
  });

  readonly totalAtracciones = computed(() => this.atraccionesReales().length);

  readonly atraccionesFiltradas = computed(() => {
    const list = this.atraccionesReales();
    const filtro = this.filtroActivo();

    switch (filtro) {
      case 'PEQUENOS':
        return list.filter((a) => (a.edadMinima ?? 0) <= 3);
      case 'GRANDES':
        return list.filter((a) => (a.edadMaxima ?? 99) >= 6);
      case 'TIEMPO':
        return list.filter((a) => this.isPorTiempo(a));
      case 'CAIDAS':
        return list.filter((a) => this.isPorCaidas(a));
      case 'TODAS':
      default:
        return list;
    }
  });

  // Cálculo del total para el pase express del Hero
  readonly totalHeroCalculado = computed(() => {
    const atr = this.atraccionHeroSeleccionada();
    if (!atr) return 0;
    const tarifa = this.tarifaHeroSeleccionada();
    const cant = this.cantidadHero();
    const precioUnitario = tarifa?.precio || this.calcularPrecioDesde(atr);
    return precioUnitario * cant;
  });

  ngOnInit(): void {
    this.recargarCatalogo();
  }

  recargarCatalogo(): void {
    this.tiendaService.obtenerCatalogo().subscribe({
      next: (catalogo) => {
        if (catalogo && catalogo.length > 0 && !this.atraccionHeroSeleccionada()) {
          const primerActivo = catalogo.find((a) => a.estado === 'ACTIVO') || catalogo[0];
          this.seleccionarAtraccionHero(primerActivo);
        }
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
    this.cantidadHero.update((c) => Math.min(5, c + 1));
  }

  disminuirCantidadHero(): void {
    this.cantidadHero.update((c) => Math.max(1, c - 1));
  }

  agregarDesdeHero(): void {
    const atr = this.atraccionHeroSeleccionada();
    if (!atr) return;

    const tarifa = this.tarifaHeroSeleccionada();
    const cantidad = this.cantidadHero();
    const esTiempo = this.isPorTiempo(atr);
    const precioUnitario = tarifa?.precio || this.calcularPrecioDesde(atr);
    const subtotal = precioUnitario * cantidad;

    const duracion = esTiempo && tarifa && 'duracionMinutos' in tarifa ? tarifa.duracionMinutos : (atr.duracionRecomendadaMinutos || 15);
    const intentos = !esTiempo && tarifa && 'intentos' in tarifa ? (tarifa as any).intentos : 1;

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
      nombreMenor: 'Menor 1',
      edadMenor: atr.edadMinima || 4,
      horaIngresoEstimada: atr.horaProximoIngreso || null,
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
      const nuevo = Math.max(1, Math.min(5, actual + delta));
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

    const duracion = esTiempo && tarifa && 'duracionMinutos' in tarifa ? tarifa.duracionMinutos : (atr.duracionRecomendadaMinutos || 15);
    const intentos = !esTiempo && tarifa && 'intentos' in tarifa ? (tarifa as any).intentos : 1;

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
      nombreMenor: 'Menor 1',
      edadMenor: atr.edadMinima || 4,
      horaIngresoEstimada: atr.horaProximoIngreso || null,
      ingresoTexto: atr.ingresoTexto || null
    };

    this.tiendaService.agregarAlCarrito(item);
    this.tiendaService.abrirCarrito();
  }

  isPorTiempo(atr: CatalogoAtraccionOnline): boolean {
    const tipo = atr.tipoAtraccion || atr.tipo;
    return tipo === 'TEMPORIZADA' || (atr.tarifasTiempo?.length > 0 && (!atr.tarifasEvento || atr.tarifasEvento.length === 0));
  }

  isPorCaidas(atr: CatalogoAtraccionOnline): boolean {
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

  textoIngresoCatalogo(atr: CatalogoAtraccionOnline): string {
    const texto = (atr.ingresoTexto || '').trim();
    if (texto && texto.toUpperCase() !== 'AHORA') {
      return texto;
    }
    if (atr.horaProximoIngreso) {
      const m = String(atr.horaProximoIngreso).match(/T(\d{2}:\d{2})/);
      if (m) return `${m[1]} (aprox.)`;
    }
    return 'Próximo turno';
  }

  calcularPrecioDesde(atr: CatalogoAtraccionOnline): number {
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

  obtenerImagenAtraccion(atr: CatalogoAtraccionOnline): string {
    const nombre = (atr.nombre || '').toLowerCase();
    if (nombre.includes('pelota')) {
      return 'https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=800&q=80';
    } else if (nombre.includes('arena')) {
      return 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80';
    } else if (nombre.includes('castillo') || nombre.includes('inflable')) {
      return 'https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=800&q=80';
    } else if (nombre.includes('elastica') || nombre.includes('trampolin')) {
      return 'https://images.unsplash.com/photo-1546776310-eef45dd6d63c?auto=format&fit=crop&w=800&q=80';
    }
    return 'https://images.unsplash.com/photo-1566454825481-4e48f80aa4d7?auto=format&fit=crop&w=800&q=80';
  }

  onImageError(event: Event, atr: CatalogoAtraccionOnline): void {
    const imgElement = event.target as HTMLImageElement;
    if (imgElement) {
      imgElement.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400"><defs><linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="%23059669"/><stop offset="100%" stop-color="%230f172a"/></linearGradient></defs><rect width="800" height="400" fill="url(%23g)"/><text x="50%" y="50%" font-family="sans-serif" font-size="28" font-weight="900" fill="white" text-anchor="middle" dominant-baseline="middle">Territorio de Niños</text></svg>';
    }
  }
}