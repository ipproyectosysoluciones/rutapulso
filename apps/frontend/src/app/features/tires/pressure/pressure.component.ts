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
  Gauge,
  BarChart2,
  Truck as TruckIcon,
  CheckCircle as CheckCircleIcon,
  AlertTriangle as AlertTriangleIcon,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type PressureAlertStatus = "ok" | "low" | "high" | "critical";

interface TirePressure {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  tirePosition: "FL" | "FR" | "RL" | "RR" | "spare";
  currentPressure: number;
  targetPressure: number;
  unit: "bar" | "psi";
  status: PressureAlertStatus;
  temperature: number;
  lastCheckDate: string;
  nextCheckDate: string;
  sensorId?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-tires-pressure",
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
              Presión de Neumáticos
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Monitorea y gestiona la presión de los neumáticos
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreatePressureModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva medición
        </rtp-button>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="GaugeIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total mediciones
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ pressures().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">OK</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ okCount() }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Alertas</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ alertCount() }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Críticas</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ criticalCount() }}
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
              placeholder="Buscar mediciones..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterPressures()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterPressures()"
              >
                <option value="">Todos los estados</option>
                <option value="ok">OK</option>
                <option value="low">Baja</option>
                <option value="high">Alta</option>
                <option value="critical">Crítica</option>
              </select>
              <select
                class="input"
                [(ngModel)]="unitFilter"
                (ngModelChange)="filterPressures()"
              >
                <option value="">Todas las unidades</option>
                <option value="bar">bar</option>
                <option value="psi">psi</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Pressures Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Registro</th>
                <th>Vehículo</th>
                <th>Posición</th>
                <th>Presión actual</th>
                <th>Presión objetivo</th>
                <th>Diferencia</th>
                <th>Temp (°C)</th>
                <th>Estado</th>
                <th>Última revisión</th>
                <th>Próxima revisión</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (pressure of paginatedPressures(); track pressure.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ pressure.id }}
                    </p>
                  </td>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ pressure.vehiclePlate }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ pressure.vehicleId }}
                    </p>
                  </td>
                  <td>
                    <span class="badge badge-info badge-sm">{{
                      pressure.tirePosition
                    }}</span>
                  </td>
                  <td class="font-mono font-bold">
                    {{ pressure.currentPressure }} {{ pressure.unit }}
                  </td>
                  <td class="font-mono">
                    {{ pressure.targetPressure }} {{ pressure.unit }}
                  </td>
                  <td
                    class="font-mono"
                    [class.text-red-600]="
                      pressure.currentPressure < pressure.targetPressure
                    "
                    [class.text-green-600]="
                      pressure.currentPressure >= pressure.targetPressure
                    "
                  >
                    {{
                      pressure.currentPressure - pressure.targetPressure > 0
                        ? "+"
                        : ""
                    }}{{ pressure.currentPressure - pressure.targetPressure }}
                    {{ pressure.unit }}
                  </td>
                  <td class="font-mono text-center">
                    {{ pressure.temperature }}°C
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(pressure.status)"
                    >
                      {{ getStatusLabel(pressure.status) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(pressure.lastCheckDate) }}
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(pressure.nextCheckDate) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewPressure(pressure)"
                        aria-label="Ver presión"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editPressure(pressure)"
                        aria-label="Editar presión"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (
                        pressure.status === "low" || pressure.status === "high"
                      ) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="adjustPressure(pressure)"
                          aria-label="Ajustar presión"
                        >
                          <lucide-icon [img]="GaugeIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deletePressure(pressure)"
                        aria-label="Eliminar registro"
                      >
                        <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                      </rtp-button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="11"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="GaugeIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron registros de presión</p>
                    @if (searchTerm() || statusFilter() || unitFilter()) {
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
                Math.min(currentPage() * pageSize(), filteredPressures().length)
              }}
              de {{ filteredPressures().length }}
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
export class PressureComponent {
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
  readonly GaugeIcon = Gauge;
  readonly BarChartIcon = BarChart2;
  readonly CheckCircleIcon = CheckCircleIcon;
  readonly AlertTriangleIcon = AlertTriangleIcon;

