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
  RotateCw,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  ArrowUpRight,
  ArrowDownRight,
  Truck as TruckIcon,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type RotationStatus =
  "pending" | "scheduled" | "completed" | "overdue" | "cancelled";

interface TireRotation {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  tirePositions: string[];
  status: RotationStatus;
  scheduledDate: string;
  completedDate?: string;
  mileage: number;
  nextRotationMileage: number;
  performedBy?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-tires-rotation",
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
              Rotación de Neumáticos
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Programa y gestiona rotaciones de neumáticos
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateRotationModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva rotación
        </rtp-button>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="RotateCwIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total rotaciones
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ rotations().length }}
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
                Completadas (mes)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ completedThisMonth() }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Vencidas</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ overdueCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="ArrowUpRightIcon"
                class="w-6 h-6 text-blue-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Programadas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ scheduledCount() }}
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
              placeholder="Buscar rotaciones..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterRotations()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterRotations()"
              >
                <option value="">Todos los estados</option>
                <option value="pending">Pendiente</option>
                <option value="scheduled">Programada</option>
                <option value="completed">Completada</option>
                <option value="overdue">Vencida</option>
                <option value="cancelled">Cancelada</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Rotations Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Rotación</th>
                <th>Vehículo</th>
                <th>Posiciones</th>
                <th>Estado</th>
                <th>Kilometraje</th>
                <th>Próxima rotación</th>
                <th>Programada</th>
                <th>Completada</th>
                <th>Realizada por</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (rotation of paginatedRotations(); track rotation.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ rotation.id }}
                    </p>
                  </td>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ rotation.vehiclePlate }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ rotation.vehicleId }}
                    </p>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ rotation.tirePositions.join(", ") }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(rotation.status)"
                    >
                      {{ getStatusLabel(rotation.status) }}
                    </span>
                  </td>
                  <td class="font-mono">
                    {{ formatNumber(rotation.mileage) }} km
                  </td>
                  <td class="font-mono">
                    {{ formatNumber(rotation.nextRotationMileage) }} km
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(rotation.scheduledDate) }}
                  </td>
                  <td class="whitespace-nowrap">
                    {{
                      rotation.completedDate
                        ? formatDate(rotation.completedDate)
                        : "-"
                    }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ rotation.performedBy || "-" }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewRotation(rotation)"
                        aria-label="Ver rotación"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editRotation(rotation)"
                        aria-label="Editar rotación"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (
                        rotation.status === "pending" ||
                        rotation.status === "scheduled"
                      ) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="completeRotation(rotation)"
                          aria-label="Completar rotación"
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
                        text-error-600
                        hover:text-error-700
                        (click)="deleteRotation(rotation)"
                        aria-label="Eliminar rotación"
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
                      [img]="RotateCwIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron rotaciones</p>
                    @if (searchTerm() || statusFilter()) {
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
                Math.min(currentPage() * pageSize(), filteredRotations().length)
              }}
              de {{ filteredRotations().length }}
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
export class RotationComponent {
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
  readonly RotateCwIcon = RotateCw;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly ArrowDownRightIcon = ArrowDownRight;

  searchTerm = signal("");
  statusFilter = signal<
    "pending" | "scheduled" | "completed" | "overdue" | "cancelled" | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;

  rotations = signal([
    {
      id: "ROT-001",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      tirePositions: ["Front Left", "Front Right", "Rear Left", "Rear Right"],
      status: "completed",
      scheduledDate: "2024-12-10",
      completedDate: "2024-12-10",
      mileage: 45000,
      nextRotationMileage: 55000,
      performedBy: "Carlos García",
      notes: "Rotación estándar cruzada",
      createdAt: "2024-12-10",
      updatedAt: "2024-12-10",
    },
    {
      id: "ROT-002",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      tirePositions: ["Front Left", "Rear Right", "Front Right", "Rear Left"],
      status: "scheduled",
      scheduledDate: "2024-12-15",
      completedDate: undefined,
      mileage: 52000,
      nextRotationMileage: 62000,
      performedBy: undefined,
      notes: "Rotación en taller oficial",
      createdAt: "2024-12-12",
      updatedAt: "2024-12-12",
    },
    {
      id: "ROT-003",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      tirePositions: ["Front Left", "Front Right", "Rear Left", "Rear Right"],
      status: "overdue",
      scheduledDate: "2024-12-05",
      completedDate: undefined,
      mileage: 65000,
      nextRotationMileage: 75000,
      performedBy: undefined,
      notes: "Rotación urgente - desgaste irregular",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "ROT-004",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      tirePositions: ["Front Left", "Front Right", "Rear Left", "Rear Right"],
      status: "pending",
      scheduledDate: "2024-12-20",
      completedDate: undefined,
      mileage: 38000,
      nextRotationMileage: 48000,
      performedBy: undefined,
      notes: "Rotación preventiva",
      createdAt: "2024-12-12",
      updatedAt: "2024-12-12",
    },
  ]);

  filteredRotations = computed(() => {
    let result = this.rotations();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();

    if (term) {
      result = result.filter(
        (r: any) =>
          r.id.toLowerCase().includes(term) ||
          r.vehiclePlate.toLowerCase().includes(term) ||
          r.vehicleId.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((r: any) => r.status === status);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.scheduledDate).getTime() -
        new Date(a.scheduledDate).getTime(),
    );
  });

  paginatedRotations = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredRotations().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredRotations().length / this.pageSize),
  );

  completedThisMonth = computed(
    () =>
      this.rotations().filter(
        (r: any) =>
          r.status === "completed" &&
          r.completedDate &&
          new Date(r.completedDate) >=
            new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      ).length,
  );
  overdueCount = computed(
    () => this.rotations().filter((r: any) => r.status === "overdue").length,
  );
  scheduledCount = computed(
    () =>
      this.rotations().filter(
        (r: any) => r.status === "scheduled" || r.status === "pending",
      ).length,
  );

  filterRotations() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateRotationModal() {
    console.log("Create rotation modal");
  }

  viewRotation(rotation: any) {
    console.log("View rotation", rotation);
  }

  editRotation(rotation: any) {
    console.log("Edit rotation", rotation);
  }

  completeRotation(rotation: any) {
    console.log("Complete rotation", rotation);
  }

  deleteRotation(rotation: any) {
    console.log("Delete rotation", rotation);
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

  formatNumber(num: number): string {
    return new Intl.NumberFormat("es-ES").format(num);
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      completed: "badge-success",
      scheduled: "badge-info",
      pending: "badge-warning",
      overdue: "badge-error",
      cancelled: "badge-neutral",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      completed: "Completada",
      scheduled: "Programada",
      pending: "Pendiente",
      overdue: "Vencida",
      cancelled: "Cancelada",
    };
    return labels[status] || status;
  }
}
