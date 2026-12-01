import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { OrdenEmisionFisica, ResumenLiquidacionPOS } from '../models/atraccion.model';
import { Menor } from '../models/cliente.model';
import { ContextoVentaTicket, EstadoTicket, Ticket, VentaResponseDTO } from '../models/ticket.model';
import { PrintService } from './print.service';

@Injectable({
  providedIn: 'root'
})
export class ColaEmisionService {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly printService = inject(PrintService, { optional: true });
  private readonly apiUrl = `${environment.apiUrl}/ventas`;
  private secuenciaOrden = 0;

  readonly ordenes = signal<OrdenEmisionFisica[]>([]);
  readonly ordenReciente = signal<OrdenEmisionFisica | null>(null);

  /**
   * Lista reactiva de boletas individuales generadas en la venta más reciente (HU-19.09 / SCRUM-368).
   */
  readonly boletasGeneradas = signal<Ticket[]>([]);

  /**
   * Historial acumulado de boletas generadas durante el turno activo.
   */
  readonly historialTicketsTurno = signal<Ticket[]>([]);

  readonly totalBoletasGeneradas = computed(() => {
    return this.boletasGeneradas().length;
  });

  readonly cantidadBoletasTurno = computed(() => {
    return this.historialTicketsTurno().length;
  });

  readonly boletasGeneradasPendientes = computed(() => {
    return this.boletasGeneradas().filter(b => b.estado === 'PENDIENTE' || b.estado === 'GENERADO');
  });

  readonly ordenesPendientes = computed(() => {
    return this.ordenes().filter(o => o.estado === 'PENDIENTE');
  });

  readonly cantidadOrdenesPendientes = computed(() => {
    return this.ordenesPendientes().length;
  });

  readonly totalBoletasPendientes = computed(() => {
    return this.ordenesPendientes().reduce((acc, o) => {
      return acc + o.boletas.filter(b => b.estado === 'PENDIENTE').length;
    }, 0);
  });

  /**
   * Última boleta emitida en el turno activo (HU-22.07 / SCRUM-383).
   */
  readonly ultimaBoletaEmitida = computed<Ticket | null>(() => {
    return this.historialTicketsTurno()[0] ?? this.boletasGeneradas()[0] ?? null;
  });

