import { Component, OnInit, inject, signal, DestroyRef, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';

function googleMapsUrlValidator(control: AbstractControl): ValidationErrors | null {
  const raw = (control.value ?? '').toString().trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') {
      return { googleMapsUrl: true };
    }
    const host = parsed.hostname.toLowerCase();
    const path = parsed.pathname.toLowerCase();
    const valida =
      host === 'maps.google.com' ||
      host === 'maps.app.goo.gl' ||
      ((host === 'www.google.com' || host === 'google.com') && path.startsWith('/maps')) ||
      (host === 'goo.gl' && path.startsWith('/maps'));
    return valida ? null : { googleMapsUrl: true };
  } catch {
    return { googleMapsUrl: true };
  }
}
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ConfiguracionService } from '../../../../core/services/configuracion.service';
import { NotificationService } from '../../../../core/services/notification.service';
import { PrintService } from '../../../../core/services/print.service';
import { ConfiguracionParque } from '../../../../core/models/configuracion.model';
import { TicketPreviewComponent } from './ticket-preview.component';
import { TiendaAdminPanelComponent } from './tienda-admin-panel.component';

@Component({
  selector: 'app-configuracion',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, ReactiveFormsModule, TicketPreviewComponent, TiendaAdminPanelComponent],
  template: `
    <div class="w-full space-y-5 font-sans">
      <!-- Encabezado con Pestañas Unificadas -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 class="font-bold text-slate-800 text-lg">Parámetros del Parque, Boletas y Tienda Online</h2>
          <p class="text-xs text-slate-400 mt-0.5">Gestiona la información institucional del parque y los paquetes/reservas de la tienda online</p>
        </div>

        <div class="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <div class="inline-flex rounded-xl bg-slate-100 p-1">
            <button type="button" (click)="tabActivo.set('parque')"
              [class]="tabActivo() === 'parque' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'"
              class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer">
              Información del Parque
            </button>
            <button type="button" (click)="tabActivo.set('tienda')"
              [class]="tabActivo() === 'tienda' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'"
              class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer">
              Tienda Online y Alquileres
            </button>
          </div>

          @if (tabActivo() === 'parque') {
            <button (click)="onSubmit()" [disabled]="form.invalid || saving()"
              class="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-xs disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"/>
              </svg>
              {{ saving() ? 'Guardando cambios...' : 'Guardar Configuración' }}
            </button>
          }
        </div>
      </div>

      @if (tabActivo() === 'tienda') {
        <app-tienda-admin-panel [subTabInicial]="subTabTienda()" />
      } @else {

      <!-- Layout 2 Columnas: Formulario + Live Preview -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        <!-- Columna 1: Formulario Reactivo (7 Cols) -->
        <div class="lg:col-span-7 space-y-5">
          <form [formGroup]="form" (ngSubmit)="onSubmit()" class="space-y-4">
            
            <!-- Tarjeta 1: Información Legal e Institucional -->
            <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
              <div class="border-b border-slate-100 pb-3">
                <h3 class="font-bold text-slate-800 text-sm">Datos del Establecimiento</h3>
                <p class="text-[11px] text-slate-400">Información legal que se imprimirá en el encabezado de las boletas</p>
              </div>

              <!-- Nombre Comercial y Razón Social -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Nombre comercial <span class="text-red-500">*</span>
                  </label>
                  <input type="text" formControlName="nombreComercial" placeholder="Territorio de Niños"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                  @if (form.get('nombreComercial')?.touched && form.get('nombreComercial')?.invalid) {
                    <p class="text-[10px] text-red-500 mt-1">El nombre comercial es obligatorio.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Razón social <span class="text-red-500">*</span>
                  </label>
                  <input type="text" formControlName="razonSocial" placeholder="Territorio de Niños S.A.S."
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                  @if (form.get('razonSocial')?.touched && form.get('razonSocial')?.invalid) {
                    <p class="text-[10px] text-red-500 mt-1">La razón social es obligatoria.</p>
                  }
                </div>
              </div>

              <!-- NIT y Teléfono -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    NIT con DV <span class="text-red-500">*</span>
                  </label>
                  <input type="text" formControlName="nit" placeholder="901.458.789-2"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                  @if (form.get('nit')?.touched && form.get('nit')?.invalid) {
                    <p class="text-[10px] text-red-500 mt-1">El NIT es obligatorio.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Teléfono de contacto <span class="text-red-500">*</span>
                  </label>
                  <input type="text" formControlName="telefono" placeholder="+57 318 822 3667"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                  @if (form.get('telefono')?.touched && form.get('telefono')?.invalid) {
                    <p class="text-[10px] text-red-500 mt-1">El teléfono de contacto es obligatorio.</p>
                  }
                </div>
              </div>

              <!-- Dirección y Ciudad -->
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Dirección física <span class="text-red-500">*</span>
                  </label>
                  <input type="text" formControlName="direccion" placeholder="Frente al Estadio Centenario"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                  @if (form.get('direccion')?.touched && form.get('direccion')?.invalid) {
                    <p class="text-[10px] text-red-500 mt-1">La dirección es obligatoria.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">
                    Ciudad y Departamento <span class="text-red-500">*</span>
                  </label>
                  <input type="text" formControlName="ciudad" placeholder="Armenia, Quindío"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                  @if (form.get('ciudad')?.touched && form.get('ciudad')?.invalid) {
                    <p class="text-[10px] text-red-500 mt-1">La ciudad es obligatoria.</p>
                  }
                </div>
              </div>
            </div>

            <!-- Tarjeta 2: Formato Térmico y Normas de Seguridad -->
            <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
              <div class="border-b border-slate-100 pb-3">
                <h3 class="font-bold text-slate-800 text-sm">Formato Térmico y Políticas de Seguridad</h3>
                <p class="text-[11px] text-slate-400">Reglas impresas al pie de los tickets para validez legal y advertencias</p>
              </div>

              <!-- Formato de Impresión -->
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1.5">
                  Ancho de papel de impresora térmica
                </label>
                <div class="grid grid-cols-2 gap-3">
                  <label class="flex items-center gap-2 p-3 border rounded-xl cursor-pointer transition"
                    [ngClass]="form.get('anchoPapelMm')?.value === 58 ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200'">
                    <input type="radio" formControlName="anchoPapelMm" [value]="58" class="text-blue-600" />
                    <div>
                      <p class="text-xs font-bold text-slate-800">58 mm</p>
                      <p class="text-[10px] text-slate-400">Impresoras portátiles / compactas</p>
                    </div>
                  </label>

                  <label class="flex items-center gap-2 p-3 border rounded-xl cursor-pointer transition"
                    [ngClass]="form.get('anchoPapelMm')?.value === 80 ? 'border-blue-600 bg-blue-50/50' : 'border-slate-200'">
                    <input type="radio" formControlName="anchoPapelMm" [value]="80" class="text-blue-600" />
                    <div>
                      <p class="text-xs font-bold text-slate-800">80 mm</p>
                      <p class="text-[10px] text-slate-400">Estándar POS taquilla</p>
                    </div>
                  </label>
                </div>
              </div>

              <!-- Políticas y Advertencias de Seguridad -->
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">
                  Políticas de seguridad impresas <span class="text-red-500">*</span>
                </label>
                <textarea formControlName="politicasSeguridad" rows="3"
                  placeholder="Uso obligatorio de medias antideslizantes. Prohibido alimentos y bebidas..."
                  class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500"></textarea>
                @if (form.get('politicasSeguridad')?.touched && form.get('politicasSeguridad')?.invalid) {
                  <p class="text-[10px] text-red-500 mt-1">Las políticas de seguridad son obligatorias.</p>
                }
              </div>

              <!-- Mensaje de Pie -->
              <div>
                <label class="block text-xs font-semibold text-slate-700 mb-1">
                  Mensaje de despedida en el pie <span class="text-red-500">*</span>
                </label>
                <input type="text" formControlName="mensajePie" placeholder="¡Gracias por su visita a Territorio de Niños!"
                  class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                @if (form.get('mensajePie')?.touched && form.get('mensajePie')?.invalid) {
                  <p class="text-[10px] text-red-500 mt-1">El mensaje de pie es obligatorio.</p>
                }
              </div>

              <!-- Impuestos / IVA en Facturación -->
              <div class="pt-3 border-t border-slate-100 space-y-3">
                <div class="flex items-center justify-between">
                  <div>
                    <h4 class="text-xs font-bold text-slate-800">Impuestos / IVA en Facturación</h4>
                    <p class="text-[11px] text-slate-400">Porcentaje aplicado al calcular el desglose fiscal en factura y taquilla POS</p>
                  </div>
                  <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
                    <input type="checkbox" formControlName="aplicaImpuesto" data-testid="chk-aplica-impuesto"
                      class="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                    <span>Aplicar IVA</span>
                  </label>
                </div>

                @if (form.get('aplicaImpuesto')?.value) {
                  <div class="space-y-2">
                    <div class="flex items-center justify-between">
                      <label class="block text-xs font-semibold text-slate-700">
                        Porcentaje de impuesto (%)
                      </label>
                      <span class="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100">
                        {{ form.get('porcentajeImpuesto')?.value ?? 0 }}%
                      </span>
                    </div>
                    <div class="relative">
                      <input type="number" formControlName="porcentajeImpuesto" data-testid="input-porcentaje-impuesto"
                        min="0" max="100" step="0.5" placeholder="0"
                        class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                      <span class="absolute right-3 top-2 text-[11px] text-slate-400 font-medium">%</span>
                    </div>
                    @if (form.get('porcentajeImpuesto')?.touched && form.get('porcentajeImpuesto')?.invalid) {
                      <p class="text-[10px] text-red-500 mt-1">El porcentaje de impuesto debe estar entre 0 y 100.</p>
                    }
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="text-[10px] text-slate-400 font-medium">Atajos IVA:</span>
                      @for (pct of [0, 5, 8, 19]; track pct) {
                        <button type="button" (click)="setPorcentajeImpuesto(pct)"
                          [class]="form.get('porcentajeImpuesto')?.value === pct ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
                          class="text-[10px] font-semibold px-2.5 py-1 rounded-lg transition cursor-pointer">
                          {{ pct }}%
                        </button>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Tarjeta 3: Operación del Parque y Tolerancia de Tiempo -->
            <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
              <div class="border-b border-slate-100 pb-3">
                <h3 class="font-bold text-slate-800 text-sm">Operación del Parque y Tolerancia de Tiempo</h3>
                <p class="text-[11px] text-slate-400">Margen de gracia operativo concedido a atracciones temporizadas antes de emitir alertas</p>
              </div>

              <div>
                <div class="flex items-center justify-between mb-1.5">
                  <label class="block text-xs font-semibold text-slate-700">
                    Margen de gracia general <span class="text-red-500">*</span>
                  </label>
                  <span class="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100">
                    {{ form.get('tiempoGraciaGeneralSegundos')?.value ?? 0 }} segundos
                  </span>
                </div>

                <div class="relative">
                  <input type="number" formControlName="tiempoGraciaGeneralSegundos" min="0" max="600" step="5"
                    placeholder="60"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-blue-500" />
                  <span class="absolute right-3 top-2 text-[11px] text-slate-400 font-medium">seg</span>
                </div>

                <!-- Botones de selección rápida -->
                <div class="flex flex-wrap items-center gap-2 mt-2.5">
                  <span class="text-[10px] text-slate-400 font-medium">Atajos rápidos:</span>
                  @for (sec of [30, 60, 90, 120]; track sec) {
                    <button type="button" (click)="setTiempoGracia(sec)"
                      [class]="form.get('tiempoGraciaGeneralSegundos')?.value === sec ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
                      class="text-[10px] font-semibold px-2.5 py-1 rounded-lg transition cursor-pointer">
                      {{ sec }}s
                    </button>
                  }
                </div>

                <p class="text-[11px] text-slate-400 mt-2">
                  Tiempo de tolerancia tras cumplirse los minutos contratados antes de marcar sobretiempo en pantalla del operario y semáforo de aforo.
                </p>

                @if (form.get('tiempoGraciaGeneralSegundos')?.touched && form.get('tiempoGraciaGeneralSegundos')?.invalid) {
                  <p class="text-[10px] text-red-500 mt-1">El tiempo de gracia es obligatorio y debe ser mayor o igual a 0 segundos.</p>
                }
              </div>
            </div>

            <!-- Tarjeta 4: Identidad Pública, Redes y Tienda Online -->
            <div class="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 space-y-4">
              <div class="border-b border-slate-100 pb-3">
                <h3 class="font-bold text-slate-800 text-sm">Identidad Pública, Promociones y Alquiler Online</h3>
                <p class="text-[11px] text-slate-400">Datos visibles en la landing pública "/" y reglas de anticipo para reservas</p>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Eslogan oficial</label>
                  <input type="text" formControlName="eslogan"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Horario de atención público</label>
                  <input type="text" formControlName="horarioAtencion"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Instagram</label>
                  <input type="text" formControlName="instagramHandle"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Facebook</label>
                  <input type="text" formControlName="facebookHandle"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800" />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">URL Google Maps</label>
                  <input type="text" formControlName="googleMapsUrl"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800" />
                  @if (form.controls.googleMapsUrl.invalid && (form.controls.googleMapsUrl.touched || form.controls.googleMapsUrl.dirty)) {
                    <p class="text-[11px] text-red-600 mt-1">Debe ser una URL HTTPS válida de Google Maps (ej. https://maps.google.com/...).</p>
                  }
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">% Anticipo Alquiler Online (10–100%)</label>
                  <input type="number" min="10" max="100" formControlName="porcentajeAnticipoAlquiler"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800" />
                </div>
              </div>

              <div class="pt-2 border-t border-slate-100 space-y-2.5">
                <label class="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input type="checkbox" formControlName="promoMiercolesActiva" class="w-4 h-4 rounded border-slate-300 text-blue-600" />
                  <span>Mostrar Banner Promocional Miércoles 2x1 en la landing "/"</span>
                </label>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Título promoción</label>
                  <input type="text" formControlName="promoMiercolesTitulo"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800" />
                </div>
                <div>
                  <label class="block text-xs font-semibold text-slate-700 mb-1">Detalle y restricciones</label>
                  <textarea rows="2" formControlName="promoMiercolesDetalle"
                    class="w-full px-3 py-2 border border-slate-200 rounded-xl text-xs text-slate-800"></textarea>
                </div>
              </div>
            </div>
          </form>
        </div>

        <!-- Columna 2: Simulador Live de Boleta Térmica (5 Cols Sticky) -->
        <div class="lg:col-span-5 sticky top-6">
          <div class="bg-slate-100/70 border border-slate-200 rounded-2xl p-5 flex flex-col items-center shadow-xs">
            <div class="flex items-center gap-2 mb-4 text-xs font-bold text-slate-700">
              <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Vista Previa en Vivo de Factura y Boleta POS
            </div>
            
            <app-ticket-preview [config]="previewConfig()"></app-ticket-preview>
          </div>
        </div>

      </div>
      }
    </div>
  `
})
export class ConfiguracionComponent implements OnInit {
  private fb = inject(NonNullableFormBuilder);
  private configuracionService = inject(ConfiguracionService);
  private notificationService = inject(NotificationService);
  private printService = inject(PrintService, { optional: true });
  private route = inject(ActivatedRoute, { optional: true });

