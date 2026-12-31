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
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type DeviceStatus =
  "online" | "offline" | "warning" | "maintenance" | "unknown";
type DeviceType = "gps" | "obd" | "camera" | "sensor" | "tracker" | "tablet";

interface TelemetryDevice {
  id: string;
  serialNumber: string;
  name: string;
  type: DeviceType;
  status: DeviceStatus;
  vehicleId?: string;
  vehiclePlate?: string;
  lastSeen: string;
  batteryLevel: number;
  signalStrength: number;
  firmwareVersion: string;
  lastFirmwareUpdate: string;
  imei?: string;
  iccid?: string;
  apn?: string;
  location?: { lat: number; lng: number };
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-telemetry-devices",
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
              Dispositivos de Telemetría
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona dispositivos GPS, OBD y sensores
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateDeviceModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo dispositivo
        </rtp-button>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="WifiIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total dispositivos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ devices().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">En línea</p>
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
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="AlertTriangleIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Advertencias
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ warningCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="XCircleIcon" class="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Desconectados
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ offlineCount() }}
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
              placeholder="Buscar dispositivos..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterDevices()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterDevices()"
              >
                <option value="">Todos los estados</option>
                <option value="online">En línea</option>
                <option value="offline">Desconectado</option>
                <option value="warning">Advertencia</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="unknown">Desconocido</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterDevices()"
              >
                <option value="">Todos los tipos</option>
                <option value="gps">GPS</option>
                <option value="obd">OBD</option>
                <option value="camera">Cámara</option>
                <option value="sensor">Sensor</option>
                <option value="tracker">Tracker</option>
                <option value="tablet">Tablet</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Devices Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Dispositivo</th>
                <th>Tipo</th>
                <th>Vehículo</th>
                <th>Estado</th>
                <th>Última conexión</th>
                <th>Batería</th>
                <th>Señal</th>
                <th>Firmware</th>
                <th>Ubicación</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (device of paginatedDevices(); track device.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ device.name }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ device.serialNumber }}
                    </p>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTypeBadgeClass(device.type)"
                    >
                      {{ getTypeLabel(device.type) }}
                    </span>
                  </td>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ device.vehiclePlate || "-" }}
                    </p>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ device.vehicleId || "-" }}
                    </p>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(device.status)"
                    >
                      {{ getStatusLabel(device.status) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDateTime(device.lastSeen) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <lucide-icon
                        [img]="BatteryIcon"
                        class="w-4 h-4 text-navy-400"
                      />
                      <span class="font-mono">{{ device.batteryLevel }}%</span>
                    </div>
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <lucide-icon
                        [img]="SignalIcon"
                        class="w-4 h-4 text-navy-400"
                      />
                      <span class="font-mono"
                        >{{ device.signalStrength }}%</span
                      >
                    </div>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400 font-mono">
                    {{ device.firmwareVersion }}
                  </td>
                  <td>
                    @if (device.location) {
                      <div class="flex items-center gap-2">
                        <lucide-icon
                          [img]="MapPinIcon"
                          class="w-4 h-4 text-navy-400"
                        />
                        <span class="text-navy-600 dark:text-navy-400"
                          >{{ device.location.lat.toFixed(4) }},
                          {{ device.location.lng.toFixed(4) }}</span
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
                        (click)="viewDevice(device)"
                        aria-label="Ver dispositivo"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editDevice(device)"
                        aria-label="Editar dispositivo"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="sendCommand(device)"
                        aria-label="Enviar comando"
                      >
                        <lucide-icon [img]="SendIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteDevice(device)"
                        aria-label="Eliminar dispositivo"
                      >
                        <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                      </rtp-button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="10"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="WifiIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron dispositivos</p>
                    @if (searchTerm() || statusFilter() || typeFilter()) {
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
                Math.min(currentPage() * pageSize(), filteredDevices().length)
              }}
              de {{ filteredDevices().length }}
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
export class DevicesComponent {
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
  readonly WifiIcon = Wifi;
  readonly SignalIcon = Signal;
  readonly BatteryIcon = Battery;
  readonly MapPinIcon = MapPin;
  readonly SendIcon = Truck; // placeholder
  readonly BatteryIcon2 = Battery;
  readonly SignalIcon2 = Signal;
  readonly MapPinIcon2 = MapPin;

  searchTerm = signal("");
  statusFilter = signal<
    "online" | "offline" | "warning" | "maintenance" | "unknown" | ""
  >("");
  typeFilter = signal<
    "gps" | "obd" | "camera" | "sensor" | "tracker" | "tablet" | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;

  devices = signal([
    {
      id: "DEV-001",
      serialNumber: "GPS-2024-001",
      name: "Tracker GPS Principal",
      type: "gps",
      status: "online",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      lastSeen: "2024-12-15T10:30:00Z",
      batteryLevel: 85,
      signalStrength: 92,
      firmwareVersion: "2.4.1",
      lastFirmwareUpdate: "2024-11-15",
      imei: "356938035643809",
      iccid: "8934071234567890123",
      apn: "internet.movistar.es",
      location: { lat: 40.4168, lng: -3.7038 },
      notes: "Tracker principal flota Madrid",
      createdAt: "2024-01-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "DEV-002",
      serialNumber: "OBD-2024-001",
      name: "OBD-II Scanner Flota",
      type: "obd",
      status: "online",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      lastSeen: "2024-12-15T10:25:00Z",
      batteryLevel: 100,
      signalStrength: 88,
      firmwareVersion: "3.2.0",
      lastFirmwareUpdate: "2024-11-20",
      notes: "OBD-II conectado a puerto diagnóstico",
      createdAt: "2024-02-10",
      updatedAt: "2024-12-15",
    },
    {
      id: "DEV-003",
      serialNumber: "CAM-2024-001",
      name: "Cámara Frontal",
      type: "camera",
      status: "online",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      lastSeen: "2024-12-15T10:20:00Z",
      batteryLevel: 92,
      signalStrength: 85,
      firmwareVersion: "1.5.3",
      lastFirmwareUpdate: "2024-11-01",
      notes: "Cámara frontal con IA",
      createdAt: "2024-03-01",
      updatedAt: "2024-12-14",
    },
    {
      id: "DEV-004",
      serialNumber: "SEN-2024-001",
      name: "Sensor Temperatura Carga",
      type: "sensor",
      status: "warning",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      lastSeen: "2024-12-15T09:00:00Z",
      batteryLevel: 45,
      signalStrength: 60,
      firmwareVersion: "2.1.0",
      lastFirmwareUpdate: "2024-10-15",
      notes: "Batería baja",
      createdAt: "2024-04-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "DEV-005",
      serialNumber: "GPS-2024-002",
      name: "Tracker GPS Reserva",
      type: "tracker",
      status: "offline",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      lastSeen: "2024-12-10T14:30:00Z",
      batteryLevel: 12,
      signalStrength: 15,
      firmwareVersion: "2.3.5",
      lastFirmwareUpdate: "2024-10-01",
      notes: "Batería agotada",
      createdAt: "2024-05-01",
      updatedAt: "2024-12-10",
    },
  ]);

  filteredDevices = computed(() => {
    let result = this.devices();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();

    if (term) {
      result = result.filter(
        (d: any) =>
          d.name.toLowerCase().includes(term) ||
          d.serialNumber.toLowerCase().includes(term) ||
          d.vehiclePlate?.toLowerCase().includes(term) ||
          d.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((d: any) => d.status === status);
    }
    if (type) {
      result = result.filter((d: any) => d.type === type);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.lastSeen).getTime() - new Date(a.lastSeen).getTime(),
    );
  });

  paginatedDevices = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredDevices().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredDevices().length / this.pageSize),
  );

  onlineCount = computed(
    () => this.devices().filter((d: any) => d.status === "online").length,
  );
  warningCount = computed(
    () => this.devices().filter((d: any) => d.status === "warning").length,
  );
  offlineCount = computed(
    () => this.devices().filter((d: any) => d.status === "offline").length,
  );

  filterDevices() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateDeviceModal() {
    console.log("Create device modal");
  }

  viewDevice(device: any) {
    console.log("View device", device);
  }

  editDevice(device: any) {
    console.log("Edit device", device);
  }

  sendCommand(device: any) {
    console.log("Send command", device);
  }

  deleteDevice(device: any) {
    console.log("Delete device", device);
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

  formatDate(dateStr: string): string {
    try {
      return new Date(dateStr).toLocaleDateString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  getTypeBadgeClass(type: string): string {
    const classes: Record<string, string> = {
      gps: "badge-info",
      obd: "badge-success",
      camera: "badge-info",
      sensor: "badge-warning",
      tracker: "badge-info",
      tablet: "badge-info",
    };
    return classes[type] || "badge-neutral";
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      gps: "GPS",
      obd: "OBD-II",
      camera: "Cámara",
      sensor: "Sensor",
      tracker: "Tracker",
      tablet: "Tablet",
    };
    return labels[type] || type;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      online: "badge-success",
      offline: "badge-error",
      warning: "badge-warning",
      maintenance: "badge-info",
      unknown: "badge-neutral",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      online: "En línea",
      offline: "Desconectado",
      warning: "Advertencia",
      maintenance: "Mantenimiento",
      unknown: "Desconocido",
    };
    return labels[status] || status;
  }
}
