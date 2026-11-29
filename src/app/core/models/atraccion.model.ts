import { EstadoAtraccion, MetodoPagoPOS, TipoAtraccion } from './enums';
import { Menor } from './cliente.model';
import { EstadoTicket, EstadoVisualTicket, EventoReimpresionDTO, ReimpresionRequestDTO, Ticket, TiempoRestanteInfo, ValidacionOpticaQr } from './ticket.model';

export type { EstadoTicket, EstadoVisualTicket, EventoReimpresionDTO, ReimpresionRequestDTO, Ticket, TiempoRestanteInfo, ValidacionOpticaQr } from './ticket.model';

export interface Atraccion {
  id?: number | string;
  nombre: string;
  descripcion?: string;
  tarifaMinuto: number;
  estado?: EstadoAtraccion;
  tipo: TipoAtraccion;
  capacidadMaxima: number;
  duracionMinutosBase: number;
  toleranciaMinutos?: number;
  caidasLimite?: number;
  edadMinima?: number;
  edadMaxima?: number;
  fechaCreacion?: string;

  // Propiedades opcionales para renderizado visual en componentes UI
  color?: string;
  lightBg?: string;
  tag?: string;
  operarioAsignado?: string;
  ninosActivos?: number;
  imagenUrl?: string;

  // Alias de transición para compatibilidad con código existente
  precio?: number;
  maxCapacity?: number;
  duracion?: number;

  // Catálogo de venta y tarifas en tiempo real
  ocupacionActiva?: number;
  ocupacionActual?: number;
  aforoDisponible?: number;
  tieneCupo?: boolean;
  tieneOperarioAsignado?: boolean;
  reportesAbiertos?: number;
  /** ISO LocalDateTime del próximo ingreso estimado; null = cupo disponible ya. */
  horaProximoIngreso?: string | null;
  /** "AHORA", "HH:mm (aprox.)" o "PRÓXIMO TURNO". */
  ingresoTexto?: string | null;
  tarifasTiempo?: TarifaTiempoCatalogo[];
  tarifasEvento?: TarifaEventoCatalogo[];
}

export interface TarifaTiempoCatalogo {
  id: number;
  atraccionId?: number;
  nombreAtraccion?: string;
  duracionMinutos: number;
  precio: number;
  activo?: boolean;
  vigente?: boolean;
}

export interface TarifaEventoCatalogo {
  id: number;
  atraccionId?: number;
  nombreAtraccion?: string;
  intentos: number;
  precio: number;
  activo?: boolean;
  vigente?: boolean;
}

export interface AtraccionCatalogoVenta extends Atraccion {
  ocupacionActual?: number;
  aforoDisponible?: number;
  tieneCupo?: boolean;
  tieneOperarioAsignado?: boolean;
  tarifasTiempo?: TarifaTiempoCatalogo[];
  tarifasEvento?: TarifaEventoCatalogo[];
}

export interface ModalidadSeleccionada {
  id?: number;
  tarifaId?: number;
  tipo: TipoAtraccion;
  etiqueta: string; // Ej: '15 min', '30 min', '60 min', '3 caídas'
  valor: number;    // Minutos (15, 30, 60) o número de caídas (3, 5)
  precio: number;   // Precio calculado o de tarifa en COP
}

export interface SeleccionCatalogoPOS {
  atraccion: Atraccion;
  modalidad: ModalidadSeleccionada;
  cantidad?: number;
  menorAsignado?: Menor | null;
}

export type CartItemPOS = SeleccionCatalogoPOS;

export interface ResumenLiquidacionPOS {
  items: SeleccionCatalogoPOS[];
  totalBoletas?: number;
  subtotal: number;
  porcentajeIva: number;
  impuestos: number;
  granTotal: number;
  metodoPago: MetodoPagoPOS;
  montoRecibido: number;
  cambio: number;
  fecha?: Date;
}

export type EstadoEmisionFisica = EstadoTicket;

export type BoletaEmisionFisica = Ticket;

export interface OrdenEmisionFisica {
  idOrden: string;
  ventaId?: number | string;
  clienteNombre: string;
  clienteDocumento?: string;
  metodoPago: MetodoPagoPOS;
  subtotal?: number;
  descuento?: number;
  porcentajeIva?: number;
  impuestos?: number;
  granTotal: number;
  montoRecibido?: number;
  cambio?: number;
  totalBoletas: number;
  fechaEmision: Date;
  boletas: BoletaEmisionFisica[];
  estado: EstadoEmisionFisica;
}
