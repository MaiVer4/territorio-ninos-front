import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Input,
  OnInit,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Subject } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { AlquilerAdminService } from '../../../../core/services/alquiler-admin.service';
import { AdminNotificacionesService } from '../../../../core/services/admin-notificaciones.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { DialogA11yDirective } from '../../../../shared/directives/dialog-a11y.directive';
import {
  CategoriaAlquiler,
  EstadoReservaAlquiler,
  PaqueteAlquiler,
  PaqueteAlquilerRequest,
  ReservaAlquilerResponse
} from '../../../../core/models/tienda.model';
import { GALERIA_IMAGENES_PARQUE } from '../../../../core/utils/imagenes-parque.util';

@Component({
  selector: 'app-tienda-admin-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule, DialogA11yDirective],
  template: `
    <div class="space-y-5 font-sans">
      <!-- Sub-tabs: Paquetes vs Reservas -->
      <div class="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-slate-100 p-3 shadow-xs">
        <div class="flex items-center gap-2">
          <button
            type="button"
            (click)="cambiarSubTab('paquetes')"
            [class]="subTab() === 'paquetes' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
            class="px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer">
            Paquetes de Alquiler ({{ paquetes().length }})
          </button>
          <button
            type="button"
            (click)="cambiarSubTab('reservas')"
            [class]="subTab() === 'reservas' ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'"
            class="px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer">
            Reservas de Fiestas ({{ reservas().length }})
          </button>
        </div>

        @if (subTab() === 'paquetes') {
          <button
            type="button"
            (click)="abrirNuevoPaquete()"
            class="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer">
            + Nuevo Paquete
          </button>
        } @else {
          <div class="flex items-center gap-2">
            <select
              [ngModel]="filtroEstadoReserva()"
              (ngModelChange)="cambiarFiltroReserva($event)"
              class="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white">
              <option value="">Todos los estados</option>
              <option value="PENDIENTE">Pendiente</option>
              <option value="CONFIRMADA">Confirmada</option>
              <option value="EN_EJECUCION">En ejecución</option>
              <option value="FINALIZADA">Finalizada</option>
              <option value="CANCELADA">Cancelada</option>
            </select>
            <button
              type="button"
              (click)="cargarReservas()"
              class="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer">
              Actualizar
            </button>
          </div>
        }
      </div>

      <!-- SUBTAB 1: PAQUETES DE ALQUILER -->
      @if (subTab() === 'paquetes') {
        @if (cargandoPaquetes()) {
          <div class="bg-white rounded-2xl border border-slate-100 p-8 text-center text-xs text-slate-400">
            Cargando paquetes de alquiler...
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            @for (paq of paquetes(); track paq.id) {
              <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col justify-between">
                <div>
                  <div class="relative aspect-[16/9] bg-slate-900 overflow-hidden">
                    @if (paq.imagenUrl) {
                      <img [src]="paq.imagenUrl" [alt]="paq.nombre" class="w-full h-full object-cover" />
                    } @else {
                      <div class="w-full h-full flex items-center justify-center text-xs text-slate-400">Sin imagen asignada</div>
                    }
                    <span
                      [class]="paq.activo ? 'bg-emerald-500 text-white' : 'bg-slate-600 text-white'"
                      class="absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold">
                      {{ paq.activo ? 'Activo' : 'Inactivo' }}
                    </span>
                  </div>

                  <div class="p-4 space-y-1.5">
                    <div class="flex items-start justify-between gap-2">
                      <h4 class="font-bold text-slate-800 text-sm">{{ paq.nombre }}</h4>
                      <div class="text-right shrink-0 tabular-nums">
                        <span class="text-xs font-black text-blue-700 block">
                          {{ paq.bajoCotizacion || paq.precio == null ? 'Cotizar' : ('$' + (paq.precio | number)) }}
                        </span>
                        @if (!paq.bajoCotizacion && paq.precioHoraAdicional) {
                          <span class="text-[10px] font-bold text-slate-500 block">
                            +\${{ paq.precioHoraAdicional | number }}/h extra
                          </span>
                        }
                      </div>
                    </div>
                    <p class="text-[11px] text-slate-400">{{ paq.categoria }} · Orden #{{ paq.ordenVisual }}</p>
                    <p class="text-xs text-slate-600 line-clamp-2">{{ paq.descripcion }}</p>
                  </div>
                </div>

                <div class="px-4 pb-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    (click)="editarPaquete(paq)"
                    class="flex-1 py-2 rounded-xl bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-blue-700 text-xs font-bold transition cursor-pointer">
                    Editar
                  </button>
                  <button
                    type="button"
                    (click)="toggleActivoPaquete(paq)"
                    class="flex-1 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-600 transition cursor-pointer">
                    {{ paq.activo ? 'Desactivar' : 'Activar' }}
                  </button>
                </div>
              </div>
            }
          </div>
        }
      }

      <!-- SUBTAB 2: RESERVAS DE ALQUILER -->
      @if (subTab() === 'reservas') {
        @if (cargandoReservas()) {
          <div class="bg-white rounded-2xl border border-slate-100 p-8 text-center text-xs text-slate-400">
            Cargando reservas...
          </div>
        } @else if (reservas().length === 0) {
          <div class="bg-white rounded-2xl border border-slate-100 p-8 text-center text-xs text-slate-500">
            No hay reservas de alquiler registradas para el filtro actual.
          </div>
        } @else {
          <div class="space-y-3">
            @for (res of reservas(); track res.id) {
              <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3">
                <div class="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="font-mono text-xs font-black text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">{{ res.codigoReserva }}</span>
                      <span class="text-sm font-bold text-slate-800">{{ res.nombreCliente }}</span>
                      <span class="text-xs text-slate-500">CC {{ res.documentoCliente }} · {{ res.telefonoCliente }}</span>
                    </div>
                    <p class="text-xs text-slate-600 mt-1">
                      <strong>Evento:</strong> {{ res.fechaEvento }} · {{ res.horaInicio }} (+{{ res.horasAdicionales }}h) ·
                      <strong>{{ res.municipio }}</strong> ({{ res.direccionEvento }})
                    </p>
                  </div>

                  <div class="text-right text-xs">
                    @if ((res.costoHorasAdicionales || 0) > 0) {
                      <p class="text-[11px] text-slate-500 tabular-nums">
                        Base: \${{ (res.subtotalBase ?? 0) | number }} · +{{ res.horasAdicionales }}h extra: \${{ res.costoHorasAdicionales | number }}
                      </p>
                    }
                    <p class="font-bold text-slate-800">Total: \${{ res.totalEstimado | number }} COP</p>
                    <p class="text-emerald-700 font-semibold">Pagado: \${{ res.montoPagado | number }} ({{ res.modalidadPago }})</p>
                    <p class="text-amber-700 font-semibold">Saldo: \${{ res.saldoPendiente | number }}</p>
                  </div>
                </div>

                <!-- Badges alerta cotización -->
                @if (res.requiereCotizacionTransporte || res.requiereCotizacionItems) {
                  <div class="flex flex-wrap gap-2 text-[11px] font-bold">
                    @if (res.requiereCotizacionTransporte) {
                      <span class="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">Requiere cotizar transporte ({{ res.municipio }})</span>
                    }
                    @if (res.requiereCotizacionItems) {
                      <span class="px-2.5 py-1 rounded-full bg-purple-100 text-purple-800">Incluye ítems bajo cotización</span>
                    }
                  </div>
                }

                <!-- Items -->
                <div class="bg-slate-50 rounded-xl p-3 text-xs space-y-1">
                  @for (it of res.items; track it.id) {
                    <div class="flex justify-between">
                      <span>{{ it.nombrePaquete }} × {{ it.cantidad }}</span>
                      <span class="font-bold">{{ it.bajoCotizacion ? 'Bajo cotización' : ('$' + (it.subtotal | number)) }}</span>
                    </div>
                  }
                </div>

                <!-- Controles Admin -->
                <div class="grid grid-cols-1 md:grid-cols-5 gap-2.5 pt-2 border-t border-slate-100 items-end text-xs">
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-1">Estado</label>
                    <select
                      [ngModel]="getEditReserva(res).estado"
                      (ngModelChange)="updateEditReserva(res.id, 'estado', $event)"
                      class="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white font-semibold">
                      <option value="PENDIENTE">PENDIENTE</option>
                      <option value="CONFIRMADA">CONFIRMADA</option>
                      <option value="EN_EJECUCION">EN_EJECUCION</option>
                      <option value="FINALIZADA">FINALIZADA</option>
                      <option value="CANCELADA">CANCELADA</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-1">Total Estimado (COP)</label>
                    <input
                      type="number"
                      min="0"
                      [ngModel]="getEditReserva(res).totalEstimado"
                      (ngModelChange)="updateEditReserva(res.id, 'totalEstimado', +$event)"
                      class="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold" />
                  </div>
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-1">Monto Pagado (COP)</label>
                    <input
                      type="number"
                      min="0"
                      [ngModel]="getEditReserva(res).montoPagado"
                      (ngModelChange)="updateEditReserva(res.id, 'montoPagado', +$event)"
                      class="w-full px-2.5 py-2 rounded-xl border border-slate-200 font-bold text-emerald-700" />
                  </div>
                  <div>
                    <label class="block text-[10px] font-bold text-slate-500 mb-1">Notas internas</label>
                    <input
                      type="text"
                      [ngModel]="getEditReserva(res).notasAdmin"
                      (ngModelChange)="updateEditReserva(res.id, 'notasAdmin', $event)"
                      placeholder="Ej. Transporte acordado $50.000"
                      class="w-full px-2.5 py-2 rounded-xl border border-slate-200" />
                  </div>
                  <button
                    type="button"
                    (click)="guardarReservaAdmin(res)"
                    [disabled]="guardandoReservaId() === res.id"
                    class="py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer disabled:opacity-50">
                    {{ guardandoReservaId() === res.id ? 'Guardando...' : 'Guardar Gestión' }}
                  </button>
                </div>
              </div>
            }
          </div>
        }
      }
    </div>

    <!-- Modal Crear / Editar Paquete -->
    @if (modalPaqueteAbierto()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs" (click)="cerrarModalPaquete()">
        <div
          appDialogA11y
          (escapeClose)="cerrarModalPaquete()"
          role="dialog"
          aria-modal="true"
          class="w-full max-w-xl bg-white rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col"
          (click)="$event.stopPropagation()">
          <div class="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h3 class="font-bold text-slate-800 text-base">
              {{ editandoPaqueteId() ? 'Editar Paquete de Alquiler' : 'Nuevo Paquete de Alquiler' }}
            </h3>
            <button type="button" (click)="cerrarModalPaquete()" class="text-slate-400 hover:text-slate-700 p-1">✕</button>
          </div>

          <div class="p-5 overflow-y-auto space-y-3.5 text-xs">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block font-bold text-slate-700 mb-1">Nombre *</label>
                <input type="text" [ngModel]="formPaq().nombre" (ngModelChange)="patchFormPaq('nombre', $event)"
                  class="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Categoría *</label>
                <select [ngModel]="formPaq().categoria" (ngModelChange)="patchFormPaq('categoria', $event)"
                  class="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                  @for (cat of categorias; track cat) {
                    <option [value]="cat">{{ cat }}</option>
                  }
                </select>
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <label class="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer pb-2">
                <input type="checkbox" [ngModel]="formPaq().bajoCotizacion" (ngModelChange)="toggleBajoCotizacion($event)" />
                <span>Bajo cotización</span>
              </label>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Precio base (COP) *</label>
                <input type="number" min="0" [disabled]="formPaq().bajoCotizacion" [ngModel]="formPaq().precio"
                  (ngModelChange)="patchFormPaq('precio', $event === '' || $event === null || $event === undefined ? null : +$event)"
                  class="w-full px-3 py-2 border border-slate-200 rounded-xl disabled:bg-slate-100" />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Hora extra (COP) *</label>
                <input type="number" min="0" [disabled]="formPaq().bajoCotizacion" [ngModel]="formPaq().precioHoraAdicional"
                  (ngModelChange)="patchFormPaq('precioHoraAdicional', $event === '' || $event === null || $event === undefined ? null : +$event)"
                  class="w-full px-3 py-2 border border-slate-200 rounded-xl disabled:bg-slate-100" />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Orden visual</label>
                <input type="number" min="0" [ngModel]="formPaq().ordenVisual"
                  (ngModelChange)="patchFormPaq('ordenVisual', +$event)"
                  class="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
            </div>

            <div>
              <label class="block font-bold text-slate-700 mb-1">Descripción</label>
              <textarea rows="2" [ngModel]="formPaq().descripcion" (ngModelChange)="patchFormPaq('descripcion', $event)"
                class="w-full px-3 py-2 border border-slate-200 rounded-xl"></textarea>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block font-bold text-slate-700 mb-1">Etiqueta especial (opcional)</label>
                <input type="text" [ngModel]="formPaq().etiquetaEspecial" (ngModelChange)="patchFormPaq('etiquetaEspecial', $event)"
                  placeholder="Ej. Más popular / Fiestas acuáticas"
                  class="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">URL de Imagen</label>
                <input type="text" [ngModel]="formPaq().imagenUrl" (ngModelChange)="patchFormPaq('imagenUrl', $event)"
                  placeholder="/images/toro-mecanico.webp"
                  class="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
            </div>

            <!-- Selector visual rápido de galería .webp -->
            <div>
              <p class="font-bold text-slate-700 mb-1.5">Elegir imagen del catálogo del parque:</p>
              <div class="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-40 overflow-y-auto p-1">
                @for (img of galeria; track img.url) {
                  <button
                    type="button"
                    (click)="patchFormPaq('imagenUrl', img.url)"
                    [class]="formPaq().imagenUrl === img.url ? 'ring-2 ring-blue-600 border-blue-600' : 'border-slate-200'"
                    class="rounded-xl border overflow-hidden p-1 bg-slate-50 text-left cursor-pointer">
                    <img [src]="img.url" [alt]="img.label" class="w-full h-12 object-cover rounded-lg" />
                    <span class="block text-[9px] font-semibold text-slate-600 truncate mt-0.5">{{ img.label }}</span>
                  </button>
                }
              </div>
            </div>
          </div>

          <div class="px-5 py-3.5 border-t border-slate-100 flex justify-end gap-2">
            <button type="button" (click)="cerrarModalPaquete()" class="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600">
              Cancelar
            </button>
            <button type="button" (click)="guardarPaquete()" [disabled]="guardandoPaquete()"
              class="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50">
              {{ guardandoPaquete() ? 'Guardando...' : 'Guardar Paquete' }}
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class TiendaAdminPanelComponent implements OnInit {
  private readonly adminService = inject(AlquilerAdminService);
  private readonly adminNotificacionesService = inject(AdminNotificacionesService, { optional: true });
  private readonly notificationService = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  @Input()
  set subTabInicial(val: 'paquetes' | 'reservas' | undefined) {
    if (val === 'paquetes' || val === 'reservas') {
      this.subTab.set(val);
    }
  }

  readonly subTab = signal<'paquetes' | 'reservas'>('paquetes');
  readonly paquetes = signal<PaqueteAlquiler[]>([]);
  readonly reservas = signal<ReservaAlquilerResponse[]>([]);
  readonly cargandoPaquetes = signal<boolean>(false);
  readonly cargandoReservas = signal<boolean>(false);
  readonly filtroEstadoReserva = signal<EstadoReservaAlquiler | ''>('');

  readonly galeria = GALERIA_IMAGENES_PARQUE;
  readonly categorias: CategoriaAlquiler[] = [
    'CAMA_ELASTICA',
    'INFLABLE_PEQUENO',
    'INFLABLE_MEDIANO',
    'INFLABLE_GRANDE',
    'INFLABLE_GIGANTE',
    'MECANICO_RETO',
    'MODULAR',
    'ATRACCION_ESPECIAL'
  ];

  readonly modalPaqueteAbierto = signal<boolean>(false);
  readonly editandoPaqueteId = signal<number | null>(null);
  readonly guardandoPaquete = signal<boolean>(false);
  readonly formPaq = signal<PaqueteAlquilerRequest>(this.crearFormVacio());

  readonly guardandoReservaId = signal<number | null>(null);
  private readonly recargarReservas$ = new Subject<EstadoReservaAlquiler | ''>();
  private readonly edicionesReserva = signal<
    Record<number, { estado: EstadoReservaAlquiler; totalEstimado: number; montoPagado: number; notasAdmin: string }>
  >({});

  constructor() {
    this.recargarReservas$
      .pipe(
        switchMap((estado) => {
          this.cargandoReservas.set(true);
          return this.adminService.listarReservas(estado).pipe(
            catchError(() => {
              this.cargandoReservas.set(false);
              this.notificationService.error('No se pudieron cargar las reservas.');
              return EMPTY;
            })
          );
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((data) => {
        this.reservas.set(data || []);
        this.edicionesReserva.set({});
        this.cargandoReservas.set(false);
      });
  }

  ngOnInit(): void {
    this.cargarPaquetes();
    this.cargarReservas();
  }

  cambiarSubTab(tab: 'paquetes' | 'reservas'): void {
    this.subTab.set(tab);
    this.edicionesReserva.set({});
  }

  cargarPaquetes(): void {
    this.cargandoPaquetes.set(true);
    this.adminService
      .listarPaquetes()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          this.paquetes.set(data || []);
          this.cargandoPaquetes.set(false);
        },
        error: () => {
          this.cargandoPaquetes.set(false);
          this.notificationService.error('No se pudieron cargar los paquetes de alquiler.');
        }
      });
  }

  cargarReservas(): void {
    this.recargarReservas$.next(this.filtroEstadoReserva());
  }

  cambiarFiltroReserva(estado: EstadoReservaAlquiler | ''): void {
    this.filtroEstadoReserva.set(estado);
    this.cargarReservas();
  }

  abrirNuevoPaquete(): void {
    this.editandoPaqueteId.set(null);
    this.formPaq.set(this.crearFormVacio());
    this.modalPaqueteAbierto.set(true);
  }

  editarPaquete(paq: PaqueteAlquiler): void {
    this.editandoPaqueteId.set(paq.id);
    this.formPaq.set({
      codigo: paq.codigo,
      nombre: paq.nombre,
      categoria: paq.categoria,
      descripcion: paq.descripcion || '',
      imagenUrl: paq.imagenUrl || '',
      precio: paq.precio,
      precioHoraAdicional: paq.precioHoraAdicional ?? null,
      bajoCotizacion: paq.bajoCotizacion,
      horasIncluidas: paq.horasIncluidas,
      operariosIncluidos: paq.operariosIncluidos,
      incluyeTransporteArmenia: paq.incluyeTransporteArmenia,
      destacado: paq.destacado,
      etiquetaEspecial: paq.etiquetaEspecial || '',
      ordenVisual: paq.ordenVisual,
      activo: paq.activo
    });
    this.modalPaqueteAbierto.set(true);
  }

  cerrarModalPaquete(): void {
    if (!this.guardandoPaquete()) {
      this.modalPaqueteAbierto.set(false);
    }
  }

  patchFormPaq<K extends keyof PaqueteAlquilerRequest>(campo: K, valor: PaqueteAlquilerRequest[K]): void {
    this.formPaq.update((curr) => ({ ...curr, [campo]: valor }));
  }

  toggleBajoCotizacion(activo: boolean): void {
    this.formPaq.update((curr) => ({
      ...curr,
      bajoCotizacion: activo,
      precio: activo ? null : curr.precio,
      precioHoraAdicional: activo ? null : curr.precioHoraAdicional
    }));
  }

  guardarPaquete(): void {
    const req = this.formPaq();
    if (!req.nombre?.trim()) {
      this.notificationService.error('El nombre del paquete es obligatorio.');
      return;
    }
    if (!req.bajoCotizacion) {
      if (!req.precio || Number(req.precio) <= 0) {
        this.notificationService.error('Ingresa un precio base mayor a 0 o marca el paquete como Bajo cotización.');
        return;
      }
      if (!req.precioHoraAdicional || Number(req.precioHoraAdicional) <= 0) {
        this.notificationService.error('Ingresa el valor por hora adicional mayor a 0.');
        return;
      }
    }
    this.guardandoPaquete.set(true);
    const id = this.editandoPaqueteId();
    const obs$ = id ? this.adminService.actualizarPaquete(id, req) : this.adminService.crearPaquete(req);
    obs$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.guardandoPaquete.set(false);
        this.modalPaqueteAbierto.set(false);
        this.notificationService.success(id ? 'Paquete actualizado.' : 'Paquete creado.');
        this.cargarPaquetes();
      },
      error: (err) => {
        this.guardandoPaquete.set(false);
        this.notificationService.error(err.error?.mensaje || 'Error guardando el paquete.');
      }
    });
  }

  toggleActivoPaquete(paq: PaqueteAlquiler): void {
    this.adminService
      .cambiarEstadoPaquete(paq.id, !paq.activo)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.notificationService.success(`Paquete ${!paq.activo ? 'activado' : 'desactivado'}.`);
          this.cargarPaquetes();
        },
        error: () => this.notificationService.error('No se pudo cambiar el estado del paquete.')
      });
  }

  getEditReserva(res: ReservaAlquilerResponse): {
    estado: EstadoReservaAlquiler;
    totalEstimado: number;
    montoPagado: number;
    notasAdmin: string;
  } {
    return (
      this.edicionesReserva()[res.id] || {
        estado: res.estado,
        totalEstimado: res.totalEstimado,
        montoPagado: res.montoPagado,
        notasAdmin: res.notasAdmin || ''
      }
    );
  }

  updateEditReserva(
    id: number,
    campo: 'estado' | 'totalEstimado' | 'montoPagado' | 'notasAdmin',
    valor: EstadoReservaAlquiler | number | string
  ): void {
    const original = this.reservas().find((r) => r.id === id);
    const base = this.edicionesReserva()[id] || {
      estado: original?.estado || 'PENDIENTE',
      totalEstimado: original?.totalEstimado || 0,
      montoPagado: original?.montoPagado || 0,
      notasAdmin: original?.notasAdmin || ''
    };
    this.edicionesReserva.update((curr) => ({
      ...curr,
      [id]: { ...base, [campo]: valor }
    }));
  }

  guardarReservaAdmin(res: ReservaAlquilerResponse): void {
    const edit = this.getEditReserva(res);
    this.guardandoReservaId.set(res.id);
    this.adminService
      .actualizarReserva(res.id, {
        estado: edit.estado,
        totalEstimado: edit.totalEstimado,
        montoPagado: edit.montoPagado,
        notasAdmin: edit.notasAdmin
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.guardandoReservaId.set(null);
          this.notificationService.success(`Reserva ${res.codigoReserva} actualizada.`);
          this.cargarReservas();
          this.adminNotificacionesService?.cargar();
        },
        error: (err) => {
          this.guardandoReservaId.set(null);
          this.notificationService.error(err.error?.mensaje || 'No se pudo actualizar la reserva.');
        }
      });
  }

  private crearFormVacio(): PaqueteAlquilerRequest {
    return {
      nombre: '',
      categoria: 'INFLABLE_MEDIANO',
      descripcion: '',
      imagenUrl: '',
      precio: 400000,
      precioHoraAdicional: 100000,
      bajoCotizacion: false,
      horasIncluidas: 4,
      operariosIncluidos: 1,
      incluyeTransporteArmenia: true,
      destacado: false,
      etiquetaEspecial: '',
      ordenVisual: 19,
      activo: true
    };
  }
}
