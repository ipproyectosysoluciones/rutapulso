import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Plus,
  Search,
  Filter,
  Calendar,
  Download,
  Eye,
  Edit,
  Trash2,
  FileText,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Truck as TruckIcon,
  Clock,
  History,
  MapPin,
  Zap,
  Fuel,
  Settings,
  Wrench,
  Shield,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type HistoryRecordType =
  | "position"
  | "speed"
  | "fuel"
  | "engine"
  | "alert"
  | "maintenance"
  | "geofence";

interface TelemetryHistory {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  type: HistoryRecordType;
  timestamp: string;
  position?: { lat: number; lng: number };
  speed?: number;
  heading?: number;
  fuelLevel?: number;
  engineTemp?: number;
  engineRpm?: number;
  alertMessage?: string;
  severity?: "info" | "warning" | "critical";
  notes: string;
  createdAt: string;
}

@Component({
  selector: "rtp-telemetry-history",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    CardComponent,
    ButtonComponent,
    InputComponent,
  ],
  template: `
    <div class="container mx-auto px-4 py-8 max-w-7xl">
      <div class="flex items-center justify-between mb-8">
        <div class="flex items-center gap-4">
          <div
            class="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center"
          >
            <lucide-icon [img]="TruckIcon" class="w-6 h-6 text-navy-950" />
          </div>
          <div>
            <h1
              class="font-display font-bold text-2xl text-navy-950 dark:text-white"
            >
              Historial de Telemetría
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Histórico de posiciones, alertas y eventos
            </p>
          </div>
        </div>
        <rtp-button variant="secondary" (click)="refreshHistory()">
          <lucide-icon [img]="RefreshIcon" class="w-4 h-4" />
          Actualizar
        </rtp-button>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="HistoryIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total registros
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ history().length }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="AlertTriangleIcon"
                class="w-6 h-6 text-red-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Alertas críticas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ criticalAlertsCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="MapPinIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Registros de posición
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ positionRecordsCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="CheckCircleIcon"
                class="w-6 h-6 text-green-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Registros de mantenimiento
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ maintenanceRecordsCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar en historial..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterHistory()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterHistory()"
              >
                <option value="">Todos los tipos</option>
                <option value="position">Posición</option>
                <option value="speed">Velocidad</option>
                <option value="fuel">Combustible</option>
                <option value="engine">Motor</option>
                <option value="alert">Alerta</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="geofence">Geocerca</option>
              </select>
              <select
                class="input"
                [(ngModel)]="severityFilter"
                (ngModelChange)="filterHistory()"
              >
                <option value="">Todas las severidades</option>
                <option value="info">Info</option>
                <option value="warning">Advertencia</option>
                <option value="critical">Crítica</option>
              </select>
              <div class="flex gap-2">
                <rtp-input
                  placeholder="Desde"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateFrom"
                  (ngModelChange)="filterHistory()"
                />
                <rtp-input
                  placeholder="Hasta"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateTo"
                  (ngModelChange)="filterHistory()"
                />
              </div>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- History Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>Vehículo</th>
                <th>Tipo</th>
                <th>Detalle</th>
                <th>Ubicación</th>
                <th>Severidad</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (record of paginatedHistory(); track record.id) {
                <tr>
                  <td
                    class="font-mono text-sm text-navy-600 dark:text-navy-400"
                  >
                    {{ formatDateTime(record.timestamp) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <lucide-icon
                        [img]="TruckIcon"
                        class="w-4 h-4 text-amber-500"
                      />
                      <span class="font-medium text-navy-900 dark:text-white">{{
                        record.vehiclePlate
                      }}</span>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTypeBadgeClass(record.type)"
                    >
                      <lucide-icon
                        [img]="getTypeIcon(record.type)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getTypeLabel(record.type) }}
                    </span>
                  </td>
                  <td class="max-w-xs truncate">
                    {{ record.notes || record.alertMessage || "-" }}
                  </td>
                  <td>
                    @if (record.position) {
                      <div class="flex items-center gap-2">
                        <lucide-icon
                          [img]="MapPinIcon"
                          class="w-4 h-4 text-navy-400"
                        />
                        <span class="font-mono text-sm"
                          >{{ record.position.lat.toFixed(4) }},
                          {{ record.position.lng.toFixed(4) }}</span
                        >
                      </div>
                    } @else {
                      <span class="text-navy-500 dark:text-navy-400">-</span>
                    }
                  </td>
                  <td>
                    @if (record.severity) {
                      <span
                        class="badge"
                        [class]="getSeverityBadgeClass(record.severity)"
                      >
                        {{ getSeverityLabel(record.severity) }}
                      </span>
                    } @else {
                      <span class="text-navy-500 dark:text-navy-400">-</span>
                    }
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewRecord(record)"
                        aria-label="Ver registro"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="7"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="HistoryIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron registros históricos</p>
                    @if (searchTerm() || typeFilter() || severityFilter()) {
                      <p class="text-sm mt-1">Intenta ajustar los filtros</p>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        @if (totalPages() > 1) {
          <div
            class="p-4 border-t border-navy-200 dark:border-navy-700 flex items-center justify-between"
          >
            <p class="text-sm text-navy-600 dark:text-navy-400">
              Mostrando {{ (currentPage() - 1) * pageSize() + 1 }} -
              {{
                Math.min(currentPage() * pageSize(), filteredHistory().length)
              }}
              de {{ filteredHistory().length }}
            </p>
            <div class="flex gap-2">
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="prevPage()"
                [disabled]="currentPage() === 1"
              >
                <lucide-icon [img]="ChevronLeftIcon" class="w-4 h-4" />
              </rtp-button>
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="nextPage()"
                [disabled]="currentPage() === totalPages()"
              >
                <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4" />
              </rtp-button>
            </div>
          </div>
        }
      </rtp-card>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
      }
    `,
  ],
})
export class HistoryComponent {
  readonly TruckIcon = Truck;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly FilterIcon = Filter;
  readonly CalendarIcon = Calendar;
  readonly DownloadIcon = Download;
  readonly EyeIcon = Eye;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;
  readonly FileTextIcon = FileText;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly ClockIcon = Clock;
  readonly HistoryIcon = History;
  readonly MapPinIcon = MapPin;
  readonly ZapIcon = Zap;
  readonly FuelIcon = Fuel;
  readonly SettingsIcon = Settings;
  readonly WrenchIcon = Wrench;
  readonly ShieldIcon = Shield;