  /**
   * Genera un identificador universal único (UUID v4) para cada ticket.
   * Utiliza la API nativa crypto.randomUUID() cuando está disponible,
   * con algoritmo pseudoaleatorio RFC 4122 v4 como respaldo.
   */
  generarUuidTicket(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      try {
        return crypto.randomUUID();
      } catch {
        // Fallback en caso de entorno sin contexto seguro
      }
    }

    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * Mapea en el estado de la aplicación la lista de boletas generadas tras recibir la respuesta de venta (HU-19.09 / SCRUM-368).
   * Acepta tanto DTOs del backend (`VentaResponseDTO`) como el resumen de cálculo POS (`ResumenLiquidacionPOS`).
   * Vincula el código UUID del ticket como carga útil del QR (HU-20.06 / Notion: CA-04).
   */
  mapearBoletasDesdeRespuestaVenta(
    origen: ResumenLiquidacionPOS | VentaResponseDTO,
    contexto?: ContextoVentaTicket,
    actualizarEstado = true
  ): Ticket[] {
    const timestamp = Date.now();
    const boletasMapeadas: Ticket[] = [];

    const origenDTO = origen as VentaResponseDTO;
    const listaDTO = origenDTO.boletas || origenDTO.tickets;

    if (Array.isArray(listaDTO) && listaDTO.length > 0) {
      listaDTO.forEach((item, index) => {
        const atraccionId = item.atraccionId ?? 0;
        const uuid = item.uuid?.trim() || item.uuidCodigo?.trim() || this.generarUuidTicket();
        const prefijoUuid = uuid.split('-')[0].toUpperCase();
        const codigoBoleta =
          item.codigoBoleta?.trim() ||
          `TDN-${atraccionId}-${prefijoUuid}-${String(index + 1).padStart(3, '0')}`;
        const codigoQr = item.codigoQr?.trim() || uuid;

        const ticket: Ticket = {
          id: item.id ?? item.idTicket,
          idTicket: item.idTicket ?? item.id,
          uuid,
          idVenta: origenDTO.idVenta ?? contexto?.idVenta,
          idOrden: item.idOrden ?? origenDTO.idOrden ?? contexto?.idOrden,
          codigoBoleta,
          codigoQr,
          atraccionId,
          atraccionNombre: item.atraccionNombre || 'Atracción',
          tipoAtraccion: item.tipoAtraccion,
          modalidadEtiqueta: item.modalidadEtiqueta || 'Estándar',
          duracionMinutos: item.duracionMinutos,
          caidasPermitidas: item.caidasPermitidas,
          menorId: item.menorId,
          menorNombre: item.menorNombre?.trim() || 'Sin menor asignado',
          menorEdad: item.menorEdad,
          clienteId: item.clienteId ?? origenDTO.clienteId ?? contexto?.clienteId,
          clienteNombre:
            item.clienteNombre?.trim() ||
            origenDTO.clienteNombre?.trim() ||
            contexto?.clienteNombre?.trim() ||
            'Cliente de Mostrador',
          clienteDocumento:
            item.clienteDocumento?.trim() ||
            origenDTO.clienteDocumento?.trim() ||
            contexto?.clienteDocumento?.trim(),
          precioUnitario: item.precioUnitario ?? 0,
          metodoPago: item.metodoPago ?? origenDTO.metodoPago ?? contexto?.metodoPago,
          fechaEmision: item.fechaEmision ?? origenDTO.fecha ?? contexto?.fechaEmision ?? new Date(),
          estado: (item.estado || item.estadoTicket || item.estadoActual || 'GENERADO') as EstadoTicket,
          observaciones: item.observaciones,
          horaIngresoEstimada: item.horaIngresoEstimada ?? null,
          ingresoTexto: item.ingresoTexto?.trim() || 'AHORA'
        };

        boletasMapeadas.push(ticket);
      });
    } else {
      const resumenPOS = origen as ResumenLiquidacionPOS;
      let contadorBoleta = 1;

      for (const item of resumenPOS.items || []) {
        const cantidad = Math.max(1, item.cantidad ?? 1);
        const menorNombre = item.menorAsignado?.nombreCompleto?.trim() || 'Sin menor asignado';
        const atraccionId = item.atraccion.id ?? 0;
        const esEvento = item.atraccion.tipo === 'EVENTOS_CAIDAS';
        const tarifaId = item.modalidad.tarifaId ?? item.modalidad.id;

        for (let i = 0; i < cantidad; i++) {
          const uuid = this.generarUuidTicket();
          const prefijoUuid = uuid.split('-')[0].toUpperCase();
          const codigoBoleta = `TDN-${atraccionId}-${prefijoUuid}-${String(contadorBoleta).padStart(3, '0')}`;
          // Carga útil óptica con UUID v4 (HU-20.06 / Notion: CA-04)
          const codigoQr = uuid;
          contadorBoleta++;

          const ticket: Ticket = {
            tarifaTiempoId: !esEvento ? tarifaId : undefined,
            tarifaEventoId: esEvento ? tarifaId : undefined,
            uuid,
            idOrden: contexto?.idOrden,
            idVenta: contexto?.idVenta,
            codigoBoleta,
            codigoQr,
            atraccionId,
            atraccionNombre: item.atraccion.nombre,
            tipoAtraccion: item.atraccion.tipo,
            modalidadEtiqueta: item.modalidad.etiqueta,
            duracionMinutos: item.atraccion.tipo === 'TEMPORIZADA' ? item.modalidad.valor : undefined,
            caidasPermitidas: item.atraccion.tipo === 'EVENTOS_CAIDAS' ? item.modalidad.valor : undefined,
            menorId: item.menorAsignado?.idMenor ?? (item.menorAsignado as (Menor & { id?: number }) | null | undefined)?.id,
            menorNombre,
            menorEdad: item.menorAsignado?.edad,
            clienteId: contexto?.clienteId,
            clienteNombre: contexto?.clienteNombre?.trim() || 'Cliente de Mostrador',
            clienteDocumento: contexto?.clienteDocumento?.trim(),
            precioUnitario: item.modalidad.precio,
            metodoPago: resumenPOS.metodoPago ?? contexto?.metodoPago,
            fechaEmision: contexto?.fechaEmision ?? new Date(),
            estado: 'PENDIENTE',
            horaIngresoEstimada: item.atraccion.horaProximoIngreso ?? null,
            ingresoTexto: item.atraccion.ingresoTexto?.trim() || 'AHORA'
          };

          boletasMapeadas.push(ticket);
        }
      }
    }

    if (actualizarEstado) {
      this.boletasGeneradas.set(boletasMapeadas);
      this.historialTicketsTurno.update(prev => [...boletasMapeadas, ...prev]);
    }

    return boletasMapeadas;
  }