  private destroyRef = inject(DestroyRef);

  tabActivo = signal<'parque' | 'tienda'>('parque');
  subTabTienda = signal<'paquetes' | 'reservas'>('paquetes');
  saving = signal(false);
  private pieTicketLegalActual?: string;

  form = this.fb.group({
    id: [1 as string | number],
    nombreComercial: ['Territorio de Niños', Validators.required],
    razonSocial: ['Territorio de Niños S.A.S.', Validators.required],
    nit: ['901.458.789-2', Validators.required],
    direccion: ['Frente al Estadio Centenario', Validators.required],
    telefono: ['+57 318 822 3667', Validators.required],
    ciudad: ['Armenia, Quindío', Validators.required],
    politicasSeguridad: [
      'Uso obligatorio de medias antideslizantes.\nProhibido el ingreso de alimentos y bebidas.\nEl parque no se hace responsable por objetos olvidados.',
      Validators.required
    ],
    anchoPapelMm: [80 as 58 | 80, Validators.required],
    mensajePie: ['¡Gracias por su visita a Territorio de Niños!', Validators.required],
    tiempoGraciaGeneralSegundos: [60, [Validators.required, Validators.min(0)]],
    aplicaImpuesto: [true],
    porcentajeImpuesto: [0, [Validators.required, Validators.min(0), Validators.max(100)]],
    eslogan: ['Inflamos tu Diversión'],
    horarioAtencion: ['Lunes a Domingo · 2:00 PM a 9:00 PM'],
    instagramHandle: ['@_territorio.de.ninos_'],
    facebookHandle: ['territorio.de.ninos_'],
    googleMapsUrl: ['https://maps.google.com/?q=Estadio+Centenario+Armenia+Quindio', [googleMapsUrlValidator]],
    promoMiercolesActiva: [true],
    promoMiercolesTitulo: ['¡Miércoles 2x1 en todas nuestras atracciones!'],
    promoMiercolesDetalle: [
      'Los miércoles te diviertes el doble en atracciones disponibles y disfrutas súper descuentos en todo nuestro Mall de Comidas. Aplica únicamente para consumo en punto físico. Sujeto a condiciones climáticas.'
    ],
    porcentajeAnticipoAlquiler: [50, [Validators.min(10), Validators.max(100)]]
  });

