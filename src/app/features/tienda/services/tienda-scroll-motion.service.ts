import { Injectable } from '@angular/core';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let scrollTriggerRegistered = false;

/**
 * Motor lazy de animaciones de scroll (MOTION 3) optimizado para móvil y desktop con GSAP ScrollTrigger.
 * Vive únicamente dentro del chunk perezoso de TiendaLandingComponent (0 kB añadidos al bundle inicial).
 */
@Injectable()
export class TiendaScrollMotionService {
  private mm: gsap.MatchMedia | null = null;

  constructor() {
    if (!scrollTriggerRegistered && !this.isUnsupportedEnvironment()) {
      gsap.registerPlugin(ScrollTrigger);
      ScrollTrigger.config({ ignoreMobileResize: true });
      scrollTriggerRegistered = true;
    }
  }

  init(container: HTMLElement): void {
    this.refresh(container);
  }

  refresh(container: HTMLElement): void {
    if (this.isUnsupportedEnvironment()) {
      return;
    }

    this.mm?.revert();
    this.mm = gsap.matchMedia();

    this.mm.add('(prefers-reduced-motion: no-preference)', () => {
      const vh = window.innerHeight || 800;

      // 1. Barra de progreso global ligada al recorrido vertical (móvil y desktop)
      const progressEl = container.querySelector<HTMLElement>('[data-motion-progress]');
      if (progressEl) {
        gsap.fromTo(
          progressEl,
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: container,
              start: 'top top',
              end: 'bottom bottom',
              scrub: 0.15
            }
          }
        );
      }

      // 2. Hero multicapa con scrub continuo
      const heroSection = container.querySelector<HTMLElement>('#boletos');
      if (heroSection) {
        const heroImg = heroSection.querySelector<HTMLElement>('[data-motion-hero-img]');
        const heroCopy = heroSection.querySelector<HTMLElement>('[data-motion-hero-copy]');
        const heroCard = heroSection.querySelector<HTMLElement>('[data-motion-hero-card]');
        const heroWave = heroSection.querySelector<HTMLElement>('[data-motion-hero-wave]');

        const heroScrub = {
          trigger: heroSection,
          start: 'top top',
          end: 'bottom top',
          scrub: 0.4
        };

        if (heroImg) {
          gsap.fromTo(
            heroImg,
            { yPercent: 0, scale: 1.05 },
            { yPercent: 18, scale: 1.18, ease: 'none', force3D: true, scrollTrigger: heroScrub }
          );
        }
        if (heroCopy) {
          gsap.to(heroCopy, {
            y: -36,
            opacity: 0.55,
            ease: 'none',
            force3D: true,
            scrollTrigger: heroScrub
          });
        }
        if (heroCard) {
          gsap.to(heroCard, {
            y: -18,
            ease: 'none',
            force3D: true,
            scrollTrigger: heroScrub
          });
        }
        if (heroWave) {
          gsap.to(heroWave, {
            scaleY: 1.32,
            transformOrigin: 'bottom center',
            ease: 'none',
            force3D: true,
            scrollTrigger: heroScrub
          });
        }
      }

      // 3. Banderines horizontales de feria con desplazamiento ligado al scroll
      const buntingEl = container.querySelector<HTMLElement>('[data-motion-bunting]');
      if (buntingEl) {
        gsap.fromTo(
          buntingEl,
          { xPercent: -4 },
          {
            xPercent: 4,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: buntingEl,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.5
            }
          }
        );
      }

      // 4. Encabezados de sección con revelado clip-path + elevación
      const headings = Array.from(container.querySelectorAll<HTMLElement>('[data-motion-heading]'));
      for (const heading of headings) {
        if (heading.getBoundingClientRect().top < vh * 0.9) {
          gsap.set(heading, { clearProps: 'transform,opacity,clipPath' });
          continue;
        }
        gsap.fromTo(
          heading,
          { y: 42, opacity: 0, clipPath: 'inset(0 0 28% 0)' },
          {
            y: 0,
            opacity: 1,
            clipPath: 'inset(0 0 0% 0)',
            duration: 0.68,
            ease: 'expo.out',
            force3D: true,
            clearProps: 'transform,opacity,clipPath',
            scrollTrigger: {
              trigger: heading,
              start: 'top 90%',
              once: true,
              fastScrollEnd: true
            }
          }
        );
      }

