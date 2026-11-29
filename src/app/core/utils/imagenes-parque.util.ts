export interface ImagenParqueOption {
  url: string;
  label: string;
  categoria: string;
}

export const GALERIA_IMAGENES_PARQUE: ImagenParqueOption[] = [
  { url: '/images/piscina-pelotas.webp', label: 'Piscina de Pelotas Modular', categoria: 'Parque / Alquiler' },
  { url: '/images/toro-mecanico.webp', label: 'Toro Mecánico', categoria: 'Mecánico / Reto' },
  { url: '/images/escalador.webp', label: 'Escalador Superclimb', categoria: 'Mecánico / Reto' },
  { url: '/images/palo-loco.webp', label: 'Palo Loco', categoria: 'Mecánico / Reto' },
  { url: '/images/jumping.webp', label: 'Jumping (Bungee Trampolín)', categoria: 'Atracción Especial' },
  { url: '/images/rueda-chicago.webp', label: 'Rueda de Chicago', categoria: 'Atracción Especial' },
  { url: '/images/carrusel.webp', label: 'Carrusel Infantil', categoria: 'Atracción Especial' },
  { url: '/images/botes-acuaticos.webp', label: 'Botes Acuáticos', categoria: 'Atracción Especial' },
  { url: '/images/arenero.webp', label: 'Arenero Infantil', categoria: 'Atracción Especial' },
  { url: '/images/simulador-3d.webp', label: 'Simulador 3D', categoria: 'Atracción Especial' },
  { url: '/images/cama-elastica.webp', label: 'Cama Elástica', categoria: 'Parque / Alquiler' },
  { url: '/images/castillo-mickey-mago.webp', label: 'Castillo Mickey Mago', categoria: 'Inflable Pequeño' },
  { url: '/images/inflable-mario-bros.webp', label: 'Inflable Mario Bros', categoria: 'Inflable Mediano' },
  { url: '/images/inflable-mico.webp', label: 'Inflable Mico', categoria: 'Inflable Mediano' },
  { url: '/images/inflable-looney-tunes.webp', label: 'Inflable Looney Tunes', categoria: 'Inflable Grande' },
  { url: '/images/inflable-rey-leon.webp', label: 'Inflable Rey León', categoria: 'Inflable Grande' },
  { url: '/images/inflable-ponny.webp', label: 'Inflable Ponny', categoria: 'Inflable Grande' },
  { url: '/images/inflable-gigante-acuatico.webp', label: 'Inflable Gigante Acuático', categoria: 'Inflable Gigante' },
  { url: '/images/promo-miercoles-2x1.webp', label: 'Banner Miércoles 2x1', categoria: 'Promoción' }
];

export const MUNICIPIOS_QUINDIO: string[] = [
  'Armenia',
  'Calarcá',
  'Circasia',
  'Montenegro',
  'La Tebaida',
  'Salento',
  'Quimbaya',
  'Filandia',
  'Génova',
  'Pijao',
  'Buenavista',
  'Córdoba'
];

const MAPA_IMAGENES_POR_CLAVE: { keywords: string[]; url: string }[] = [
  { keywords: ['piscina', 'pelota'], url: '/images/piscina-pelotas.webp' },
  { keywords: ['piscina', 'arena'], url: '/images/arenero.webp' },
  { keywords: ['arenero'], url: '/images/arenero.webp' },
  { keywords: ['arena'], url: '/images/arenero.webp' },
  { keywords: ['pelota'], url: '/images/piscina-pelotas.webp' },
  { keywords: ['toro', 'mecanico'], url: '/images/toro-mecanico.webp' },
  { keywords: ['toro'], url: '/images/toro-mecanico.webp' },
  { keywords: ['escalador'], url: '/images/escalador.webp' },
  { keywords: ['superclimb'], url: '/images/escalador.webp' },
  { keywords: ['palo', 'loco'], url: '/images/palo-loco.webp' },
  { keywords: ['jumping'], url: '/images/jumping.webp' },
  { keywords: ['bungee'], url: '/images/jumping.webp' },
  { keywords: ['rueda', 'chicago'], url: '/images/rueda-chicago.webp' },
  { keywords: ['rueda'], url: '/images/rueda-chicago.webp' },
  { keywords: ['carrusel'], url: '/images/carrusel.webp' },
  { keywords: ['bote'], url: '/images/botes-acuaticos.webp' },
  { keywords: ['simulador'], url: '/images/simulador-3d.webp' },
  { keywords: ['cama', 'elastica'], url: '/images/cama-elastica.webp' },
  { keywords: ['trampolin'], url: '/images/cama-elastica.webp' },
  { keywords: ['mickey', 'mago'], url: '/images/castillo-mickey-mago.webp' },
  { keywords: ['mickey'], url: '/images/castillo-mickey-mago.webp' },
  { keywords: ['castillo'], url: '/images/castillo-mickey-mago.webp' },
  { keywords: ['mario'], url: '/images/inflable-mario-bros.webp' },
  { keywords: ['mico'], url: '/images/inflable-mico.webp' },
  { keywords: ['gorila'], url: '/images/inflable-mico.webp' },
  { keywords: ['looney'], url: '/images/inflable-looney-tunes.webp' },
  { keywords: ['rey', 'leon'], url: '/images/inflable-rey-leon.webp' },
  { keywords: ['ponny'], url: '/images/inflable-ponny.webp' },
  { keywords: ['pony'], url: '/images/inflable-ponny.webp' },
  { keywords: ['acuatico', 'gigante'], url: '/images/inflable-gigante-acuatico.webp' },
  { keywords: ['acuatico'], url: '/images/inflable-gigante-acuatico.webp' }
];

export function resolverImagenAtraccion(nombre: string | null | undefined, imagenUrl?: string | null): string | null {
  if (imagenUrl && imagenUrl.trim().length > 0) {
    return imagenUrl.trim();
  }
  if (!nombre) return null;
  const normalizado = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  for (const entrada of MAPA_IMAGENES_POR_CLAVE) {
    if (entrada.keywords.every((kw) => normalizado.includes(kw))) {
      return entrada.url;
    }
  }
  if (normalizado.includes('inflable')) {
    return '/images/inflable-gigante-acuatico.webp';
  }
  return null;
}
