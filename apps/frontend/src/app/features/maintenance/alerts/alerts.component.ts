import { Component, signal, computed } from "@angular/core";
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
  Bell,
  Flag,
  X,
  Shield,
  Zap,
  MessageSquare,
  Wrench,
  Settings,
  Thermometer,
  Battery,
  Clock,
  CheckCircle2,
  Info,
  MapPin,
  Fuel,
  Cpu,
  Wifi,
  HelpCircle,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type AlertSeverity = "info" | "warning" | "critical";
type AlertStatus = "active" | "acknowledged" | "resolved" | "dismissed";
type AlertType =
  | "speed"
  | "geofence"
  | "fuel"
  | "maintenance"
  | "engine"
  | "battery"
  | "signal"
  | "temperature"
  | "idle"
  | "other";

interface MaintenanceAlert {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  type: AlertType;
  severity: AlertSeverity;
  status: AlertStatus;
  title: string;
  message: string;
  timestamp: string;
  acknowledgedAt?: string;
  acknowledgedBy?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  position?: { lat: number; lng: number };
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-maintenance-alerts",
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
              Alertas de Mantenimiento
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona y monitorea alertas de mantenimiento de la flota
            </p>
          </div>
        </div>
        <rtp-button variant="secondary" (click)="refreshAlerts()">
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
              <lucide-icon [img]="BellIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total alertas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ alerts().length }}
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
                Críticas activas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ criticalActiveCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="FlagIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Pendientes</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ pendingCount() }}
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
                Resueltas (24h)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ resolvedLast24h() }}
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
              placeholder="Buscar alertas..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterAlerts()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="severityFilter"
                (ngModelChange)="filterAlerts()"
              >
                <option value="">Todas las severidades</option>
                <option value="info">Info</option>
                <option value="warning">Advertencia</option>
                <option value="critical">Crítica</option>
              </select>
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterAlerts()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activas</option>
                <option value="acknowledged">Reconocidas</option>
                <option value="resolved">Resueltas</option>
                <option value="dismissed">Descartadas</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterAlerts()"
              >
                <option value="">Todos los tipos</option>
                <option value="speed">Velocidad</option>
                <option value="geofence">Geocerca</option>
                <option value="fuel">Combustible</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="engine">Motor</option>
                <option value="battery">Batería</option>
                <option value="signal">Señal</option>
                <option value="temperature">Temperatura</option>
                <option value="idle">Ralentí</option>
                <option value="other">Otro</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Alerts Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Alerta</th>
                <th>Vehículo</th>
                <th>Tipo</th>
                <th>Severidad</th>
                <th>Estado</th>
                <th>Mensaje</th>
                <th>Timestamp</th>
                <th>Ubicación</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (alert of paginatedAlerts(); track alert.id) {
                <tr
                  [class.bg-red-50]="
                    alert.severity === 'critical' && alert.status === 'active'
                  "
                  [class.bg-amber-50]="
                    alert.severity === 'warning' && alert.status === 'active'
                  "
                >
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ alert.title }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ alert.id }}
                    </p>
                  </td>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ alert.vehiclePlate }}
                      </p>
                      <p
                        class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                      >
                        {{ alert.vehicleId }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <span class="badge" [class]="getTypeBadgeClass(alert.type)">
                      <lucide-icon
                        [img]="getTypeIcon(alert.type)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getTypeLabel(alert.type) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getSeverityBadgeClass(alert.severity)"
                    >
                      <lucide-icon
                        [img]="getSeverityIcon(alert.severity)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getSeverityLabel(alert.severity) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(alert.status)"
                    >
                      {{ getStatusLabel(alert.status) }}
                    </span>
                  </td>
                  <td class="max-w-xs truncate">{{ alert.message }}</td>
                  <td class="whitespace-nowrap">
                    {{ formatDateTime(alert.timestamp) }}
                  </td>
                  <td>
                    @if (alert.position) {
                      <div class="flex items-center gap-2">
                        <lucide-icon
                          [img]="MapPinIcon"
                          class="w-4 h-4 text-navy-400"
                        />
                        <span class="font-mono text-sm"
                          >{{ alert.position.lat.toFixed(4) }},
                          {{ alert.position.lng.toFixed(4) }}</span
                        >
                      </div>
                    } @else {
                      <span class="text-navy-500 dark:text-navy-400">-</span>
                    }
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewAlert(alert)"
                        aria-label="Ver alerta"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (alert.status === "active") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="acknowledgeAlert(alert)"
                          aria-label="Reconocer alerta"
                        >
                          <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="resolveAlert(alert)"
                          aria-label="Resolver alerta"
                        >
                          <lucide-icon
                            [img]="CheckCircleIcon"
                            class="w-4 h-4"
                          />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="dismissAlert(alert)"
                        aria-label="Descartar alerta"
                      >
                        <lucide-icon [img]="XIcon" class="w-4 h-4" />
                      </rtp-button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="9"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="BellIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron alertas</p>
                    @if (
                      searchTerm() ||
                      severityFilter() ||
                      statusFilter() ||
                      typeFilter()
                    ) {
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
              Mostrando {{ (currentPage() - 1) * pageSize + 1 }} -
              {{ Math.min(currentPage() * pageSize, filteredAlerts().length) }}
              de {{ filteredAlerts().length }}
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
export class AlertsComponent {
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
  readonly BellIcon = Bell;
  readonly FlagIcon = Flag;
  readonly XIcon = X;
  readonly InfoIcon = Info;
  readonly ShieldIcon = Shield;
  readonly ZapIcon = Zap;
  readonly MessageSquareIcon = MessageSquare;
  readonly CheckIcon = CheckCircle2;
  readonly WrenchIcon = Wrench;
  readonly SettingsIcon = Settings;
  readonly ThermometerIcon = Thermometer;
  readonly BatteryIcon = Battery;
  readonly ClockIcon = Clock;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly MapPinIcon = MapPin;
  readonly FuelIcon = Fuel;
  readonly CpuIcon = Cpu;
  readonly WifiIcon = Wifi;
  readonly HelpCircleIcon = HelpCircle;

  searchTerm = signal("");
  severityFilter = signal<"info" | "warning" | "critical" | "">("");
  statusFilter = signal<
    "active" | "acknowledged" | "resolved" | "dismissed" | ""
  >("");
  typeFilter = signal<
    | "speed"
    | "geofence"
    | "fuel"
    | "maintenance"
    | "engine"
    | "battery"
    | "signal"
    | "temperature"
    | "idle"
    | "other"
    | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;

  alerts = signal<MaintenanceAlert[]>([
    {
      id: "ALT-001",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      type: "speed",
      severity: "critical",
      status: "active",
      title: "Exceso de velocidad",
      message: "Vehículo a 95 km/h en zona de 80 km/h",
      timestamp: "2024-12-15T10:15:00Z",
      position: { lat: 40.4168, lng: -3.7038 },
      metadata: { speed: 95, limit: 80 },
      createdAt: "2024-12-15T10:15:00Z",
      updatedAt: "2024-12-15T10:15:00Z",
    },
    {
      id: "ALT-002",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      type: "geofence",
      severity: "critical",
      status: "active",
      title: "Salida de geocerca",
      message: "Vehículo salió de zona permitida: Zona Industrial Sur",
      timestamp: "2024-12-15T07:45:00Z",
      position: { lat: 37.3891, lng: -5.9845 },
      metadata: { geofenceId: "GF-001", geofenceName: "Zona Industrial Sur" },
      createdAt: "2024-12-15T07:45:00Z",
      updatedAt: "2024-12-15T07:45:00Z",
    },
    {
      id: "ALT-003",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      type: "fuel",
      severity: "warning",
      status: "acknowledged",
      title: "Combustible bajo",
      message: "Nivel de combustible al 12%",
      timestamp: "2024-12-15T09:00:00Z",
      position: { lat: 37.3891, lng: -5.9845 },
      metadata: { fuelLevel: 12 },
      createdAt: "2024-12-15T09:00:00Z",
      updatedAt: "2024-12-15T09:30:00Z",
      acknowledgedAt: "2024-12-15T09:30:00Z",
      acknowledgedBy: "OP-001",
    },
    {
      id: "ALT-004",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      type: "maintenance",
      severity: "warning",
      status: "active",
      title: "Mantenimiento programado",
      message: "Mantenimiento preventivo vencido en 200km",
      timestamp: "2024-12-15T08:00:00Z",
      metadata: { kmUntilMaintenance: 200 },
      createdAt: "2024-12-15T08:00:00Z",
      updatedAt: "2024-12-15T08:00:00Z",
    },
    {
      id: "ALT-005",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      type: "engine",
      severity: "critical",
      status: "resolved",
      title: "Temperatura motor alta",
      message: "Temperatura de refrigerante a 105°C",
      timestamp: "2024-12-15T06:30:00Z",
      metadata: { temperature: 105 },
      createdAt: "2024-12-15T06:30:00Z",
      updatedAt: "2024-12-15T06:45:00Z",
      resolvedAt: "2024-12-15T06:45:00Z",
      resolvedBy: "OP-002",
    },
  ]);

  filteredAlerts = computed(() => {
    let result = this.alerts();
    const term = this.searchTerm().toLowerCase();
    const severity = this.severityFilter();
    const status = this.statusFilter();
    const type = this.typeFilter();

    if (term) {
      result = result.filter(
        (a: any) =>
          a.title.toLowerCase().includes(term) ||
          a.message.toLowerCase().includes(term) ||
          a.vehiclePlate.toLowerCase().includes(term) ||
          a.id.toLowerCase().includes(term),
      );
    }
    if (severity) {
      result = result.filter((a: any) => a.severity === severity);
    }
    if (status) {
      result = result.filter((a: any) => a.status === status);
    }
    if (type) {
      result = result.filter((a: any) => a.type === type);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  });

  paginatedAlerts = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredAlerts().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredAlerts().length / this.pageSize),
  );

  criticalActiveCount = computed(
    () =>
      this.alerts().filter(
        (a: any) => a.severity === "critical" && a.status === "active",
      ).length,
  );
  pendingCount = computed(
    () =>
      this.alerts().filter(
        (a: any) => a.status === "active" || a.status === "acknowledged",
      ).length,
  );
  resolvedLast24h = computed(() => {
    const now = new Date();
    const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    return this.alerts().filter(
      (a: any) => a.status === "resolved" && new Date(a.resolvedAt) >= dayAgo,
    ).length;
  });

  filterAlerts() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  refreshAlerts() {
    console.log("Refresh alerts");
  }

  viewAlert(alert: any) {
    console.log("View alert", alert);
  }

  acknowledgeAlert(alert: any) {
    console.log("Acknowledge alert", alert);
  }

  resolveAlert(alert: any) {
    console.log("Resolve alert", alert);
  }

  dismissAlert(alert: any) {
    console.log("Dismiss alert", alert);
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
      speed: "badge-info",
      geofence: "badge-error",
      fuel: "badge-warning",
      maintenance: "badge-info",
      engine: "badge-info",
      battery: "badge-warning",
      signal: "badge-info",
      temperature: "badge-error",
      idle: "badge-warning",
      other: "badge-neutral",
    };
    return classes[type] || "badge-neutral";
  }

  getTypeIcon(type: string) {
    const icons: Record<string, any> = {
      speed: this.ZapIcon,
      geofence: this.ShieldIcon,
      fuel: this.FuelIcon,
      maintenance: this.WrenchIcon,
      engine: this.CpuIcon,
      battery: this.BatteryIcon,
      signal: this.WifiIcon,
      temperature: this.ThermometerIcon,
      idle: this.ClockIcon,
      other: this.HelpCircleIcon,
    };
    return icons[type] || this.AlertTriangleIcon;
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      speed: "Velocidad",
      geofence: "Geocerca",
      fuel: "Combustible",
      maintenance: "Mantenimiento",
      engine: "Motor",
      battery: "Batería",
      signal: "Señal",
      temperature: "Temperatura",
      idle: "Ralentí",
      other: "Otro",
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

  getSeverityIcon(severity: string) {
    const icons: Record<string, any> = {
      info: this.InfoIcon,
      warning: this.AlertTriangleIcon,
      critical: this.AlertTriangleIcon,
    };
    return icons[severity] || this.AlertTriangleIcon;
  }

  getSeverityLabel(severity: string): string {
    const labels: Record<string, string> = {
      info: "Info",
      warning: "Advertencia",
      critical: "Crítica",
    };
    return labels[severity] || severity;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-error",
      acknowledged: "badge-warning",
      resolved: "badge-success",
      dismissed: "badge-neutral",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activa",
      acknowledged: "Reconocida",
      resolved: "Resuelta",
      dismissed: "Descartada",
    };
    return labels[status] || status;
  }
}
