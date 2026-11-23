import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CONFIG_PARQUE_DEFAULT } from '../../../../core/models/configuracion.model';
import { FaqItemTienda } from '../../../../core/utils/tienda.util';

/**
 * Secciones informativas de la landing pública: pasos de compra, cumpleaños, preguntas frecuentes, ubicación y pie de página.
 */
@Component({
  selector: 'app-tienda-faq-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule],
  template: `
    <section id="como-funciona" class="px-5 py-20 lg:px-8 lg:py-28">
      <div class="mx-auto max-w-[1100px] text-center">
        <p class="mb-3 text-xs font-black uppercase tracking-[.2em] text-[#ff6044]">Cero complicaciones</p>
        <h2 class="font-display text-4xl font-black tracking-tight sm:text-5xl">De tu celular a la diversión</h2>

        <div class="relative mt-14 grid gap-10 md:grid-cols-3">
          <div class="absolute left-[16%] right-[16%] top-9 hidden border-t-2 border-dashed border-[#193c72]/15 md:block" aria-hidden="true"></div>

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
          @for (faq of faqs; track faq.pregunta; let idx = $index) {
            <div>
              <button
                type="button"
                (click)="toggleFaq.emit(idx)"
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
            <h2 class="font-display mt-1 text-2xl font-black text-[#152f55]">{{ configParque.ciudad }}</h2>
            <p class="mt-1 text-sm text-[#5f7087]">{{ configParque.direccion }} · Abierto todos los días · 10:00 AM a 9:00 PM</p>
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

    <footer class="bg-[#102d5b] px-5 pb-8 pt-16 text-white lg:px-8 border-t border-white/10">
      <div class="mx-auto max-w-[1240px]">
        <div class="grid gap-10 border-b border-white/12 pb-12 md:grid-cols-4">
          <div class="md:col-span-2">
            <p class="font-display text-3xl font-black text-[#f7c94a]">
              TERRITORIO<br />DE NIÑOS
            </p>
            <p class="mt-4 max-w-xs text-sm leading-relaxed text-white/60">
              Donde cada visita se convierte en una historia feliz para contar. Parque infantil bajo techo en {{ configParque.ciudad }}.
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
          <p>© {{ anioActual }} {{ configParque.razonSocial }} Todos los derechos reservados.</p>
          <p>Hecho para pequeñas grandes aventuras.</p>
        </div>
      </div>
    </footer>
  `
})
export class TiendaFaqFooterComponent {
  @Input() faqs: FaqItemTienda[] = [];
  @Input() anioActual = new Date().getFullYear();
  @Output() readonly toggleFaq = new EventEmitter<number>();

  readonly configParque = CONFIG_PARQUE_DEFAULT;
}
