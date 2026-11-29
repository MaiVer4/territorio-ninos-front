import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { CONFIG_PARQUE_DEFAULT } from '../../../../core/models/configuracion.model';
import { TiendaConfigPublica } from '../../../../core/models/tienda.model';
import { FaqItemTienda } from '../../../../core/utils/tienda.util';

/**
 * Afiche promocional Miércoles 2x1, preguntas frecuentes reales, ubicación y pie de página del parque.
 */
@Component({
  selector: 'app-tienda-faq-footer',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, RouterModule],
  template: `
    @if (datosPublicos.promoMiercolesActiva) {
      <section id="promociones" class="scroll-mt-24 px-4 pt-14 sm:px-6 sm:pt-20 lg:px-8">
        <div class="tdn-card-ticket mx-auto grid max-w-[1360px] overflow-hidden rounded-[28px] bg-[#FFD23F] lg:grid-cols-[1.15fr_.85fr] items-center">
          <div class="flex flex-col justify-center px-6 py-10 sm:px-12 sm:py-14">
            <span class="inline-flex w-fit items-center rounded-lg border-2 border-[#102542] bg-[#9E1B5E] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-white">
              Afiche Semanal · Punto Físico
            </span>
            <h2 class="mt-4 font-display text-[32px] font-bold leading-tight text-[#102542] sm:text-5xl">
              {{ datosPublicos.promoMiercolesTitulo }}
            </h2>
            <p class="mt-4 max-w-xl text-sm sm:text-base leading-relaxed font-semibold text-[#102542]">
              {{ datosPublicos.promoMiercolesDetalle }}
            </p>
            <div class="mt-5 flex flex-wrap gap-2 text-xs font-extrabold text-[#102542]">
              <span class="rounded-lg border-2 border-[#102542] bg-white px-3 py-1.5">2×1 los Miércoles</span>
              <span class="rounded-lg border-2 border-[#102542] bg-white px-3 py-1.5">Descuentos en Mall de Comidas</span>
              <span class="rounded-lg border-2 border-[#102542] bg-white px-3 py-1.5">Sujeto a condiciones climáticas</span>
            </div>
            <p class="mt-3 text-xs font-bold text-[#102542]">
              * Aplica únicamente para consumo presencial en atracciones disponibles. No acumulable en compras en línea.
            </p>
            <a
              href="#ubicacion"
              class="tdn-btn-tactile mt-6 inline-flex w-full justify-center sm:w-fit min-h-[50px] items-center rounded-2xl bg-[#0F4C97] hover:bg-[#0C3A75] px-6 py-3 text-sm font-extrabold text-white">
              Ver ubicación del parque
            </a>
          </div>

          <div class="relative flex items-center justify-center bg-[#0C3A75] p-6 sm:p-10 border-t-2 lg:border-t-0 lg:border-l-2 border-[#102542]">
            <img
              src="/images/promo-miercoles-2x1.webp"
              alt="Promoción Miércoles 2x1 en atracciones y descuentos en Mall de Comidas"
              width="720"
              height="1280"
              loading="lazy"
              decoding="async"
              class="max-h-[420px] w-auto rounded-2xl object-contain outline outline-1 -outline-offset-1 outline-black/10 shadow-xl" />
          </div>
        </div>
      </section>
    }

    <!-- Preguntas Frecuentes -->
    <section id="preguntas" class="scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div class="mx-auto grid max-w-[1160px] gap-8 sm:gap-12 lg:grid-cols-[.75fr_1.25fr]">
        <div>
          <p class="text-xs font-extrabold uppercase tracking-wider text-[#B83118]">Antes de venir</p>
          <h2 class="mt-1 font-display text-[32px] sm:text-4xl font-bold leading-tight text-[#102542]">
            Preguntas frecuentes
          </h2>
          <p class="mt-4 max-w-xs text-sm leading-relaxed text-[#435773]">
            Resuelve tus dudas sobre edades, ingreso con código QR, clima al aire libre y reservas para fiestas.
          </p>
          <a href="#ubicacion" class="mt-3 inline-flex min-h-[44px] items-center text-sm font-extrabold text-[#0F4C97] hover:text-[#B83118] underline underline-offset-4">
            Ver datos de contacto y mapa
          </a>
        </div>

        <div class="divide-y-2 divide-[#102542]/15 border-y-2 border-[#102542]/15">
          @for (faq of faqs; track faq.pregunta; let idx = $index) {
            <div>
              <button
                type="button"
                (click)="toggleFaq.emit(idx)"
                [attr.aria-expanded]="faq.abierto"
                [attr.aria-controls]="'faq-respuesta-' + idx"
                class="flex w-full min-h-[56px] items-center justify-between gap-4 py-4 sm:py-5 px-2 rounded-xl text-left font-bold text-[15px] sm:text-base text-[#102542] hover:text-[#B83118] transition-colors">
                <span>{{ faq.pregunta }}</span>
                <span
                  [class.rotate-180]="faq.abierto"
                  [class.bg-[#0F4C97]]="faq.abierto"
                  [class.text-white]="faq.abierto"
                  class="grid h-9 w-9 shrink-0 place-items-center rounded-xl border-2 border-[#102542] bg-white text-[#102542] motion-safe:transition-[transform,background-color,color] duration-150 ease-out"
                  aria-hidden="true">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="m8 10 4 4 4-4" /></svg>
                </span>
              </button>
              <div
                [id]="'faq-respuesta-' + idx"
                [class]="faq.abierto ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'"
                class="grid motion-safe:transition-[grid-template-rows,opacity] duration-200 ease-out">
                <div class="overflow-hidden">
                  <p class="max-w-2xl pb-5 pr-4 sm:pr-10 text-sm leading-relaxed text-[#435773]">
                    {{ faq.respuesta }}
                  </p>
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </section>

    <!-- Ubicación del Parque -->
    <section id="ubicacion" class="scroll-mt-24 px-4 pb-16 sm:px-6 lg:px-8">
      <div class="tdn-card-ticket mx-auto flex max-w-[1160px] flex-col items-start justify-between gap-6 rounded-[26px] bg-[#E3F6EE] p-6 sm:p-8 md:flex-row md:items-center">
        <div class="flex items-start sm:items-center gap-4 sm:gap-5">
          <span class="grid h-14 w-14 sm:h-16 sm:w-16 place-items-center rounded-2xl border-2 border-[#102542] bg-[#0F4C97] text-white shrink-0" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="ui-icon">
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" />
            </svg>
          </span>
          <div class="min-w-0">
            <p class="text-xs font-extrabold uppercase tracking-wider text-[#0B6647]">Ven a visitarnos</p>
            <h2 class="font-display mt-1 text-2xl font-bold text-[#102542]">{{ datosPublicos.ciudad }}</h2>
            <p class="mt-1 text-sm font-semibold text-[#102542]">{{ datosPublicos.direccion }} · {{ datosPublicos.horarioAtencion }}</p>
            <p class="mt-1 text-xs font-bold text-[#435773]">
              Teléfono:
              <a [href]="'tel:' + datosPublicos.telefono" class="text-[#0F4C97] underline underline-offset-2">
                {{ datosPublicos.telefono }}
              </a>
            </p>
          </div>
        </div>

        <a
          [href]="datosPublicos.googleMapsUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="tdn-btn-tactile inline-flex w-full justify-center md:w-auto min-h-[50px] items-center rounded-xl bg-[#FFD23F] hover:bg-[#F5BE18] px-6 py-3 text-sm font-extrabold text-[#102542]">
          Abrir en Google Maps
        </a>
      </div>
    </section>

    <!-- Footer con Onda Superior -->
    <footer class="relative bg-[#0C3A75] text-white">
      <div class="pointer-events-none -mt-1 w-full overflow-hidden leading-none bg-[#FFF9EE]" aria-hidden="true">
        <svg viewBox="0 0 1440 56" fill="none" preserveAspectRatio="none" class="block h-8 sm:h-12 w-full">
          <path d="M0 24C360 60 720 0 1080 28C1260 42 1360 32 1440 20V56H0V24Z" fill="#0C3A75" />
        </svg>
      </div>

      <div class="mx-auto max-w-[1360px] px-4 pt-10 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-10 sm:px-6 lg:px-8">
        <div class="grid gap-8 border-b border-white/20 pb-10 md:grid-cols-[1.4fr_.8fr_.8fr]">
          <div>
            <img
              src="/images/logo-territorio.webp"
              alt="Territorio de Niños"
              width="365"
              height="183"
              loading="lazy"
              decoding="async"
              class="h-14 w-auto object-contain" />
            <p class="mt-2 text-xs font-extrabold uppercase tracking-wider text-[#FFD23F]">
              {{ datosPublicos.eslogan }}
            </p>
            <p class="mt-3 max-w-sm text-sm leading-relaxed text-[#CBE0FF]">
              Parque infantil al aire libre ubicado {{ datosPublicos.direccion }} en {{ datosPublicos.ciudad }}. Teléfono: {{ datosPublicos.telefono }}.
            </p>
            <div class="mt-4 flex flex-wrap gap-3 text-xs font-bold text-[#FFF9EE]">
              <span>Instagram: {{ datosPublicos.instagramHandle }}</span>
              <span aria-hidden="true">·</span>
              <span>Facebook: {{ datosPublicos.facebookHandle }}</span>
            </div>
          </div>

          <div>
            <p class="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#FFD23F]">Explora el parque</p>
            <div class="grid gap-1 text-sm font-semibold text-[#FFF9EE]">
              <a href="#boletos" class="inline-flex min-h-[44px] items-center hover:text-[#FFD23F]">Boleto Express</a>
              <a href="#atracciones" class="inline-flex min-h-[44px] items-center hover:text-[#FFD23F]">Atracciones</a>
              <a href="#alquiler-fiestas" class="inline-flex min-h-[44px] items-center hover:text-[#FFD23F]">Alquiler Fiestas</a>
              <a href="#promociones" class="inline-flex min-h-[44px] items-center hover:text-[#FFD23F]">Miércoles 2×1</a>
            </div>
          </div>

          <div>
            <p class="mb-3 text-xs font-extrabold uppercase tracking-wider text-[#FFD23F]">Boletas y acceso</p>
            <div class="grid gap-1 text-sm font-semibold text-[#FFF9EE]">
              <a href="#preguntas" class="inline-flex min-h-[44px] items-center hover:text-[#FFD23F]">Preguntas frecuentes</a>
              <a routerLink="/mis-boletos" class="inline-flex min-h-[44px] items-center hover:text-[#FFD23F]">Consultar mis boletas</a>
              <a routerLink="/login" class="inline-flex min-h-[44px] items-center hover:text-[#FFD23F]">Acceso Personal</a>
            </div>
          </div>
        </div>

        <div class="flex flex-col justify-between gap-2 pt-6 text-xs text-[#CBE0FF] sm:flex-row">
          <p>© {{ anioActual }} {{ configParque.razonSocial }} Todos los derechos reservados.</p>
          <p>{{ datosPublicos.ciudad }} · {{ datosPublicos.direccion }}</p>
        </div>
      </div>
    </footer>
  `
})
export class TiendaFaqFooterComponent {
  @Input() faqs: FaqItemTienda[] = [];
  @Input() anioActual = new Date().getFullYear();
  @Input() configPublica?: TiendaConfigPublica;
  @Output() readonly toggleFaq = new EventEmitter<number>();