  /**
   * Construye una orden física con sus boletas sin mutar aún la cola visible ni el historial.
   */
  construirOrdenFisica(
    resumen: ResumenLiquidacionPOS,
    clienteInfo?: string | ContextoVentaTicket
  ): OrdenEmisionFisica {
    const timestamp = Date.now();
    const contexto: ContextoVentaTicket =
      typeof clienteInfo === 'string'
        ? { clienteNombre: clienteInfo }
        : { ...(clienteInfo || {}) };

    const idOrden = contexto.idOrden || `ORD-${timestamp}-${++this.secuenciaOrden}`;
    contexto.idOrden = idOrden;
    if (!contexto.metodoPago) {
      contexto.metodoPago = resumen.metodoPago;
    }

    const boletas = this.mapearBoletasDesdeRespuestaVenta(resumen, contexto, false);

    return {
      idOrden,
      clienteNombre: contexto.clienteNombre?.trim() || 'Cliente de Mostrador',
      clienteDocumento: contexto.clienteDocumento?.trim() || undefined,
      metodoPago: resumen.metodoPago,
      subtotal: resumen.subtotal,
      porcentajeIva: resumen.porcentajeIva,
      impuestos: resumen.impuestos,
      granTotal: resumen.granTotal,
      montoRecibido: resumen.montoRecibido ?? resumen.granTotal,
      cambio: resumen.cambio ?? 0,
      totalBoletas: boletas.length,
      fechaEmision: new Date(),
      boletas,
      estado: 'PENDIENTE'
    };
  }

  /**
   * Registra en el estado reactivo (cola pendiente, boletas generadas e historial) una orden confirmada.
   */
  registrarOrdenEnCola(orden: OrdenEmisionFisica): void {
    this.boletasGeneradas.set(orden.boletas);
    this.historialTicketsTurno.update(prev => [...orden.boletas, ...prev]);
    this.ordenes.update(lista => [orden, ...lista]);
    this.ordenReciente.set(orden);
  }

  /**
   * Desglosa los ítems del resumen de liquidación en boletas físicas individuales,
   * actualizando el estado de boletas generadas y encolando la orden para emisión física.
   */
  encolarVenta(
    resumen: ResumenLiquidacionPOS,
    clienteInfo?: string | ContextoVentaTicket
  ): OrdenEmisionFisica {
    const nuevaOrden = this.construirOrdenFisica(resumen, clienteInfo);
    this.registrarOrdenEnCola(nuevaOrden);
    return nuevaOrden;
  }

  /**
   * Sincroniza la orden de venta con el backend (`VentaProcesarRequestDTO`) sin suscripción lateral.
   */
  sincronizarVentaBackend(
    orden: OrdenEmisionFisica,
    clienteId?: number,
    clienteDocumento?: string,
    montoRecibido?: number
  ): Observable<VentaResponseDTO | null> {
    if (!this.http) return of(null);

    const items = orden.boletas.map(b => {
      const esEvento = b.tipoAtraccion === 'EVENTOS_CAIDAS';
      const tarifaTiempoId = !esEvento ? (b.tarifaTiempoId ?? (b.idTicket ? Number(b.idTicket) : undefined)) : undefined;
      const tarifaEventoId = esEvento ? (b.tarifaEventoId ?? (b.idTicket ? Number(b.idTicket) : undefined)) : undefined;
      return {
        atraccionId: Number(b.atraccionId),
        tipoTarifa: esEvento ? 'EVENTO' : 'TIEMPO',
        modalidad: b.modalidadEtiqueta || 'Estándar',
        precioUnitario: b.precioUnitario ?? 0,
        cantidad: 1,
        subtotal: b.precioUnitario ?? 0,
        menorId: b.menorId ?? undefined,
        menorNombre: b.menorNombre,
        menorEdad: b.menorEdad,
        uuid: b.uuid,
        codigoBoleta: b.codigoBoleta,
        tarifaTiempoId,
        tarifaEventoId
      };
    });

    const clienteIdFinal = clienteId ?? orden.boletas[0]?.clienteId ?? 0;

    return this.http
      .post<VentaResponseDTO>(this.apiUrl, {
        idOrden: orden.idOrden,
        clienteId: clienteIdFinal,
        clienteDocumento,
        clienteNombre: orden.clienteNombre,
        metodoPago: orden.metodoPago,
        montoRecibido: montoRecibido ?? orden.montoRecibido ?? orden.granTotal,
        descuento: 0,
        granTotal: orden.granTotal,
        items
      })
      .pipe(
        tap(res => {
          if (res) {
            this.reconciliarOrdenConBackend(orden.idOrden, res);
          }
        })
      );
  }

  reconciliarOrdenConBackend(idOrden: string, res: VentaResponseDTO): void {
    this.sincronizarRespuestaDesdeBackend(idOrden, res);
  }

