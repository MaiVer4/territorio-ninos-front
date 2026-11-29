export interface TarifaTiempoItem {
  id: number;
  duracionMinutos: number;
  precio: number;
  descripcion?: string;
}

export interface TarifaEventoItem {
  id: number;
  intentos: number;
  precio: number;
  descripcion?: string;
}

export interface CatalogoAtraccionOnline {
  id: number;
  nombre: string;
  descripcion: string;
  imagenUrl?: string | null;
  tipoAtraccion: 'TEMPORIZADA' | 'EVENTOS_CAIDAS' | string;
  tipo?: 'TEMPORIZADA' | 'EVENTOS_CAIDAS' | string;
  estado?: string;
  disponibleParaCompra?: boolean;
  cuposLibres: number;
  ocupacionActual?: number;
  capacidadMaxima: number;
  edadMinima: number;
  edadMaxima: number;
  tarifaMinuto?: number | null;
  duracionRecomendadaMinutos?: number | null;
  horaProximoIngreso?: string | null;
  ingresoTexto?: string | null;
  porcentajeImpuesto?: number | null;
  tarifasTiempo: TarifaTiempoItem[];
  tarifasEvento: TarifaEventoItem[];
}

export interface ItemCarritoOnline {
  id: string; // Identificador único local para reactividad en la cesta
  atraccionId: number;
  nombreAtraccion: string;
  tipoAtraccion: string;
  tipoTarifa: 'TIEMPO' | 'EVENTO';
  tarifaTiempoId?: number | null;
  tarifaEventoId?: number | null;
  duracionMinutos?: number | null;
  intentos?: number | null;
  precioUnitario: number;
  cantidad: number;
  subtotal: number;
  nombreMenor: string;
  edadMenor: number;
  documentoMenor?: string | null;
  horaIngresoEstimada?: string | null;
  ingresoTexto?: string | null;
}

export interface ItemCompraOnlineDTO {
  atraccionId: number;
  tipoTarifa?: string;
  tarifaTiempoId?: number | null;
  tarifaEventoId?: number | null;
  duracionMinutos?: number | null;
  cantidad: number;
  nombreMenor?: string;
  edadMenor?: number;
  menorNombre: string;
  menorEdad: number;
  documentoMenor?: string | null;
}

export interface CompraOnlineRequest {
  documento?: string;
  documentoAdulto?: string;
  nombres?: string;
  nombreAdulto?: string;
  apellidos?: string;
  telefono?: string;
  telefonoAdulto?: string | null;
  correo?: string;
  correoAdulto?: string | null;
  metodoPago: string;
  codigoReferenciaPago?: string | null;
  items: ItemCompraOnlineDTO[];
  website?: string | null; // Honeypot anti-spam
}

export interface TicketOnline {
  uuidCodigo: string;
  codigoCorto?: string;
  atraccionId?: number;
  atraccionNombre?: string;
  nombreAtraccion?: string;
  tipoAtraccion?: string;
  tipoTarifa: string;
  modalidadTexto?: string;
  duracionMinutos?: number | null;
  intentosTotales?: number | null;
  intentosRestantes?: number | null;
  menorNombre?: string;
  nombreMenor?: string;
  menorEdad?: number;
  edadMenor?: number;
  precioUnitario?: number;
  estadoTicket: string;
  fechaEmision: string;
  horaIngresoEstimada?: string | null;
  ingresoTexto?: string | null;
  qrData?: string;
}

export interface CompraOnlineResponse {
  ventaId: number;
  codigoOrden: string;
  fechaCompra?: string;
  fechaVenta?: string;
  montoTotal?: number;
  total?: number;
  subtotal: number;
  impuestos: number;
  metodoPago: string;
  canalVenta?: string;
  clienteNombre?: string;
  clienteNombreCompleto?: string;
  clienteDocumento: string;
  clienteCorreo?: string;
  boletas?: TicketOnline[];
  tickets?: TicketOnline[];
  estadoVenta?: 'PAGADO' | 'PENDIENTE' | 'ANULADO' | string;
  mensaje?: string;
}

