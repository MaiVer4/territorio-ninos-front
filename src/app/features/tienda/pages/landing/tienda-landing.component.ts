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
    <div class="min-h-screen bg-[#FFFDF9] text-slate-900 font-sans flex flex-col selection:bg-[#FF5733] selection:text-white scroll-smooth relative overflow-x-hidden">

      <!-- 1. Top Announcement Bar (Doble Ticker: Coral + Navy) [Captura 1] -->
      <aside aria-label="Aviso de aforo y medios de pago" class="w-full relative z-50">
        <!-- Barra 1: Coral Vibrante (Horario y Acceso) -->
        <div class="bg-[#FF5733] text-white text-[11px] sm:text-xs font-black py-2.5 px-4 text-center tracking-wider">
          <div class="max-w-7xl mx-auto flex items-center justify-center gap-2">
            <span>¡PARQUE ABIERTO HOY HASTA LAS 9:00 PM!</span>
            <span class="hidden sm:inline">•</span>
            <span class="hidden sm:inline font-bold">Compra en línea y entra directo sin filas en taquilla</span>
          </div>
        </div>
        <!-- Barra 2: Navy Oscuro (Seguridad y Pagos) -->
        <div class="bg-[#0B2545] text-slate-200 text-[10px] sm:text-[11px] font-bold py-1.5 px-4 text-center">
          <div class="max-w-7xl mx-auto flex items-center justify-center gap-2">
            <span>Pagos 100% seguros</span>
            <span class="text-slate-400">con Nequi, PSE y Tarjetas</span>
          </div>
        </div>
      </aside>

      <!-- 2. Navbar Principal sobre Fondo Crema Cálido [Captura 1] -->
      <header class="w-full bg-[#FFFDF9] border-b border-[#F2ECE1] sticky top-0 z-40 transition-colors">
        <div class="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-6">
          
          <!-- Logo de Marca (Badge Amarillo + Tipografía Oficial) -->
          <a routerLink="/tienda" class="flex items-center gap-3 group">
            <div class="w-11 h-11 rounded-full bg-[#F5BA31] flex items-center justify-center text-slate-950 text-xl font-black shadow-sm group-hover:scale-105 transition-transform duration-150">
              ✨
            </div>
            <div class="flex flex-col">
              <span class="text-[10px] font-black uppercase tracking-widest text-[#FF5733] leading-tight">
                TERRITORIO DE
              </span>
              <div class="flex items-baseline gap-1.5 leading-none">
                <span class="font-display font-black text-xl sm:text-2xl text-[#0F2942] tracking-tight">
                  NIÑOS
                </span>
                <span class="text-[9px] font-extrabold uppercase tracking-wider text-slate-400 hidden sm:inline">
                  PARQUE DE AVENTURAS
                </span>
              </div>
            </div>
          </a>

          <!-- Navegación de Contenido -->
          <nav class="hidden lg:flex items-center gap-6 text-xs font-black text-slate-700 tracking-wide">
            <a href="#entradas" class="hover:text-[#FF5733] transition-colors">Atracciones</a>
            <a href="#como-funciona" class="hover:text-[#FF5733] transition-colors">Cómo Funciona</a>
            <a href="#cumpleanos" class="hover:text-[#FF5733] transition-colors">Cumpleaños</a>
            <a href="#beneficios" class="hover:text-[#FF5733] transition-colors">Por Qué Elegirnos</a>
            <a href="#preguntas" class="hover:text-[#FF5733] transition-colors">Preguntas</a>
            <a href="#ubicacion" class="hover:text-[#FF5733] transition-colors">Ubicación</a>
          </nav>

          <!-- Acciones Comerciales (Mis Boletos | Personal | Carrito Navy) -->
          <div class="flex items-center gap-3">
            <a
              routerLink="/tienda/mis-boletos"
              class="flex items-center gap-1.5 text-xs font-extrabold text-[#0F2942] hover:text-[#FF5733] transition-colors px-2 py-1"
              title="Consultar mis boletos comprados">
              <svg class="w-4 h-4 text-[#0F2942]" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z" />
              </svg>
              <span class="hidden sm:inline">Mis Boletos</span>
            </a>

            <span class="text-slate-300 font-light">|</span>

            <a
              routerLink="/login"
              class="text-xs font-bold text-slate-600 hover:text-[#0F2942] transition-colors px-2 py-1"
              title="Acceso funcionarios y taquilla">
              Personal
            </a>

            <!-- Botón Cesta Circular Navy con Badge Amarillo -->
            <button
              type="button"
              (click)="tiendaService.abrirCarrito()"
              class="relative w-10 h-10 rounded-full bg-[#0F2942] hover:bg-[#0B2239] text-white flex items-center justify-center transition-[transform,background-color] duration-150 enabled:active:scale-[0.96] shadow-sm ml-1"
              aria-label="Abrir cesta de compras">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
                <path stroke-linecap="round" stroke-linejoin="round" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              @if (tiendaService.totalItems() > 0) {
                <span class="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-[#F5BA31] text-slate-950 font-black text-[11px] flex items-center justify-center shadow-xs">
                  {{ tiendaService.totalItems() }}
                </span>
              }
            </button>
          </div>

        </div>
      </header>

      <!-- 3. Hero Section Atmosférico: "Pequeñas aventuras, grandes historias." [Captura 1] -->
      <section class="relative bg-[#0C2340] text-white overflow-hidden">
        
        <!-- Fotografía de Fondo de Carrusel / Parque con Superposición Navy -->
        <div class="absolute inset-0 z-0">
          <img
            src="https://images.unsplash.com/photo-1513151233558-d860c5398176?auto=format&fit=crop&w=1920&q=80"
            alt="Niños en el parque de diversiones"
            class="w-full h-full object-cover object-right lg:object-center opacity-40 mix-blend-luminosity transform scale-105" />
          <div class="absolute inset-0 bg-gradient-to-r from-[#0C2340] via-[#0C2340]/85 to-transparent"></div>
        </div>

        <div class="max-w-7xl mx-auto px-4 sm:px-8 pt-16 sm:pt-24 pb-20 relative z-10">
          <div class="max-w-2xl space-y-6">

            <!-- Pill de Diversión para Toda la Familia -->
            <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-[11px] font-black uppercase tracking-wider">
              <span class="w-2 h-2 rounded-full bg-[#F5BA31]"></span>
              <span>DIVERSIÓN PARA TODA LA FAMILIA</span>
            </div>

            <!-- Titular Gigante: Pequeñas aventuras, grandes historias -->
            <h1 class="font-display text-5xl sm:text-7xl lg:text-[76px] font-black tracking-tight leading-[1.02] text-white">
              Pequeñas <br />
              aventuras, <br />
              <span class="text-[#F5BA31]">grandes</span> <br />
              <span class="text-[#F5BA31]">historias.</span>
            </h1>

            <!-- Subtítulo Emocional -->
            <p class="text-base sm:text-lg text-slate-200 font-medium leading-relaxed max-w-lg">
              Un territorio creado para que los niños exploren, rían y vivan momentos que recordarán para siempre.
            </p>

            <!-- Acciones Principales: Botón Coral + Checkmark -->
            <div class="pt-4 flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <a
                href="#entradas"
                class="px-8 py-4 rounded-full bg-[#FF5733] hover:bg-[#E84A27] text-white font-black text-sm tracking-wide shadow-xl shadow-[#FF5733]/30 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96] flex items-center gap-2.5">
                <span>Comprar boletos</span>
                <span>→</span>
              </a>

              <div class="flex items-center gap-2 text-xs font-extrabold text-slate-200">
                <span class="text-emerald-400 font-black">✓</span>
                <span>Entrada inmediata</span>
              </div>
            </div>

          </div>
        </div>

        <!-- Barra Inferior de 4 Métricas (Translucent Navy Glass) [Captura 1] -->
        <div class="relative z-10 border-t border-white/10 bg-[#0B1E34]/80 backdrop-blur-md">
          <div class="max-w-7xl mx-auto px-4 sm:px-8 py-5 grid grid-cols-2 lg:grid-cols-4 gap-6 text-white text-xs">
            
            <!-- 1. Horario -->
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-base shrink-0">
                🕒
              </div>
              <div>
                <span class="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">HOY</span>
                <strong class="font-black text-xs sm:text-sm text-white">10:00 AM – 9:00 PM</strong>
              </div>
            </div>

            <!-- 2. Ubicación -->
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-base shrink-0">
                📍
              </div>
              <div>
                <span class="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">ESTAMOS EN</span>
                <strong class="font-black text-xs sm:text-sm text-white">Cali, Colombia</strong>
              </div>
            </div>

            <!-- 3. Rango de Edad -->
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-base shrink-0">
                👥
              </div>
              <div>
                <span class="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">PERFECTO PARA</span>
                <strong class="font-black text-xs sm:text-sm text-white">Niños de 2 a 12 años</strong>
              </div>
            </div>

            <!-- 4. Compra Tranquila -->
            <div class="flex items-center gap-3">
              <div class="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center text-base shrink-0">
                🛡️
              </div>
              <div>
                <span class="text-[10px] uppercase font-bold text-slate-400 block tracking-wider">COMPRA TRANQUILA</span>
                <strong class="font-black text-xs sm:text-sm text-white">Cambios hasta 24 h antes</strong>
              </div>
            </div>

          </div>
        </div>

      </section>

      <!-- 4. Módulo Split de Compra de Entradas [Captura 2] -->
      <section id="entradas" class="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-8 w-full">
        
        <!-- Encabezado de la Sección -->
        <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div class="space-y-2">
            <span class="text-xs font-black uppercase tracking-widest text-[#FF5733] block">
              TU AVENTURA COMIENZA AQUÍ
            </span>
            <h2 class="font-display text-4xl sm:text-5xl font-black text-[#0F2942] tracking-tight">
              Elige tu entrada <br class="hidden sm:inline" />
              y prepárate para jugar
            </h2>
          </div>
          <p class="text-xs sm:text-sm text-slate-600 font-medium max-w-md leading-relaxed">
            Compra ahora, recibe tus boletos en el correo y muéstralos desde tu celular al llegar. Así de fácil.
          </p>
        </div>

        <!-- Tarjeta Dividida (Split Card: Blanca a la Izquierda / Navy a la Derecha) [Captura 2] -->
        <div class="max-w-5xl mx-auto rounded-[32px] sm:rounded-[36px] bg-white border border-[#EFE8DC] shadow-[0_20px_60px_-15px_rgba(15,41,66,0.12)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">

          <!-- Columna Izquierda (Configurador y Beneficios) -->
          <div class="lg:col-span-7 p-6 sm:p-10 space-y-6 flex flex-col justify-between">
            
            <div class="space-y-5">
              <!-- Selector Rápido de Atracción Real -->
              <div class="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
                @for (atr of atraccionesReales(); track atr.id) {
                  <button
                    type="button"
                    (click)="seleccionarAtraccionHero(atr)"
                    [class]="atraccionHeroSeleccionada()?.id === atr.id
                      ? 'bg-[#0F2942] text-white shadow-sm'
                      : 'bg-slate-100 hover:bg-slate-200/70 text-slate-700'"
                    class="px-4 py-2 rounded-full text-xs font-black shrink-0 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                    {{ atr.nombre }}
                  </button>
                }
              </div>

              <!-- Cabecera de la Entrada Seleccionada -->
              <div class="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-slate-100 pb-5">
                <div>
                  <span class="inline-block px-3 py-1 rounded-full bg-[#E6F7F2] text-[#0F766E] text-[10px] font-black uppercase tracking-wider mb-2">
                    MÁS ELEGIDO
                  </span>
                  <h3 class="font-display text-2xl sm:text-3xl font-black text-[#0F2942]">
                    {{ atraccionHeroSeleccionada()?.nombre || 'Entrada Aventura' }}
                  </h3>
                  <p class="text-xs text-slate-500 font-medium mt-0.5">
                    Acceso de juego seguro · Atracciones acolchadas oficiales
                  </p>
                </div>

                <div class="text-left sm:text-right">
                  <span class="text-[10px] uppercase font-bold text-slate-400 block">Desde</span>
                  <span class="font-display font-black text-2xl text-[#0F2942]">
                    \${{ precioUnitarioHero() | number }}
                  </span>
                  <span class="text-[10px] text-slate-400 font-medium block">por menor</span>
                </div>
              </div>

              <!-- Selector de Duración / Tarifa en Píldoras -->
              @if (atraccionHeroSeleccionada(); as atrActual) {
                <div class="space-y-2">
                  <span class="text-[11px] font-black uppercase tracking-wider text-slate-500 block">
                    Selecciona los minutos de diversión:
                  </span>
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    @for (t of atrActual.tarifasTiempo; track t.id) {
                      <button
                        type="button"
                        (click)="seleccionarTarifaHero(t)"
                        [class]="tarifaHeroSeleccionada()?.id === t.id
                          ? 'border-[#0F2942] bg-[#0F2942] text-white font-black'
                          : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700 font-bold'"
                        class="p-2.5 rounded-2xl border text-center transition-[transform,background-color,border-color] duration-150 enabled:active:scale-[0.96] flex flex-col items-center">
                        <span class="text-xs">⏱️ {{ t.duracionMinutos }} min</span>
                        <span class="text-[11px] opacity-90">\${{ t.precio | number }}</span>
                      </button>
                    }
                  </div>
                </div>
              }

              <!-- 4 Beneficios con Checks [Captura 2] -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs font-bold text-slate-700">
                <div class="flex items-center gap-2">
                  <span class="text-[#FF5733] font-black">✓</span>
                  <span>Entrada sin filas</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-[#FF5733] font-black">✓</span>
                  <span>Acompañante adulto GRATIS</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-[#FF5733] font-black">✓</span>
                  <span>Zona de juegos libre</span>
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-[#FF5733] font-black">✓</span>
                  <span>Cambio de fecha flexible</span>
                </div>
              </div>
            </div>

            <!-- Caja Beige de Fecha y Stepper de Cantidad [Captura 2] -->
            <div class="p-4 rounded-2xl bg-[#FBF7EE] border border-[#EFE7D8] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <span class="text-xl">📅</span>
                <div>
                  <strong class="font-black text-xs text-[#0F2942] block">Visita cuando quieras</strong>
                  <span class="text-[11px] text-slate-500 font-medium">Válido por 90 días</span>
                </div>
              </div>

              <!-- Stepper Circular Navy -->
              <div class="flex items-center gap-3 self-end sm:self-auto">
                <button
                  type="button"
                  (click)="disminuirCantidadHero()"
                  [disabled]="cantidadHero() <= 1"
                  class="w-9 h-9 rounded-full bg-[#0F2942] text-white disabled:opacity-30 font-black text-sm flex items-center justify-center transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                  −
                </button>
                <span class="font-display font-black text-sm text-[#0F2942] tabular-nums">
                  {{ cantidadHero() }} {{ cantidadHero() === 1 ? 'boleto' : 'boletos' }}
                </span>
                <button
                  type="button"
                  (click)="aumentarCantidadHero()"
                  [disabled]="cantidadHero() >= 5"
                  class="w-9 h-9 rounded-full bg-[#0F2942] text-white disabled:opacity-30 font-black text-sm flex items-center justify-center transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
                  +
                </button>
              </div>
            </div>

          </div>

          <!-- Columna Derecha (Navy "Tu Cesta" con Botón Amarillo) [Captura 2] -->
          <div class="lg:col-span-5 bg-[#0F2942] p-6 sm:p-10 text-white flex flex-col justify-between space-y-8">
            
            <div class="space-y-6">
              <!-- Header Cesta -->
              <div class="flex items-center justify-between border-b border-white/10 pb-4">
                <span class="text-xs font-black uppercase tracking-widest text-slate-300">
                  TU CESTA
                </span>
                <span class="text-sm">🛍️</span>
              </div>

              <!-- Resumen de Boletos -->
              <div class="space-y-3 text-xs">
                <div class="flex items-center justify-between font-bold">
                  <span>{{ atraccionHeroSeleccionada()?.nombre || 'Entrada Aventura' }} × {{ cantidadHero() }}</span>
                  <span class="font-mono">\${{ totalHeroCalculado() | number }}</span>
                </div>
                <div class="flex items-center justify-between text-slate-400 font-medium">
                  <span>Servicio</span>
                  <span class="text-emerald-400 font-bold">Gratis</span>
                </div>
              </div>
            </div>

            <!-- Total y Botón de Pago -->
            <div class="space-y-4 pt-6 border-t border-white/10">
              <div class="flex items-baseline justify-between">
                <span class="text-sm font-bold text-slate-300">Total</span>
                <span class="font-display font-black text-3xl sm:text-4xl text-white font-mono tracking-tight">
                  \${{ totalHeroCalculado() | number }}
                </span>
              </div>

              <!-- Botón Amarillo de Pago [Captura 2] -->
              <button
                type="button"
                (click)="agregarDesdeHero()"
                class="w-full py-4 px-6 rounded-full bg-[#F5BA31] hover:bg-[#E8AF2A] text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-[#F5BA31]/20 transition-[transform,background-color] duration-150 enabled:active:scale-[0.96] flex items-center justify-center gap-2">
                <span>Continuar al pago</span>
                <span>→</span>
              </button>

              <div class="flex items-center justify-center gap-2 text-[10px] font-bold text-slate-400">
                <span>🛡️</span>
                <span>Pago cifrado y 100% seguro</span>
              </div>
            </div>

          </div>

        </div>

      </section>

      <!-- 5. Vitrina de Atracciones con Tarjetas en Bloques de Color [Captura 3] -->
      <section class="bg-[#0C2340] py-16 sm:py-24 text-white">
        <div class="max-w-7xl mx-auto px-4 sm:px-8 space-y-12">
          
          <!-- Encabezado de la Vitrina -->
          <div class="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div class="space-y-2">
              <span class="text-xs font-black uppercase tracking-widest text-[#F5BA31] block">
                HAY UN MUNDO POR DESCUBRIR
              </span>
              <h2 class="font-display text-4xl sm:text-6xl font-black text-white tracking-tight">
                Diversión a su medida
              </h2>
            </div>
            <p class="text-xs sm:text-sm text-slate-300 font-medium max-w-md leading-relaxed">
              Atracciones seguras, diseñadas para despertar la curiosidad, la imaginación y muchas sonrisas.
            </p>
          </div>

          <!-- Grilla de Tarjetas Monocromáticas con Gráficos [Captura 3] -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">

            <!-- Tarjeta 01: Coral (CASTILLO MÁGICO) -->
            <div
              (click)="seleccionarAtraccionPorNombre('CASTILLO')"
              class="group relative rounded-[32px] bg-[#FF5733] p-7 text-white flex flex-col justify-between min-h-[360px] cursor-pointer shadow-lg hover:-translate-y-1.5 transition-all duration-200 overflow-hidden">
              <div class="flex items-center justify-between">
                <span class="text-xs font-black opacity-80 font-mono">01</span>
                <span class="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-sm font-black group-hover:scale-110 transition-transform">→</span>
              </div>

              <!-- Gráfico Concétrico Central -->
              <div class="flex items-center justify-center py-6">
                <div class="w-28 h-28 rounded-full border-8 border-white/20 flex items-center justify-center">
                  <div class="w-16 h-16 rounded-full bg-white/30"></div>
                </div>
              </div>

              <div class="space-y-1">
                <h3 class="font-display text-2xl font-black text-white leading-tight">Castillo Mágico</h3>
                <p class="text-xs text-white/90 font-medium">Para soñar en grande</p>
              </div>
            </div>

            <!-- Tarjeta 02: Menta / Cyan (PISCINA DE PELOTAS) -->
            <div
              (click)="seleccionarAtraccionPorNombre('PELOTA')"
              class="group relative rounded-[32px] bg-[#38B2AC] p-7 text-white flex flex-col justify-between min-h-[360px] cursor-pointer shadow-lg hover:-translate-y-1.5 transition-all duration-200 overflow-hidden">
              <div class="flex items-center justify-between">
                <span class="text-xs font-black opacity-80 font-mono">02</span>
                <span class="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-sm font-black group-hover:scale-110 transition-transform">→</span>
              </div>

              <!-- Gráfico de Cruz Central -->
              <div class="flex items-center justify-center py-6">
                <div class="w-28 h-28 rounded-full border-4 border-white/30 flex items-center justify-center relative">
                  <div class="w-full h-0.5 bg-white/30 absolute"></div>
                  <div class="h-full w-0.5 bg-white/30 absolute"></div>
                </div>
              </div>

              <div class="space-y-1">
                <h3 class="font-display text-2xl font-black text-white leading-tight">Piscina Pelotas</h3>
                <p class="text-xs text-white/90 font-medium">Diversión sensorial continua</p>
              </div>
            </div>

            <!-- Tarjeta 03: Amarillo Sol (PISCINA DE ARENA) -->
            <div
              (click)="seleccionarAtraccionPorNombre('ARENA')"
              class="group relative rounded-[32px] bg-[#F5BA31] p-7 text-slate-950 flex flex-col justify-between min-h-[360px] cursor-pointer shadow-lg hover:-translate-y-1.5 transition-all duration-200 overflow-hidden">
              <div class="flex items-center justify-between">
                <span class="text-xs font-black opacity-80 font-mono">03</span>
                <span class="w-9 h-9 rounded-full bg-slate-950/15 flex items-center justify-center text-sm font-black group-hover:scale-110 transition-transform">→</span>
              </div>

              <!-- Gráfico de Estrellas / Destellos -->
              <div class="flex items-center justify-center py-6 text-4xl opacity-50">
                ✨
              </div>

              <div class="space-y-1">
                <h3 class="font-display text-2xl font-black text-slate-950 leading-tight">Piscina de Arena</h3>
                <p class="text-xs text-slate-800 font-medium">Retos para pequeños valientes</p>
              </div>
            </div>

            <!-- Tarjeta 04: Azul Índigo (TREN EXPLORADOR / PAQUETE VIP) -->
            <div
              (click)="seleccionarAtraccionHero(atraccionesReales()[0])"
              class="group relative rounded-[32px] bg-[#5B67CA] p-7 text-white flex flex-col justify-between min-h-[360px] cursor-pointer shadow-lg hover:-translate-y-1.5 transition-all duration-200 overflow-hidden">
              <div class="flex items-center justify-between">
                <span class="text-xs font-black opacity-80 font-mono">04</span>
                <span class="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-sm font-black group-hover:scale-110 transition-transform">↘</span>
              </div>

              <!-- Gráfico de Bloques -->
              <div class="flex items-center justify-center py-6">
                <div class="flex items-center gap-3 opacity-40">
                  <div class="w-12 h-12 rounded-xl bg-white"></div>
                  <div class="w-8 h-8 rounded-full bg-white"></div>
                </div>
              </div>

              <div class="space-y-1">
                <h3 class="font-display text-2xl font-black text-white leading-tight">Pase Aventuras</h3>
                <p class="text-xs text-white/90 font-medium">Un viaje lleno de sorpresas</p>
              </div>
            </div>

          </div>

        </div>
      </section>

      <!-- 6. Cómo Funciona en 3 Pasos Conectados [Captura 4] -->
      <section id="como-funciona" class="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-8 w-full">
        
        <div class="text-center max-w-2xl mx-auto space-y-2 mb-16">
          <span class="text-xs font-black uppercase tracking-widest text-[#FF5733] block">
            CERO COMPLICACIONES
          </span>
          <h2 class="font-display text-4xl sm:text-5xl font-black text-[#0F2942] tracking-tight">
            De tu celular a la diversión
          </h2>
        </div>

        <!-- 3 Pasos con Línea Conectora [Captura 4] -->
        <div class="relative max-w-4xl mx-auto">
          <!-- Línea punteada que conecta los círculos -->
          <div class="hidden md:block absolute top-10 left-[15%] right-[15%] h-0.5 border-t-2 border-dashed border-slate-300 z-0"></div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-10 relative z-10 text-center">
            
            <!-- Paso 1 -->
            <div class="flex flex-col items-center space-y-4">
              <div class="relative">
                <div class="w-20 h-20 rounded-full bg-white border border-slate-200/90 shadow-md flex items-center justify-center text-2xl">
                  📅
                </div>
                <span class="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FF5733] text-white text-xs font-black flex items-center justify-center shadow-xs">
                  1
                </span>
              </div>
              <h3 class="font-display text-lg font-black text-[#0F2942]">Elige tu fecha</h3>
              <p class="text-xs text-slate-500 font-medium max-w-xs leading-relaxed">
                Selecciona el día que mejor le quede a tu familia.
              </p>
            </div>

            <!-- Paso 2 -->
            <div class="flex flex-col items-center space-y-4">
              <div class="relative">
                <div class="w-20 h-20 rounded-full bg-white border border-slate-200/90 shadow-md flex items-center justify-center text-2xl">
                  💳
                </div>
                <span class="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FF5733] text-white text-xs font-black flex items-center justify-center shadow-xs">
                  2
                </span>
              </div>
              <h3 class="font-display text-lg font-black text-[#0F2942]">Paga en línea</h3>
              <p class="text-xs text-slate-500 font-medium max-w-xs leading-relaxed">
                Usa Nequi, PSE o tu tarjeta de forma segura.
              </p>
            </div>

            <!-- Paso 3 -->
            <div class="flex flex-col items-center space-y-4">
              <div class="relative">
                <div class="w-20 h-20 rounded-full bg-white border border-slate-200/90 shadow-md flex items-center justify-center text-2xl">
                  🎫
                </div>
                <span class="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FF5733] text-white text-xs font-black flex items-center justify-center shadow-xs">
                  3
                </span>
              </div>
              <h3 class="font-display text-lg font-black text-[#0F2942]">Entra directo</h3>
              <p class="text-xs text-slate-500 font-medium max-w-xs leading-relaxed">
                Muestra el código desde tu celular. Sin imprimir.
              </p>
            </div>

          </div>
        </div>

      </section>

      <!-- 7. Banner Split de Cumpleaños (Amarillo + Coral) [Captura 4] -->
      <section id="cumpleanos" class="max-w-7xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24 w-full">
        <div class="rounded-[36px] sm:rounded-[44px] overflow-hidden grid grid-cols-1 lg:grid-cols-2 shadow-xl">

          <!-- Mitad Izquierda (Amarillo Sol) [Captura 4] -->
          <div class="bg-[#F5BA31] p-8 sm:p-14 flex flex-col justify-between space-y-8">
            <div class="space-y-4">
              <span class="text-xs font-black uppercase tracking-widest text-[#FF5733] block">
                CELEBRA CON NOSOTROS
              </span>
              <h2 class="font-display text-4xl sm:text-5xl font-black text-[#0F2942] tracking-tight leading-tight">
                Su día especial <br />
                merece ser gigante.
              </h2>
              <p class="text-xs sm:text-sm text-slate-800 font-medium leading-relaxed max-w-md">
                Armamos una celebración llena de juegos, comida rica y aventuras. Tú disfruta; nosotros nos ocupamos del resto.
              </p>
            </div>

            <a
              href="#ubicacion"
              class="self-start px-7 py-3.5 rounded-full bg-[#0F2942] hover:bg-[#0B2239] text-white font-black text-xs uppercase tracking-wider transition-[transform,background-color] duration-150 enabled:active:scale-[0.96]">
              Conocer planes →
            </a>
          </div>

          <!-- Mitad Derecha (Coral Rojizo con Destellos) [Captura 4] -->
          <div class="bg-[#FF5733] p-8 sm:p-14 flex flex-col justify-end min-h-[300px] relative overflow-hidden">
            <!-- Círculos de luz decorativos -->
            <div class="absolute -top-10 -right-10 w-64 h-64 rounded-full bg-white/10 pointer-events-none"></div>
            <div class="absolute bottom-8 left-8 w-32 h-32 rounded-full bg-white/15 flex items-center justify-center text-4xl text-white pointer-events-none">
              ✨
            </div>

            <p class="font-display text-3xl sm:text-4xl font-black text-white leading-tight max-w-xs relative z-10 self-end text-right">
              Fiestas que <br />
              nunca se <br />
              olvidan.
            </p>
          </div>

        </div>
      </section>

      <!-- 8. Preguntas Frecuentes [Captura 5] -->
      <section id="preguntas" class="py-16 sm:py-24 border-t border-[#F2ECE1]">
        <div class="max-w-7xl mx-auto px-4 sm:px-8">
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            <!-- Columna Izquierda: Título y Contacto -->
            <div class="lg:col-span-5 space-y-4">
              <span class="text-xs font-black uppercase tracking-widest text-[#FF5733] block">
                ANTES DE VENIR
              </span>
              <h2 class="font-display text-4xl sm:text-5xl font-black text-[#0F2942] tracking-tight">
                Preguntas <br />
                frecuentes
              </h2>
              <p class="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed max-w-sm">
                ¿No encuentras lo que buscas? Nuestro equipo está listo para ayudarte.
              </p>
              <a
                href="#ubicacion"
                class="inline-flex items-center gap-1.5 text-xs font-black text-[#FF5733] hover:underline pt-2">
                <span>Hablar con nosotros</span>
                <span>→</span>
              </a>
            </div>

            <!-- Columna Derecha: Acordeón Limpio de Preguntas [Captura 5] -->
            <div class="lg:col-span-7 divide-y divide-slate-200">
              @for (faq of faqs(); track faq.pregunta; let idx = $index) {
                <div class="py-5">
                  <button
                    type="button"
                    (click)="toggleFaq(idx)"
                    class="w-full text-left flex items-center justify-between gap-4 font-display font-black text-slate-900 text-sm sm:text-base hover:text-[#0F2942]">
                    <span>{{ faq.pregunta }}</span>
                    <span class="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-xs font-black shrink-0 text-[#0F2942]">
                      {{ faq.abierto ? '▲' : '▼' }}
                    </span>
                  </button>
                  @if (faq.abierto) {
                    <p class="mt-3 text-xs text-slate-500 leading-relaxed max-w-xl">
                      {{ faq.respuesta }}
                    </p>
                  }
                </div>
              }
            </div>

          </div>
        </div>
      </section>

      <!-- 9. Banner de Ubicación (Pastilla Verde Menta) [Captura 5] -->
      <section id="ubicacion" class="max-w-7xl mx-auto px-4 sm:px-8 pb-16 sm:pb-24 w-full">
        <div class="rounded-full bg-[#E6F7F2] border border-[#C5EDE1] p-4 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-xs">
          
          <div class="flex items-center gap-4 text-center sm:text-left">
            <div class="w-12 h-12 rounded-full bg-[#0F2942] text-white flex items-center justify-center text-xl shrink-0">
              📍
            </div>
            <div>
              <span class="text-[10px] font-black uppercase tracking-widest text-[#0F766E] block">
                VEN A VISITARNOS
              </span>
              <strong class="font-display font-black text-lg sm:text-xl text-[#0F2942] block">
                Cali, Valle del Cauca
              </strong>
              <span class="text-xs text-slate-500 font-medium">
                Abierto todos los días · 10:00 AM a 9:00 PM
              </span>
            </div>
          </div>

          <a
            href="https://maps.google.com/?q=Territorio+de+Ninos"
            target="_blank"
            rel="noopener noreferrer"
            class="px-6 py-3 rounded-full border-2 border-[#0F2942] hover:bg-[#0F2942] hover:text-white text-[#0F2942] font-black text-xs transition-[background-color,color] duration-150 enabled:active:scale-[0.96] shrink-0">
            Ver cómo llegar →
          </a>

        </div>
      </section>

      <!-- 10. Footer Oficial Navy con Marca Amarilla [Captura 5] -->
      <footer class="bg-[#0F2942] text-white pt-16 pb-12 border-t border-[#163654]">
        <div class="max-w-7xl mx-auto px-4 sm:px-8">
          
          <div class="grid grid-cols-1 md:grid-cols-4 gap-10 pb-12 border-b border-white/10">
            <!-- Marca en Amarillo Grande [Captura 5] -->
            <div class="md:col-span-2 space-y-3">
              <h3 class="font-display font-black text-2xl sm:text-3xl text-[#F5BA31] tracking-tight">
                TERRITORIO <br />
                DE NIÑOS
              </h3>
              <p class="text-xs text-slate-300 font-medium">
                Donde cada visita se convierte en una historia
              </p>
            </div>

            <!-- Explora -->
            <div class="space-y-3">
              <h4 class="text-xs font-black uppercase tracking-widest text-slate-400">EXPLORA</h4>
              <ul class="text-xs space-y-2 text-slate-300 font-medium">
                <li><a href="#entradas" class="hover:text-white">Atracciones</a></li>
                <li><a href="#como-funciona" class="hover:text-white">Cómo funciona</a></li>
                <li><a href="#cumpleanos" class="hover:text-white">Cumpleaños</a></li>
              </ul>
            </div>

            <!-- Ayuda -->
            <div class="space-y-3">
              <h4 class="text-xs font-black uppercase tracking-widest text-slate-400">AYUDA</h4>
              <ul class="text-xs space-y-2 text-slate-300 font-medium">
                <li><a href="#preguntas" class="hover:text-white">Preguntas frecuentes</a></li>
                <li><a routerLink="/tienda/mis-boletos" class="hover:text-white">Mis boletos</a></li>
                <li><a routerLink="/login" class="hover:text-white">Personal y Taquilla</a></li>
              </ul>
            </div>
          </div>

          <!-- Bottom Copyright -->
          <div class="pt-8 text-xs text-slate-400 font-medium flex flex-col sm:flex-row items-center justify-between gap-4">
            <p>© {{ anioActual }} Territorio de Niños S.A.S. Todos los derechos reservados.</p>
            <p>Parque de Aventuras y Diversión Infantil</p>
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

    <!-- Drawer del Carrito con Checkout -->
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
      respuesta: 'Los niños menores de 2 años entran gratis acompañados de un adulto. A partir de los 2 años, todos los visitantes requieren boleto.',
      abierto: false
    },
    {
      pregunta: '¿Puedo cambiar la fecha de mi visita?',
      respuesta: 'Tus boletas son válidas durante toda la jornada de compra. Si necesitas reprogramar, puedes hacerlo comunicándote con nuestro equipo.',
      abierto: false
    },
    {
      pregunta: '¿Qué incluye el boleto de entrada?',
      respuesta: 'Incluye el acceso completo al área de juegos seleccionada por el tiempo adquirido, seguro infantil y acompañamiento de operarios certificados.',
      abierto: false
    },
    {
      pregunta: '¿Puedo ingresar alimentos?',
      respuesta: 'Disponemos de cafetería con snacks, bebidas y alimentos seguros. Por políticas de higiene y seguridad no se permite el ingreso de alimentos externos a las áreas acolchadas.',
      abierto: false
    },
    {
      pregunta: '¿Cómo le muestro el boleto al operario al llegar?',
      respuesta: 'Simplemente entra a la sección "Mis Boletos" desde tu celular. El operario escaneará tu código QR en 2 segundos.',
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

  // Cálculo del precio unitario y total para el pase express del Hero / Split Card
  readonly precioUnitarioHero = computed(() => {
    const tarifa = this.tarifaHeroSeleccionada();
    if (tarifa) return tarifa.precio;
    const atr = this.atraccionHeroSeleccionada() || this.atraccionesReales()[0];
    return this.calcularPrecioDesde(atr);
  });

  readonly totalHeroCalculado = computed(() => {
    return this.precioUnitarioHero() * this.cantidadHero();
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

  seleccionarAtraccionPorNombre(termino: string): void {
    const match = this.atraccionesReales().find((a) => a.nombre.toLowerCase().includes(termino.toLowerCase()));
    if (match) {
      this.seleccionarAtraccionHero(match);
      const el = document.getElementById('entradas');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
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
    const atr = this.atraccionHeroSeleccionada() || this.atraccionesReales()[0];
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