  previewConfig = signal<ConfiguracionParque>(this.form.getRawValue());

  ngOnInit() {
    this.form.controls.aplicaImpuesto.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(aplica => {
        this.sincronizarValidadoresImpuesto(aplica);
      });

    this.form.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.previewConfig.set(this.form.getRawValue());
      });

    this.route?.queryParamMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        const tab = params.get('tab');
        const subtab = params.get('subtab');
        if (tab === 'tienda') {
          this.tabActivo.set('tienda');
        } else if (tab === 'parque') {
          this.tabActivo.set('parque');
        }
        if (subtab === 'reservas' || subtab === 'paquetes') {
          this.subTabTienda.set(subtab);
        }
      });

    this.cargarConfiguracion();
  }

  private sincronizarValidadoresImpuesto(aplica: boolean): void {
    const pctCtrl = this.form.controls.porcentajeImpuesto;
    if (aplica) {
      pctCtrl.setValidators([Validators.required, Validators.min(0), Validators.max(100)]);
    } else {
      pctCtrl.clearValidators();
      pctCtrl.setValue(0, { emitEvent: false });
    }
    pctCtrl.updateValueAndValidity({ emitEvent: false });
  }

  setTiempoGracia(segundos: number) {
    this.form.patchValue({ tiempoGraciaGeneralSegundos: segundos });
    this.form.get('tiempoGraciaGeneralSegundos')?.markAsDirty();
  }

  setPorcentajeImpuesto(pct: number) {
    this.form.patchValue({
      aplicaImpuesto: pct > 0,
      porcentajeImpuesto: pct
    });
    this.form.get('porcentajeImpuesto')?.markAsDirty();
  }

  cargarConfiguracion() {
    this.configuracionService.getConfiguracion()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (data) => {
          if (data) {
            this.pieTicketLegalActual = data.pieTicketLegal;
            this.form.patchValue(data);
            this.sincronizarValidadoresImpuesto(this.form.controls.aplicaImpuesto.value);
            this.previewConfig.set(this.form.getRawValue());
            this.printService?.aplicarConfiguracion(data);
          }
        },
        error: () => {
          this.notificationService.warn?.('No se pudo cargar la configuración del servidor. Se muestran los valores por defecto.');
        }
      });
  }

  onSubmit() {
    // Escenario 2 HU-13: Campos obligatorios vacíos
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.notificationService.error('Debes completar todos los campos obligatorios del establecimiento.');
      return;
    }

    this.saving.set(true);
    const formVal = this.form.getRawValue();
    const config: ConfiguracionParque = {
      ...formVal,
      nombreParque: formVal.nombreComercial,
      pieTicketLegal: this.pieTicketLegalActual,
      aplicaImpuesto: !!formVal.aplicaImpuesto,
      porcentajeImpuesto: formVal.aplicaImpuesto ? Number(formVal.porcentajeImpuesto ?? 0) : 0
    };

    // Escenario 1 HU-13: Actualización exitosa en backend
    this.configuracionService.updateConfiguracion(config)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (res) => {
          this.saving.set(false);
          const aplicada = res || config;
          this.previewConfig.set(aplicada);
          this.printService?.aplicarConfiguracion(aplicada);
          this.notificationService.success('Parámetros del parque y boletas guardados exitosamente.');
        },
        error: (err) => {
          this.saving.set(false);
          const msg = err.error?.mensaje || 'Error al guardar los parámetros en el servidor. Verifica tu conexión.';
          this.notificationService.error(msg);
        }
      });
  }
}
