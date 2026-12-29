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
  Calendar as CalendarIcon,
  Wrench,
  Settings,
  Clock,
  AlertCircle,
  CheckCircle2,
  X,
  PlusCircle,
  MinusCircle,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type MaintenancePlanType = "time" | "distance" | "engine_hours" | "mixed";
type MaintenancePlanStatus = "active" | "inactive" | "draft";

interface MaintenancePlan {
  id: string;
  name: string;
  description: string;
  type: MaintenancePlanType;
  status: MaintenancePlanStatus;
  intervalValue: number;
  intervalUnit: string;
  applicableVehicleTypes: string[];
  tasks: PlanTask[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

interface PlanTask {
  id: string;
  name: string;
  description: string;
  estimatedDuration: number;
  parts: { partId: string; quantity: number }[];
  requiredSkills: string[];
}

@Component({
  selector: "rtp-maintenance-plans",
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
              Planes de Mantenimiento
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona planes de mantenimiento preventivo
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreatePlanModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo plan
        </rtp-button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="SettingsIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total planes
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ plans().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Activos</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ activeCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ClockIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Borradores</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ draftCount() }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Inactivos</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ inactiveCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar planes..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterPlans()"
              class="flex-1"
            />
            <select
              class="input"
              [(ngModel)]="statusFilter"
              (ngModelChange)="filterPlans()"
            >
              <option value="">Todos los estados</option>
              <option value="active">Activos</option>
              <option value="inactive">Inactivos</option>
              <option value="draft">Borradores</option>
            </select>
            <select
              class="input"
              [(ngModel)]="typeFilter"
              (ngModelChange)="filterPlans()"
            >
              <option value="">Todos los tipos</option>
              <option value="time">Tiempo</option>
              <option value="distance">Distancia</option>
              <option value="engine_hours">Horas motor</option>
              <option value="mixed">Mixto</option>
            </select>
          </div>
        </div>
      </rtp-card>

      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Plan</th>
                <th>Tipo</th>
                <th>Intervalo</th>
                <th>Vehículos aplicables</th>
                <th>Tareas</th>
                <th>Estado</th>
                <th>Creado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (plan of paginatedPlans(); track plan.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ plan.name }}
                    </p>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ plan.description }}
                    </p>
                  </td>
                  <td>
                    <span class="badge" [class]="getTypeBadgeClass(plan.type)">
                      {{ getTypeLabel(plan.type) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <lucide-icon
                        [img]="getTypeIcon(plan.type)"
                        class="w-4 h-4 text-navy-400"
                      />
                      <span
                        >{{ plan.intervalValue }} {{ plan.intervalUnit }}</span
                      >
                    </div>
                  </td>
                  <td>
                    <div class="flex flex-wrap gap-1">
                      @for (type of plan.applicableVehicleTypes; track type) {
                        <span class="badge badge-neutral badge-sm">{{
                          type
                        }}</span>
                      }
                    </div>
                  </td>
                  <td>{{ plan.tasks.length }}</td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(plan.status)"
                    >
                      {{ getStatusLabel(plan.status) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(plan.createdAt) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewPlan(plan)"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editPlan(plan)"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (plan.status === "active") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="deactivatePlan(plan)"
                          class="text-amber-600"
                        >
                          <lucide-icon [img]="PauseIcon" class="w-4 h-4" />
                        </rtp-button>
                      } @else {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="activatePlan(plan)"
                          class="text-green-600"
                        >
                          <lucide-icon [img]="PlayIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="8"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="SettingsIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron planes</p>
                    @if (searchTerm() || statusFilter() || typeFilter()) {
                      <p class="text-sm mt-1">Intenta ajustar los filtros</p>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (totalPages() > 1) {
          <div
            class="p-4 border-t border-navy-200 dark:border-navy-700 flex items-center justify-between"
          >
            <p class="text-sm text-navy-600 dark:text-navy-400">
              Mostrando {{ (currentPage() - 1) * pageSize + 1 }} -
              {{ Math.min(currentPage() * pageSize, filteredPlans().length) }}
              de {{ filteredPlans().length }}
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
export class PlansComponent {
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
  readonly SettingsIcon = Settings;
  readonly ClockIcon = Clock;
  readonly AlertCircleIcon = AlertCircle;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly XIcon = X;
  readonly PlusCircleIcon = PlusCircle;
  readonly MinusCircleIcon = MinusCircle;
  readonly WrenchIcon = Wrench;
  readonly PlayIcon = CheckCircle2;
  readonly PauseIcon = AlertCircle;

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "draft" | "">("");
  typeFilter = signal<"time" | "distance" | "engine_hours" | "mixed" | "">("");
  currentPage = signal(1);
  pageSize = 10;

  plans = signal<MaintenancePlan[]>([
    {
      id: "PLN-001",
      name: "Mantenimiento Preventivo 10k km",
      description:
        "Cambio de aceite, filtros y revisión general cada 10.000 km",
      type: "distance",
      status: "active",
      intervalValue: 10000,
      intervalUnit: "km",
      applicableVehicleTypes: ["Camión", "Furgoneta", "Autobús"],
      tasks: [
        {
          id: "TSK-001",
          name: "Cambio de aceite",
          description: "Drenar aceite usado y rellenar con nuevo",
          estimatedDuration: 30,
          parts: [
            { partId: "PRT-001", quantity: 1 },
            { partId: "PRT-002", quantity: 1 },
          ],
          requiredSkills: ["Mecánico"],
        },
        {
          id: "TSK-002",
          name: "Cambio filtro aceite",
          description: "Reemplazar filtro de aceite",
          estimatedDuration: 15,
          parts: [{ partId: "PRT-003", quantity: 1 }],
          requiredSkills: ["Mecánico"],
        },
        {
          id: "TSK-003",
          name: "Revisión niveles",
          description: "Verificar líquido refrigerante, frenos, dirección",
          estimatedDuration: 20,
          parts: [],
          requiredSkills: ["Mecánico"],
        },
      ],
      createdAt: "2024-01-15",
      updatedAt: "2024-06-20",
      createdBy: "ADM-001",
    },
    {
      id: "PLN-002",
      name: "Mantenimiento Mensual",
      description: "Inspección mensual de seguridad y niveles",
      type: "time",
      status: "active",
      intervalValue: 1,
      intervalUnit: "mes",
      applicableVehicleTypes: ["Todos"],
      tasks: [
        {
          id: "TSK-004",
          name: "Inspección visual",
          description: "Revisar neumáticos, luces, carrocería",
          estimatedDuration: 45,
          parts: [],
          requiredSkills: ["Técnico"],
        },
        {
          id: "TSK-005",
          name: "Niveles líquidos",
          description: "Aceite, refrigerante, frenos, limpiaparabrisas",
          estimatedDuration: 15,
          parts: [],
          requiredSkills: ["Técnico"],
        },
      ],
      createdAt: "2024-02-01",
      updatedAt: "2024-02-01",
      createdBy: "ADM-001",
    },
    {
      id: "PLN-003",
      name: "Mantenimiento 500h Motor",
      description: "Servicio cada 500 horas de motor para equipos pesados",
      type: "engine_hours",
      status: "draft",
      intervalValue: 500,
      intervalUnit: "horas",
      applicableVehicleTypes: ["Camión", "Maquinaria"],
      tasks: [],
      createdAt: "2024-11-10",
      updatedAt: "2024-11-10",
      createdBy: "ADM-002",
    },
  ]);

  filteredPlans = computed(() => {
    let result = this.plans();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();

    if (term) {
      result = result.filter(
        (p: any) =>
          p.name.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term) ||
          p.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((p: any) => p.status === status);
    }
    if (type) {
      result = result.filter((p: any) => p.type === type);
    }

    return result;
  });

  paginatedPlans = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredPlans().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredPlans().length / this.pageSize),
  );

  activeCount = computed(
    () => this.plans().filter((p: any) => p.status === "active").length,
  );
  draftCount = computed(
    () => this.plans().filter((p: any) => p.status === "draft").length,
  );
  inactiveCount = computed(
    () => this.plans().filter((p: any) => p.status === "inactive").length,
  );

  filterPlans() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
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
      time: "badge-info",
      distance: "badge-warning",
      engine_hours: "badge-error",
      mixed: "badge-neutral",
    };
    return classes[type] || "badge-neutral";
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      time: "Tiempo",
      distance: "Distancia",
      engine_hours: "Horas motor",
      mixed: "Mixto",
    };
    return labels[type] || type;
  }

  getTypeIcon(type: string) {
    const icons: Record<string, any> = {
      time: this.ClockIcon,
      distance: this.WrenchIcon,
      engine_hours: this.SettingsIcon,
      mixed: this.AlertCircleIcon,
    };
    return icons[type] || this.SettingsIcon;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      draft: "badge-warning",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activo",
      inactive: "Inactivo",
      draft: "Borrador",
    };
    return labels[status] || status;
  }

  viewPlan(plan: any) {
    console.log("View plan", plan);
  }

  editPlan(plan: any) {
    console.log("Edit plan", plan);
  }

  deactivatePlan(plan: any) {
    console.log("Deactivate plan", plan);
  }

  activatePlan(plan: any) {
    console.log("Activate plan", plan);
  }

  openCreatePlanModal() {
    console.log("Open create plan modal");
  }
}