      // 5. Tarjetas de atracciones y alquiler con entrada inclinada alterna y clearProps
      const cards = Array.from(container.querySelectorAll<HTMLElement>('[data-motion-card]'));
      cards.forEach((card, idx) => {
        if (card.getBoundingClientRect().top < vh * 0.92) {
          gsap.set(card, { clearProps: 'transform,opacity' });
          return;
        }
        const dir = idx % 2 === 0 ? -1 : 1;
        gsap.fromTo(
          card,
          { y: 68, x: dir * 16, scale: 0.9, rotate: dir * 1.6, opacity: 0 },
          {
            y: 0,
            x: 0,
            scale: 1,
            rotate: 0,
            opacity: 1,
            duration: 0.72,
            ease: 'back.out(1.2)',
            force3D: true,
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              once: true,
              fastScrollEnd: true
            }
          }
        );
      });

      // 6. Parallax continuo en fotografías dentro de tarjetas (scrub al deslizar con el pulgar)
      const photos = Array.from(container.querySelectorAll<HTMLElement>('[data-motion-photo]'));
      for (const photo of photos) {
        const frame = photo.parentElement || photo;
        gsap.fromTo(
          photo,
          { yPercent: -8, scale: 1.14 },
          {
            yPercent: 8,
            scale: 1.14,
            ease: 'none',
            force3D: true,
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.45
            }
          }
        );
      }

      // 7. Stickers de beneficios en Alquiler para Fiestas con cascada elástica
      const stickers = Array.from(container.querySelectorAll<HTMLElement>('[data-motion-sticker]'));
      if (stickers.length > 0) {
        const firstSticker = stickers[0];
        if (firstSticker.getBoundingClientRect().top < vh * 0.92) {
          gsap.set(stickers, { clearProps: 'transform,opacity' });
        } else {
          gsap.fromTo(
            stickers,
            { x: -36, scale: 0.9, opacity: 0 },
            {
              x: 0,
              scale: 1,
              opacity: 1,
              duration: 0.56,
              stagger: 0.11,
              ease: 'back.out(1.35)',
              force3D: true,
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: firstSticker,
                start: 'top 90%',
                once: true,
                fastScrollEnd: true
              }
            }
          );
        }
      }

      // 8. Afiche Miércoles 2x1 + rotación scrub del póster
      const poster = container.querySelector<HTMLElement>('[data-motion-poster]');
      if (poster) {
        if (poster.getBoundingClientRect().top < vh * 0.9) {
          gsap.set(poster, { clearProps: 'transform,opacity' });
        } else {
          gsap.fromTo(
            poster,
            { y: 60, rotate: -2.2, scale: 0.92, opacity: 0 },
            {
              y: 0,
              rotate: 0,
              scale: 1,
              opacity: 1,
              duration: 0.78,
              ease: 'expo.out',
              force3D: true,
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: poster,
                start: 'top 90%',
                once: true,
                fastScrollEnd: true
              }
            }
          );
        }

        const posterImg = poster.querySelector<HTMLElement>('[data-motion-poster-img]');
        if (posterImg) {
          gsap.fromTo(
            posterImg,
            { y: -16, rotate: -2.8 },
            {
              y: 16,
              rotate: 2.8,
              ease: 'none',
              force3D: true,
              scrollTrigger: {
                trigger: poster,
                start: 'top bottom',
                end: 'bottom top',
                scrub: 0.5
              }
            }
          );
        }
      }

      // 9. Filas de preguntas frecuentes en entrada secuencial
      const faqs = Array.from(container.querySelectorAll<HTMLElement>('[data-motion-faq]'));
      if (faqs.length > 0) {
        const firstFaq = faqs[0];
        if (firstFaq.getBoundingClientRect().top < vh * 0.92) {
          gsap.set(faqs, { clearProps: 'transform,opacity' });
        } else {
          gsap.fromTo(
            faqs,
            { x: 24, opacity: 0 },
            {
              x: 0,
              opacity: 1,
              duration: 0.46,
              stagger: 0.06,
              ease: 'expo.out',
              force3D: true,
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: firstFaq,
                start: 'top 92%',
                once: true,
                fastScrollEnd: true
              }
            }
          );
        }
      }

      // 10. Tarjeta de Ubicación y rebote único en el icono del pin
      const locationBox = container.querySelector<HTMLElement>('[data-motion-location]');
      if (locationBox) {
        const pin = locationBox.querySelector<HTMLElement>('[data-motion-pin]');
        if (locationBox.getBoundingClientRect().top < vh * 0.92) {
          gsap.set(locationBox, { clearProps: 'transform,opacity' });
          if (pin) gsap.set(pin, { clearProps: 'transform,opacity' });
        } else {
          gsap.fromTo(
            locationBox,
            { y: 44, scale: 0.94, opacity: 0 },
            {
              y: 0,
              scale: 1,
              opacity: 1,
              duration: 0.64,
              ease: 'expo.out',
              force3D: true,
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: locationBox,
                start: 'top 92%',
                once: true,
                fastScrollEnd: true
              }
            }
          );
          if (pin) {
            gsap.fromTo(
              pin,
              { y: -16, scale: 0.7 },
              {
                y: 0,
                scale: 1,
                duration: 0.58,
                delay: 0.16,
                ease: 'back.out(2.0)',
                force3D: true,
                clearProps: 'transform',
                scrollTrigger: {
                  trigger: locationBox,
                  start: 'top 92%',
                  once: true,
                  fastScrollEnd: true
                }
              }
            );
          }
        }
      }
    }, container);

    ScrollTrigger.refresh();
  }

  destroy(): void {
    this.mm?.revert();
    this.mm = null;
  }

  private isUnsupportedEnvironment(): boolean {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return true;
    }
    if (typeof window.matchMedia !== 'function') {
      return true;
    }
    return typeof navigator !== 'undefined' && /jsdom/i.test(navigator.userAgent);
  }
}