  searchTerm = signal("");
  typeFilter = signal<
    | "position"
    | "speed"
    | "fuel"
    | "engine"
    | "alert"
    | "maintenance"
    | "geofence"
    | ""
  >("");
  severityFilter = signal<"info" | "warning" | "critical" | "">("");
  dateFrom = signal("");
  dateTo = signal("");
  currentPage = signal(1);
  pageSize = 20;

  history = signal([
    {
      id: "HIST-001",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      type: "position",
      timestamp: "2024-12-15T10:30:00Z",
      position: { lat: 40.4168, lng: -3.7038 },
      speed: 85,
      heading: 45,
      notes: "Posición actual",
      severity: "info",
      createdAt: "2024-12-15T10:30:00Z",
    },
    {
      id: "HIST-002",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      type: "alert",
      timestamp: "2024-12-15T10:15:00Z",
      position: { lat: 40.4168, lng: -3.7038 },
      alertMessage: "Exceso de velocidad: 95 km/h en zona de 80",
      severity: "critical",
      notes: "Exceso de velocidad detectado",
      createdAt: "2024-12-15T10:15:00Z",
    },
    {
      id: "HIST-003",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      type: "fuel",
      timestamp: "2024-12-15T09:45:00Z",
      fuelLevel: 45,
      notes: "Nivel de combustible bajo",
      severity: "warning",
      createdAt: "2024-12-15T09:45:00Z",
    },
    {
      id: "HIST-004",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      type: "position",
      timestamp: "2024-12-15T09:30:00Z",
      position: { lat: 41.3851, lng: 2.1734 },
      speed: 92,
      heading: 120,
      notes: "Posición actual",
      severity: "info",
      createdAt: "2024-12-15T09:30:00Z",
    },
    {
      id: "HIST-005",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      type: "maintenance",
      timestamp: "2024-12-15T08:00:00Z",
      alertMessage: "Mantenimiento programado: Cambio de aceite",
      severity: "warning",
      notes: "Mantenimiento preventivo programado",
      createdAt: "2024-12-15T08:00:00Z",
    },
    {
      id: "HIST-006",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      type: "geofence",
      timestamp: "2024-12-15T07:45:00Z",
      position: { lat: 37.3891, lng: -5.9845 },
      alertMessage: "Salida de geocerca: Zona Industrial Sur",
      severity: "critical",
      notes: "Salida de zona permitida",
      createdAt: "2024-12-15T07:45:00Z",
    },
    {
      id: "HIST-007",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      type: "engine",
      timestamp: "2024-12-15T06:30:00Z",
      engineTemp: 95,
      engineRpm: 2200,
      notes: "Temperatura motor alta",
      severity: "warning",
      createdAt: "2024-12-15T06:30:00Z",
    },
    {
      id: "HIST-008",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      type: "alert",
      timestamp: "2024-12-15T06:00:00Z",
      alertMessage: "Desconexión del dispositivo",
      severity: "critical",
      notes: "Dispositivo desconectado",
      createdAt: "2024-12-15T06:00:00Z",
    },
  ]);

