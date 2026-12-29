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
  Wifi,
  Signal,
  Battery,
  MapPin,
  Zap,
  Activity,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type LiveTelemetryStatus = "active" | "idle" | "moving" | "stopped" | "offline";

interface LiveTelemetry {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  driverId?: string;
  driverName?: string;
  status: LiveTelemetryStatus;
  position: { lat: number; lng: number };
  speed: number;
  heading: number;
  altitude: number;
  odometer: number;
  fuelLevel: number;
  engineTemp: number;
  engineRpm: number;
  lastUpdate: string;
  alerts: string[];
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-telemetry-live",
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
              Telemetría en Vivo
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Monitoreo en tiempo real de la flota
            </p>
          </div>
        </div>
        <rtp-button variant="secondary" (click)="refreshLiveData()">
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
              <lucide-icon [img]="TruckIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total vehículos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ liveData().length }}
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
                [img]="ActivityIcon"
                class="w-6 h-6 text-green-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                En movimiento
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ movingCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="WifiIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Conectados</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ onlineCount() }}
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
                Alertas activas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ alertCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Live Map Placeholder -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <h3
            class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-4"
          >
            Mapa en Tiempo Real
          </h3>
          <div
            class="aspect-video bg-navy-100 dark:bg-navy-800 rounded-lg flex items-center justify-center"
          >
            <div class="text-center text-navy-500 dark:text-navy-400">
              <lucide-icon
                [img]="MapPinIcon"
                class="w-16 h-16 mx-auto mb-4 text-navy-300 dark:text-navy-600"
              />
              <p class="text-lg font-medium">Mapa en tiempo real</p>
              <p class="text-sm text-navy-400 dark:text-navy-500 mt-2">
                Integración con Mapbox/Google Maps pendiente
              </p>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Live Data Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Vehículo</th>
                <th>Estado</th>
                <th>Ubicación</th>
                <th>Velocidad (km/h)</th>
                <th>Dirección</th>
                <th>Combustible</th>
                <th>Última actualización</th>
                <th>Alertas</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (telemetry of paginatedLiveData(); track telemetry.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ telemetry.vehiclePlate }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ telemetry.id }}
                    </p>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(telemetry.status)"
                    >
                      {{ getStatusLabel(telemetry.status) }}
                    </span>
                  </td>
                  <td class="font-mono text-sm">
                    {{ telemetry.position.lat.toFixed(4) }},
                    {{ telemetry.position.lng.toFixed(4) }}
                  </td>
                  <td class="font-mono font-bold">{{ telemetry.speed }}</td>
                  <td>{{ telemetry.heading }}°</td>
                  <td class="font-mono">{{ telemetry.fuelLevel }}%</td>
                  <td class="whitespace-nowrap">
                    {{ formatDateTime(telemetry.lastUpdate) }}
                  </td>
                  <td>
                    <span class="badge badge-warning">{{
                      telemetry.alerts.length
                    }}</span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewTelemetry(telemetry)"
                        aria-label="Ver telemetría"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="sendCommand(telemetry)"
                        aria-label="Enviar comando"
                      >
                        <lucide-icon [img]="ZapIcon" class="w-4 h-4" />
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
                      [img]="TruckIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No hay datos de telemetría en vivo</p>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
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
export class LiveTelemetryComponent {
  readonly TruckIcon = Truck;
  readonly WifiIcon = Wifi;
  readonly SignalIcon = Signal;
  readonly BatteryIcon = Battery;
  readonly MapPinIcon = MapPin;
  readonly ZapIcon = Zap;
  readonly ActivityIcon = Activity;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly ZapIcon2 = Zap;
  readonly EyeIcon = Eye;

  liveData = signal([
    {
      id: "LIVE-001",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      status: "moving",
      position: { lat: 40.4168, lng: -3.7038 },
      speed: 85,
      heading: 45,
      altitude: 650,
      odometer: 45000,
      fuelLevel: 75,
      engineTemp: 92,
      engineRpm: 1800,
      lastUpdate: "2024-12-15T10:30:00Z",
      alerts: ["Mantenimiento en 500km"],
      createdAt: "2024-01-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "LIVE-002",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      status: "moving",
      position: { lat: 41.3851, lng: 2.1734 },
      speed: 92,
      heading: 120,
      altitude: 50,
      odometer: 52000,
      fuelLevel: 45,
      engineTemp: 88,
      engineRpm: 2100,
      lastUpdate: "2024-12-15T10:25:00Z",
      alerts: [],
      createdAt: "2024-03-20",
      updatedAt: "2024-12-15",
    },
    {
      id: "LIVE-003",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      status: "idle",
      position: { lat: 37.3891, lng: -5.9845 },
      speed: 0,
      heading: 0,
      altitude: 10,
      odometer: 65000,
      fuelLevel: 15,
      engineTemp: 40,
      engineRpm: 0,
      lastUpdate: "2024-12-15T09:00:00Z",
      alerts: ["Combustible bajo"],
      createdAt: "2024-07-10",
      updatedAt: "2024-12-15",
    },
    {
      id: "LIVE-004",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      status: "offline",
      position: { lat: 43.263, lng: -2.935 },
      speed: 0,
      heading: 0,
      altitude: 100,
      odometer: 120000,
      fuelLevel: 0,
      engineTemp: 20,
      engineRpm: 0,
      lastUpdate: "2024-12-14T18:00:00Z",
      alerts: ["Desconectado"],
      createdAt: "2024-07-10",
      updatedAt: "2024-12-14",
    },
  ]);

  filteredLiveData = computed(() => this.liveData());

  paginatedLiveData = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredLiveData().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredLiveData().length / this.pageSize),
  );

  movingCount = computed(
    () => this.liveData().filter((d: any) => d.status === "moving").length,
  );
  onlineCount = computed(
    () => this.liveData().filter((d: any) => d.status !== "offline").length,
  );
  alertCount = computed(() =>
    this.liveData().reduce((sum: number, d: any) => sum + d.alerts.length, 0),
  );

  currentPage = signal(1);
  pageSize = 20;

  filterLiveData() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  refreshLiveData() {
    console.log("Refresh live data");
  }

  viewTelemetry(telemetry: any) {
    console.log("View telemetry", telemetry);
  }

  sendCommand(telemetry: any) {
    console.log("Send command", telemetry);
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

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      moving: "badge-success",
      idle: "badge-warning",
      stopped: "badge-neutral",
      offline: "badge-error",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      moving: "En movimiento",
      idle: "Detenido",
      stopped: "Parado",
      offline: "Desconectado",
    };
    return labels[status] || status;
  }
}
