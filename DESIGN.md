# Territorio de Niños — Dirección de Diseño (`DESIGN.md`)

> **Design Read:** Tienda y taquilla pública de parque infantil al aire libre para familias y padres en Armenia, Quindío, en lenguaje visual de **Boletería de Carnaval Tropical y Sticker-Book Táctil**.  
> **Dial:** `ENERGY 3 / RHYTHM 3 / MOTION 2`

---

## 1. Identidad y Carácter de Marca
- **Producto real:** Parque de atracciones infantil al aire libre frente al Estadio Centenario (Armenia, Quindío) con venta online de boletas QR y alquiler de inflables/atracciones para fiestas.
- **Motivo de identidad (*Identity Motif*):** **Boleto Troquelado & Sticker Táctil**.
  - Las tarjetas principales de boletas y paquetes usan bordes definidos (`2px solid #102542`), sombra sólida desplazada (`0 6px 0 #102542`), cintas de color por atracción y divisores con muescas semicirculares simulando un talonario físico de parque.
  - Los botones de acción primaria usan `.tdn-btn-tactile` con sombra dura de juguete (`0 4px 0 #102542`) que se comprime físicamente al presionar (`translateY(3px)`).
  - Separadores orgánicos (ondas y banderines de feria) conectan las secciones en lugar de bloques rectangulares planos.

## 2. Paleta de Color Calibrada (WCAG AA Verificada ≥ 4.5:1)
Limitada a 3 colores de marca + 1 acento + papel/tinta neutros cálidos:
- **Papel del parque:** `#FFF9EE` (Crema Sol), `#F5ECDA` (Arena Suave), `#FFFFFF` (Blanco Boleto).
- **Tinta principal:** `#102542` (Azul Nocturno Profundo — `14.68:1` sobre `#FFF9EE`) y `#435773` (Tinta Secundaria — `7.03:1` sobre `#FFF9EE`).
- **Primario CTA (Fiesta Coral):** `#C9381E` con texto `#FFFFFF` (`5.16:1`), hover `#A82B14` (`6.95:1`), texto coral sobre crema `#B83118` (`5.74:1`).
- **Secundario (Azul Feria):** `#0F4C97` con texto `#FFFFFF` (`8.40:1`), fondo profundo `#0C3A75` (`11.18:1`), tinte `#E6F0FF` y texto claro `#CBE0FF` sobre `#0C3A75` (`8.33:1`).
- **Acento (Amarillo Sol):** `#FFD23F` con tinta `#102542` (`10.65:1`), hover `#F5BE18` (`8.98:1`).
- **Estados:** Éxito/Aforo `#0E7A56` (`5.33:1` con blanco) y `#0B6647` sobre `#E3F6EE` (`6.22:1`); Alerta `#8A4B00` sobre `#FFF3D1` (`6.15:1`); Error `#B91C1C` sobre `#FEF2F2` (`5.91:1`); Acento secundario de tarjeta `#9E1B5E` (`7.58:1` con blanco).

## 3. Tipografía (2 Familias)
- **Display (`font-display`):** `'Fredoka'` (`600`, `700`) — Formas redondeadas, cálidas y lúdicas propias de señalética de parque infantil.
- **Cuerpo e Interfaz (`font-sans`):** `'Plus Jakarta Sans'` (`400`..`800`) — Alta legibilidad en precios, formularios y datos de menores, siempre con `font-variant-numeric: tabular-nums` en montos y cupos.
- **Inputs móviles:** Mínimo `16px` (`text-base sm:text-sm`) para prevenir zoom involuntario en iOS Safari.

## 4. Ritmo y Movimiento (`RHYTHM 3 / MOTION 2`)
- **Ritmo variado:** Hero solar asimétrico con Boleto Express integrado → Vitrina asimétrica de atracciones (primera tarjeta horizontal destacada + boletos troquelados) → Mundo Fiestas sobre Cielo Suave con talonario flotante → Afiche de Feria Miércoles 2×1 → Acordeón editorial de preguntas → Tarjeta de ubicación → Footer con onda.
- **Movimiento (`MOTION 2`):** Todas las animaciones de desplazamiento/escala viven dentro de `@media (prefers-reduced-motion: no-preference)`, son finitas (< 600ms, cero bucles infinitos > 5s) y guían la atención: presión física táctil en `.tdn-btn-tactile`, revelación escalonada `.tdn-reveal` al entrar en viewport y micro-rebote `.tdn-pop` al actualizar cantidades.

## 5. Registro de Decisiones (`R-31`)
- **Color cálido `#FFF9EE` y tinta `#102542`:** Evoca luz diurna de parque al aire libre con contraste máximo frente al gris SaaS estándar.
- **Bordes `2px solid #102542` y muescas de boleto:** Convierte cada tarjeta en un boleto físico coleccionable único de Territorio de Niños.
- **Dos fuentes (`Fredoka` + `Plus Jakarta Sans`):** Contraste claro entre voz festiva de parque y precisión numérica en precios/formularios.
- **Eliminación de sección 1-2-3 y configurador duplicado:** Evita fricción cognitiva y plantillas IA repetitivas; el cliente compra directo en el hero o en la vitrina.
- **Onda y banderines SVG propios:** Sustituyen divisores rectangulares monótonos por señalética física de feria infantil.