  searchTerm = signal("");
  statusFilter = signal<"ok" | "low" | "high" | "critical" | "">("");
  unitFilter = signal<"bar" | "psi" | "">("");
  currentPage = signal(1);
  pageSize = 20;

  pressures = signal([
    {
      id: "PRS-001",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      tirePosition: "FL",
      currentPressure: 8.5,
      targetPressure: 9.0,
      unit: "bar",
      status: "low",
      temperature: 25,
      lastCheckDate: "2024-12-15",
      nextCheckDate: "2024-12-22",
      sensorId: "SEN-001",
      notes: "Ligeramente baja",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "PRS-002",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      tirePosition: "FR",
      currentPressure: 9.0,
      targetPressure: 9.0,
      unit: "bar",
      status: "ok",
      temperature: 26,
      lastCheckDate: "2024-12-15",
      nextCheckDate: "2024-12-22",
      sensorId: "SEN-002",
      notes: "",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "PRS-003",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      tirePosition: "RL",
      currentPressure: 8.2,
      targetPressure: 9.0,
      unit: "bar",
      status: "low",
      temperature: 24,
      lastCheckDate: "2024-12-14",
      nextCheckDate: "2024-12-21",
      sensorId: "SEN-003",
      notes: "Revisar fuga",
      createdAt: "2024-12-14",
      updatedAt: "2024-12-14",
    },
    {
      id: "PRS-004",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      tirePosition: "RR",
      currentPressure: 9.5,
      targetPressure: 9.0,
      unit: "bar",
      status: "high",
      temperature: 27,
      lastCheckDate: "2024-12-15",
      nextCheckDate: "2024-12-22",
      sensorId: "SEN-004",
      notes: "Sobrepresión",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "PRS-005",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      tirePosition: "FL",
      currentPressure: 7.5,
      targetPressure: 8.5,
      unit: "bar",
      status: "critical",
      temperature: 30,
      lastCheckDate: "2024-12-15",
      nextCheckDate: "2024-12-16",
      sensorId: "SEN-005",
      notes: "Fuga detectada - URGENTE",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
  ]);

  filteredPressures = computed(() => {
    let result = this.pressures();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const unit = this.unitFilter();

    if (term) {
      result = result.filter(
        (p: any) =>
          p.id.toLowerCase().includes(term) ||
          p.vehiclePlate.toLowerCase().includes(term) ||
          p.vehicleId.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((p: any) => p.status === status);
    }
    if (unit) {
      result = result.filter((p: any) => p.unit === unit);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.lastCheckDate).getTime() -
        new Date(a.lastCheckDate).getTime(),
    );
  });

  paginatedPressures = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredPressures().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredPressures().length / this.pageSize),
  );

  okCount = computed(
    () => this.pressures().filter((p: any) => p.status === "ok").length,
  );
  alertCount = computed(
    () =>
      this.pressures().filter(
        (p: any) => p.status === "low" || p.status === "high",
      ).length,
  );
  criticalCount = computed(
    () => this.pressures().filter((p: any) => p.status === "critical").length,
  );

  filterPressures() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreatePressureModal() {
    console.log("Create pressure modal");
  }

  viewPressure(pressure: any) {
    console.log("View pressure", pressure);
  }

  editPressure(pressure: any) {
    console.log("Edit pressure", pressure);
  }

  adjustPressure(pressure: any) {
    console.log("Adjust pressure", pressure);
  }

  deletePressure(pressure: any) {
    console.log("Delete pressure", pressure);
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

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      ok: "badge-success",
      low: "badge-warning",
      high: "badge-error",
      critical: "badge-error",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      ok: "OK",
      low: "Baja",
      high: "Alta",
      critical: "Crítica",
    };
    return labels[status] || status;
  }
}
