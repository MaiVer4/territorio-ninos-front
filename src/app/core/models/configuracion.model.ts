export interface ConfiguracionParque {
  id?: number | string;
  nombreComercial: string;
  razonSocial: string;
  nit: string;
  direccion: string;
  telefono: string;
  ciudad: string;
  politicasSeguridad: string;
  anchoPapelMm: 58 | 80;
  mensajePie: string;
  tiempoGraciaGeneralSegundos: number;
  aplicaImpuesto?: boolean;
  porcentajeImpuesto?: number;
  nombreParque?: string;
  pieTicketLegal?: string;
  fechaActualizacion?: string;
  eslogan?: string;
  horarioAtencion?: string;
  instagramHandle?: string;
  facebookHandle?: string;
  googleMapsUrl?: string;
  promoMiercolesActiva?: boolean;
  promoMiercolesTitulo?: string;
  promoMiercolesDetalle?: string;
  porcentajeAnticipoAlquiler?: number;
}

export const CONFIG_PARQUE_DEFAULT: ConfiguracionParque = {
  nombreComercial: 'Territorio de Niños',
  razonSocial: 'Territorio de Niños S.A.S.',
  nit: '901.458.789-2',
  direccion: 'Frente al Estadio Centenario',
  telefono: '+57 318 822 3667',
  ciudad: 'Armenia, Quindío',
  politicasSeguridad:
    'Uso obligatorio de medias antideslizantes.\nProhibido el ingreso de alimentos y bebidas.\nEl parque no se hace responsable por objetos olvidados.',
  anchoPapelMm: 80,
  mensajePie: '¡Gracias por su visita a Territorio de Niños!',
  tiempoGraciaGeneralSegundos: 60,
  aplicaImpuesto: true,
  porcentajeImpuesto: 0,
  eslogan: 'Inflamos tu Diversión',
  horarioAtencion: 'Lunes a Domingo · 2:00 PM a 9:00 PM',
  instagramHandle: '@_territorio.de.ninos_',
  facebookHandle: 'territorio.de.ninos_',
  googleMapsUrl: 'https://maps.google.com/?q=Estadio+Centenario+Armenia+Quindio',
  promoMiercolesActiva: true,
  promoMiercolesTitulo: '¡Miércoles 2x1 en todas nuestras atracciones!',
  promoMiercolesDetalle:
    'Los miércoles te diviertes el doble en atracciones disponibles y disfrutas súper descuentos en todo nuestro Mall de Comidas. Aplica únicamente para consumo en punto físico. Sujeto a condiciones climáticas.',
  porcentajeAnticipoAlquiler: 50
};