  private sincronizarRespuestaDesdeBackend(idOrden: string, res: VentaResponseDTO): void {
    const boletasServidor = res?.boletas || res?.tickets;
    const tieneBoletas = Array.isArray(boletasServidor) && boletasServidor.length > 0;
    const ventaIdSrv = res?.idVenta ?? res?.ventaId ?? res?.id;

    const porUuid = new Map<string, NonNullable<typeof boletasServidor>[number]>();
    if (tieneBoletas) {
      for (const srv of boletasServidor) {
        const key = srv.uuid || (srv as { uuidCodigo?: string }).uuidCodigo;
        if (key) {
          porUuid.set(key, srv);
        }
      }
    }

    const reconciliar = (lista: Ticket[]): Ticket[] => {
      if (!tieneBoletas) return lista;
      // Contador independiente por orden para evitar desfase cuando historialTicketsTurno recibe nuevas ventas al inicio
      let indiceEnOrden = 0;

      return lista.map(b => {
        if (b.idOrden !== idOrden) return b;
        const srv = (b.uuid ? porUuid.get(b.uuid) : undefined) ?? boletasServidor[indiceEnOrden];
        indiceEnOrden++;
        if (!srv) return b;
        const srvUuid =
          srv.uuid || (srv as { uuidCodigo?: string }).uuidCodigo || (typeof srv.id === 'string' ? srv.id : undefined);
        const tieneHoraSrv = Object.prototype.hasOwnProperty.call(srv, 'horaIngresoEstimada');
        const tieneTextoSrv = Object.prototype.hasOwnProperty.call(srv, 'ingresoTexto');
        const horaIngresoEstimada = tieneHoraSrv
          ? (srv.horaIngresoEstimada ?? null)
          : (b.horaIngresoEstimada ?? null);
        const ingresoTexto =
          tieneTextoSrv && srv.ingresoTexto?.trim()
            ? srv.ingresoTexto.trim()
            : tieneHoraSrv && !srv.horaIngresoEstimada
              ? 'AHORA'
              : b.ingresoTexto || 'AHORA';

        const estadoSrv = srv.estado || srv.estadoTicket || srv.estadoActual;

        return {
          ...b,
          id: srv.id ?? srv.idTicket ?? b.id,
          idTicket: srv.idTicket ?? srv.id ?? b.idTicket,
          idVenta: ventaIdSrv ?? b.idVenta,
          uuid: srvUuid || b.uuid,
          uuidCodigo: srvUuid || b.uuidCodigo,
          codigoQr: srv.codigoQr || srvUuid || b.codigoQr,
          codigoBoleta: srv.codigoBoleta || b.codigoBoleta,
          estado: (estadoSrv as EstadoTicket) || b.estado,
          clienteDocumento: res.clienteDocumento || b.clienteDocumento,
          menorNombre: srv.menorNombre?.trim() || b.menorNombre,
          horaIngresoEstimada,
          ingresoTexto
        };
      });
    };

    const actualizarOrden = (o: OrdenEmisionFisica): OrdenEmisionFisica => {
      if (o.idOrden !== idOrden) return o;
      const fechaSrv = res.fechaVenta ?? res.fecha;
      const fechaParseada = fechaSrv ? new Date(fechaSrv) : null;
      const fechaEmision =
        fechaParseada && !Number.isNaN(fechaParseada.getTime())
          ? fechaParseada
          : o.fechaEmision;

      let porcentajeIva = o.porcentajeIva;
      if (res.impuestos !== undefined && res.impuestos !== null) {
        const impuestosNum = Number(res.impuestos);
        if (impuestosNum <= 0) {
          porcentajeIva = 0;
        } else if (res.subtotal && Number(res.subtotal) > 0) {
          const pctConfig = this.printService?.configParque()?.porcentajeImpuesto;
          porcentajeIva =
            pctConfig !== undefined && pctConfig !== null && Number(pctConfig) > 0
              ? Number(pctConfig)
              : Math.round((impuestosNum / Number(res.subtotal)) * 10000) / 100;
        }
      }

      return {
        ...o,
        ventaId: ventaIdSrv ?? o.ventaId,
        clienteDocumento: res.clienteDocumento || o.clienteDocumento,
        subtotal: res.subtotal ?? o.subtotal,
        descuento: res.descuento ?? o.descuento,
        porcentajeIva,
        impuestos: res.impuestos ?? o.impuestos,
        granTotal: res.montoTotal ?? res.totalVenta ?? o.granTotal,
        montoRecibido: res.montoRecibido ?? o.montoRecibido,
        cambio: res.cambio ?? o.cambio,
        fechaEmision,
        boletas: reconciliar(o.boletas)
      };
    };

    if (tieneBoletas) {
      this.boletasGeneradas.update(reconciliar);
      this.historialTicketsTurno.update(reconciliar);
    }

    this.ordenes.update(lista => lista.map(actualizarOrden));

    const reciente = this.ordenReciente();
    if (reciente?.idOrden === idOrden) {
      this.ordenReciente.set(actualizarOrden(reciente));
    }

    if (this.printService?.ordenEnImpresion()?.idOrden === idOrden) {
      const ordActualizada = actualizarOrden(this.printService.ordenEnImpresion()!);
      this.printService.ordenEnImpresion.set(ordActualizada);
      this.printService.boletasEnImpresion.set(ordActualizada.boletas);
    }
  }