export interface TiendaConfigPublica {
  nombreComercial: string;
  eslogan: string;
  direccion: string;
  ciudad: string;
  telefono: string;
  horarioAtencion: string;
  instagramHandle: string;
  facebookHandle: string;
  googleMapsUrl: string;
  promoMiercolesActiva: boolean;
  promoMiercolesTitulo: string;
  promoMiercolesDetalle: string;
  porcentajeAnticipoAlquiler: number;
  politicasSeguridad?: string;
}

export type CategoriaAlquiler =
  | 'CAMA_ELASTICA'
  | 'INFLABLE_PEQUENO'
  | 'INFLABLE_MEDIANO'
  | 'INFLABLE_GRANDE'
  | 'INFLABLE_GIGANTE'
  | 'MECANICO_RETO'
  | 'MODULAR'
  | 'ATRACCION_ESPECIAL';

export interface PaqueteAlquiler {
  id: number;
  codigo: string;
  nombre: string;
  categoria: CategoriaAlquiler;
  descripcion: string | null;
  imagenUrl: string | null;
  precio: number | null;
  bajoCotizacion: boolean;
  horasIncluidas: number;
  operariosIncluidos: number;
  incluyeTransporteArmenia: boolean;
  destacado: boolean;
  etiquetaEspecial: string | null;
  ordenVisual: number;
  activo: boolean;
}

export interface PaqueteAlquilerRequest {
  codigo?: string;
  nombre: string;
  categoria: CategoriaAlquiler;
  descripcion?: string | null;
  imagenUrl?: string | null;
  precio?: number | null;
  bajoCotizacion: boolean;
  horasIncluidas: number;
  operariosIncluidos: number;
  incluyeTransporteArmenia: boolean;
  destacado: boolean;
  etiquetaEspecial?: string | null;
  ordenVisual: number;
  activo: boolean;
}

export interface ItemReservaAlquilerRequest {
  paqueteId: number;
  cantidad: number;
}

export type ModalidadPagoAlquiler = 'TOTAL' | 'ANTICIPO' | 'POR_COTIZAR';
export type EstadoReservaAlquiler = 'PENDIENTE' | 'CONFIRMADA' | 'EN_EJECUCION' | 'FINALIZADA' | 'CANCELADA';

export interface ReservaAlquilerRequest {
  nombreCliente: string;
  documentoCliente: string;
  telefonoCliente: string;
  correoCliente: string;
  fechaEvento: string;
  horaInicio: string;
  horasAdicionales: number;
  municipio: string;
  direccionEvento: string;
  observaciones?: string | null;
  modalidadPago: ModalidadPagoAlquiler;
  metodoPago?: string | null;
  codigoReferenciaPago?: string | null;
  items: ItemReservaAlquilerRequest[];
  website?: string | null;
}

export interface ReservaAlquilerItem {
  id: number;
  paqueteId: number | null;
  nombrePaquete: string;
  cantidad: number;
  precioUnitario: number | null;
  subtotal: number;
  bajoCotizacion: boolean;
}

export interface ReservaAlquilerResponse {
  id: number;
  codigoReserva: string;
  nombreCliente: string;
  documentoCliente: string;
  telefonoCliente: string;
  correoCliente: string;
  fechaEvento: string;
  horaInicio: string;
  horasAdicionales: number;
  municipio: string;
  direccionEvento: string;
  observaciones?: string | null;
  modalidadPago: ModalidadPagoAlquiler;
  metodoPago?: string | null;
  codigoReferenciaPago?: string | null;
  porcentajeAnticipo: number;
  totalEstimado: number;
  montoPagado: number;
  saldoPendiente: number;
  requiereCotizacionTransporte: boolean;
  requiereCotizacionItems: boolean;
  estado: EstadoReservaAlquiler;
  notasAdmin?: string | null;
  fechaCreacion: string;
  items: ReservaAlquilerItem[];
}

export interface ReservaAlquilerAdminUpdate {
  estado?: EstadoReservaAlquiler;
  totalEstimado?: number;
  montoPagado?: number;
  notasAdmin?: string;
}