  criticalAlertsCount = computed(
    () => this.history().filter((h: any) => h.severity === "critical").length,
  );
  positionRecordsCount = computed(
    () => this.history().filter((h: any) => h.type === "position").length,
  );
  maintenanceRecordsCount = computed(
    () => this.history().filter((h: any) => h.type === "maintenance").length,
  );

  filteredHistory = computed(() => {
    let result = this.history();
    const term = this.searchTerm().toLowerCase();
    const type = this.typeFilter();
    const severity = this.severityFilter();
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;

    if (term) {
      result = result.filter(
        (h: any) =>
          h.vehiclePlate.toLowerCase().includes(term) ||
          h.vehicleId.toLowerCase().includes(term) ||
          h.id.toLowerCase().includes(term) ||
          h.notes?.toLowerCase().includes(term) ||
          h.alertMessage?.toLowerCase().includes(term),
      );
    }
    if (type) {
      result = result.filter((h: any) => h.type === type);
    }
    if (severity) {
      result = result.filter((h: any) => h.severity === severity);
    }
    if (from) {
      result = result.filter((h: any) => new Date(h.timestamp) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((h: any) => new Date(h.timestamp) <= toEnd);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  });

  paginatedHistory = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredHistory().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredHistory().length / this.pageSize),
  );

  filterHistory() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  refreshHistory() {
    console.log("Refresh history");
  }

  viewRecord(record: any) {
    console.log("View record", record);
  }

  formatDateTime(dateStr: string): string {
    try {
      return new Date(dateStr).toLocaleString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  }

  getTypeBadgeClass(type: string): string {
    const classes: Record<string, string> = {
      position: "badge-info",
      speed: "badge-info",
      fuel: "badge-warning",
      engine: "badge-info",
      alert: "badge-error",
      maintenance: "badge-info",
      geofence: "badge-error",
    };
    return classes[type] || "badge-neutral";
  }

  getTypeIcon(type: string) {
    const icons: Record<string, any> = {
      position: this.MapPinIcon,
      speed: this.ZapIcon,
      fuel: this.FuelIcon,
      engine: this.SettingsIcon,
      alert: this.AlertTriangleIcon,
      maintenance: this.WrenchIcon,
      geofence: this.ShieldIcon,
    };
    return icons[type] || this.MapPinIcon;
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      position: "Posición",
      speed: "Velocidad",
      fuel: "Combustible",
      engine: "Motor",
      alert: "Alerta",
      maintenance: "Mantenimiento",
      geofence: "Geocerca",
    };
    return labels[type] || type;
  }

  getSeverityBadgeClass(severity: string): string {
    const classes: Record<string, string> = {
      info: "badge-info",
      warning: "badge-warning",
      critical: "badge-error",
    };
    return classes[severity] || "badge-neutral";
  }

  getSeverityLabel(severity: string): string {
    const labels: Record<string, string> = {
      info: "Info",
      warning: "Advertencia",
      critical: "Crítica",
    };
    return labels[severity] || severity;
  }
}