  /**
   * Marca una orden completa y todas sus boletas asociadas como EMITIDA.
   * También actualiza el estado de las boletas en `boletasGeneradas` y en `historialTicketsTurno`.
   */
  marcarOrdenEmitida(idOrden: string): void {
    this.ordenes.update(lista =>
      lista.map(o => {
        if (o.idOrden === idOrden) {
          return {
            ...o,
            estado: 'EMITIDA',
            boletas: o.boletas.map(b => ({ ...b, estado: 'EMITIDA' }))
          };
        }
        return o;
      })
    );

    if (this.ordenReciente()?.idOrden === idOrden) {
      const actual = this.ordenReciente()!;
      this.ordenReciente.set({
        ...actual,
        estado: 'EMITIDA',
        boletas: actual.boletas.map(b => ({ ...b, estado: 'EMITIDA' }))
      });
    }

    this.boletasGeneradas.update(lista =>
      lista.map(b => (b.idOrden === idOrden ? { ...b, estado: 'EMITIDA' } : b))
    );

    this.historialTicketsTurno.update(lista =>
      lista.map(b => (b.idOrden === idOrden ? { ...b, estado: 'EMITIDA' } : b))
    );
  }

  /**
   * Actualiza el estado de una boleta tras su reimpresión auditada (HU-22.04 / HU-22.05).
   * Refleja los cambios reactivamente en `boletasGeneradas`, `historialTicketsTurno` y `ordenes`.
   */
  actualizarBoletaReimpresa(ticketUuidOId: string, cambios: Partial<Ticket> = {}): Ticket | null {
    let boletaActualizada: Ticket | null = null;

    const actualizar = (b: Ticket): Ticket => {
      const coincide =
        (b.uuid && b.uuid === ticketUuidOId) ||
        (b.idTicket && String(b.idTicket) === ticketUuidOId) ||
        (b.id && String(b.id) === ticketUuidOId) ||
        b.codigoBoleta === ticketUuidOId;

      if (coincide) {
        boletaActualizada = {
          ...b,
          ...cambios,
          esReimpresion: true,
          marcaImpresion: cambios.marcaImpresion || '** REIMPRESIÓN **',
          totalReimpresiones: (b.totalReimpresiones || 0) + 1,
          fechaUltimaReimpresion: cambios.fechaUltimaReimpresion || new Date()
        };
        return boletaActualizada;
      }
      return b;
    };

    this.boletasGeneradas.update(lista => lista.map(actualizar));
    this.historialTicketsTurno.update(lista => lista.map(actualizar));

    this.ordenes.update(lista =>
      lista.map(o => ({
        ...o,
        boletas: o.boletas.map(actualizar)
      }))
    );

    if (this.ordenReciente()) {
      const o = this.ordenReciente()!;
      this.ordenReciente.set({
        ...o,
        boletas: o.boletas.map(actualizar)
      });
    }

    return boletaActualizada;
  }

  /**
   * Remueve de la memoria las órdenes que ya fueron emitidas físicamente.
   */
  limpiarEmitidas(): void {
    this.ordenes.update(lista => lista.filter(o => o.estado !== 'EMITIDA'));
    if (this.ordenReciente()?.estado === 'EMITIDA') {
      this.ordenReciente.set(null);
    }
  }

  /**
   * Limpia la lista de boletas generadas en la venta actual.
   */
  limpiarBoletasGeneradas(): void {
    this.boletasGeneradas.set([]);
  }

  /**
   * Limpia toda la cola y el historial (útil para pruebas o cambio de turno).
   */
  limpiarTodo(): void {
    this.ordenes.set([]);
    this.ordenReciente.set(null);
    this.boletasGeneradas.set([]);
    this.historialTicketsTurno.set([]);
  }
}