  readonly configParque = CONFIG_PARQUE_DEFAULT;

  get datosPublicos(): TiendaConfigPublica {
    return this.configPublica || {
      nombreComercial: CONFIG_PARQUE_DEFAULT.nombreComercial,
      eslogan: CONFIG_PARQUE_DEFAULT.eslogan || 'Inflamos tu Diversión',
      direccion: CONFIG_PARQUE_DEFAULT.direccion,
      ciudad: CONFIG_PARQUE_DEFAULT.ciudad,
      telefono: CONFIG_PARQUE_DEFAULT.telefono,
      horarioAtencion: CONFIG_PARQUE_DEFAULT.horarioAtencion || 'Lunes a Domingo · 2:00 PM a 9:00 PM',
      instagramHandle: CONFIG_PARQUE_DEFAULT.instagramHandle || '@_territorio.de.ninos_',
      facebookHandle: CONFIG_PARQUE_DEFAULT.facebookHandle || 'territorio.de.ninos_',
      googleMapsUrl: CONFIG_PARQUE_DEFAULT.googleMapsUrl || 'https://maps.google.com/?q=Estadio+Centenario+Armenia+Quindio',
      promoMiercolesActiva: CONFIG_PARQUE_DEFAULT.promoMiercolesActiva ?? true,
      promoMiercolesTitulo: CONFIG_PARQUE_DEFAULT.promoMiercolesTitulo || '¡Miércoles 2x1 en todas nuestras atracciones!',
      promoMiercolesDetalle: CONFIG_PARQUE_DEFAULT.promoMiercolesDetalle || '',
      porcentajeAnticipoAlquiler: CONFIG_PARQUE_DEFAULT.porcentajeAnticipoAlquiler ?? 50,
      politicasSeguridad: CONFIG_PARQUE_DEFAULT.politicasSeguridad
    };
  }
}
