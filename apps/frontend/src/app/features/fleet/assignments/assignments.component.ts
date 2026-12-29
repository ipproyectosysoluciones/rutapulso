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
  Settings,
  MapPin,
  Fuel,
  Wrench,
  Shield,
  User,
  Package,
  Tag,
  Car,
  Bus,
  Bike,
  Truck as Truck2,
  UserPlus,
  UserMinus,
  Calendar as CalendarIcon,
  Clock,
  AlertCircle,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type AssignmentStatus = "active" | "completed" | "cancelled" | "pending";
type AssignmentType = "primary" | "secondary" | "temporary" | "relief";

interface VehicleAssignment {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  vehicleBrand: string;
  vehicleModel: string;
  driverId: string;
  driverName: string;
  driverEmployeeId: string;
  type: AssignmentType;
  status: AssignmentStatus;
  startDate: string;
  endDate?: string;
  expectedEndDate?: string;
  reason: string;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-fleet-assignments",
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
            <lucide-icon [img]="UserPlusIcon" class="w-6 h-6 text-navy-950" />
          </div>
          <div>
            <h1
              class="font-display font-bold text-2xl text-navy-950 dark:text-white"
            >
              Asignaciones
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona asignaciones conductor-vehículo
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateAssignmentModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva asignación
        </rtp-button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="UserPlusIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total asignaciones
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ assignments().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Activas</p>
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
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ClockIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Temporales</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ temporaryCount() }}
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
                [img]="AlertCircleIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Próximas a vencer (7d)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ expiringSoonCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar asignaciones..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterAssignments()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterAssignments()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activas</option>
                <option value="completed">Completadas</option>
                <option value="cancelled">Canceladas</option>
                <option value="pending">Pendientes</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterAssignments()"
              >
                <option value="">Todos los tipos</option>
                <option value="primary">Principal</option>
                <option value="secondary">Secundaria</option>
                <option value="temporary">Temporal</option>
                <option value="relief">Relevo</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Asignación</th>
                <th>Vehículo</th>
                <th>Conductor</th>
                <th>Tipo</th>
                <th>Inicio</th>
                <th>Fin esperado</th>
                <th>Estado</th>
                <th>Motivo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (assignment of paginatedAssignments(); track assignment.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ assignment.id }}
                    </p>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ assignment.reason }}
                    </p>
                  </td>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ assignment.vehiclePlate }}
                      </p>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        {{ assignment.vehicleBrand }}
                        {{ assignment.vehicleModel }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ assignment.driverName }}
                      </p>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        {{ assignment.driverEmployeeId }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTypeBadgeClass(assignment.type)"
                    >
                      {{ getTypeLabel(assignment.type) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(assignment.startDate) }}
                  </td>
                  <td
                    class="whitespace-nowrap"
                    [class.text-red-600]="isExpiringSoon(assignment)"
                  >
                    {{
                      assignment.expectedEndDate
                        ? formatDate(assignment.expectedEndDate)
                        : "Indefinido"
                    }}
                    @if (isExpiringSoon(assignment)) {
                      <lucide-icon
                        [img]="AlertCircleIcon"
                        class="w-3 h-3 inline ml-1 text-red-500"
                      />
                    }
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(assignment.status)"
                    >
                      {{ getStatusLabel(assignment.status) }}
                    </span>
                  </td>
                  <td class="max-w-xs truncate">{{ assignment.reason }}</td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewAssignment(assignment)"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editAssignment(assignment)"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (assignment.status === "active") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="endAssignment(assignment)"
                          class="text-amber-600"
                        >
                          <lucide-icon [img]="UserMinusIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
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
                      [img]="UserPlusIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron asignaciones</p>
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
              {{
                Math.min(currentPage() * pageSize, filteredAssignments().length)
              }}
              de {{ filteredAssignments().length }}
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
export class AssignmentsComponent {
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
  readonly MapPinIcon = MapPin;
  readonly FuelIcon = Fuel;
  readonly WrenchIcon = Wrench;
  readonly ShieldIcon = Shield;
  readonly UserIcon = User;
  readonly PackageIcon = Package;
  readonly TagIcon = Tag;
  readonly CarIcon = Car;
  readonly BusIcon = Bus;
  readonly BikeIcon = Bike;
  readonly Truck2Icon = Truck2;
  readonly UserPlusIcon = UserPlus;
  readonly UserMinusIcon = UserMinus;
  readonly CalendarIcon2 = CalendarIcon;
  readonly ClockIcon = Clock;
  readonly AlertCircleIcon = AlertCircle;

  searchTerm = signal("");
  statusFilter = signal<"active" | "completed" | "cancelled" | "pending" | "">(
    "",
  );
  typeFilter = signal<"primary" | "secondary" | "temporary" | "relief" | "">(
    "",
  );
  currentPage = signal(1);
  pageSize = 10;

  assignments = signal<VehicleAssignment[]>([
    {
      id: "ASG-001",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      vehicleBrand: "IVECO",
      vehicleModel: "Stralis 460",
      driverId: "DRV-001",
      driverName: "Juan Pérez",
      driverEmployeeId: "EMP-001",
      type: "primary",
      status: "active",
      startDate: "2022-03-15",
      expectedEndDate: undefined,
      reason: "Asignación principal ruta Madrid-BCN",
      notes: "Conductor titular",
      createdBy: "ADM-001",
      createdAt: "2022-03-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "ASG-002",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      vehicleBrand: "MAN",
      vehicleModel: "TGX 500",
      driverId: "DRV-002",
      driverName: "María García",
      driverEmployeeId: "EMP-002",
      type: "primary",
      status: "active",
      startDate: "2023-01-20",
      expectedEndDate: undefined,
      reason: "Asignación principal ruta Sur",
      notes: "Certificada ADR",
      createdBy: "ADM-001",
      createdAt: "2023-01-20",
      updatedAt: "2024-12-12",
    },
    {
      id: "ASG-003",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      vehicleBrand: "Scania",
      vehicleModel: "R 450",
      driverId: "DRV-003",
      driverName: "Carlos López",
      driverEmployeeId: "EMP-003",
      type: "primary",
      status: "active",
      startDate: "2021-06-10",
      expectedEndDate: undefined,
      reason: "Asignación principal",
      notes: "En mantenimiento",
      createdBy: "ADM-001",
      createdAt: "2021-06-10",
      updatedAt: "2024-12-15",
    },
    {
      id: "ASG-004",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      vehicleBrand: "IVECO",
      vehicleModel: "Stralis 460",
      driverId: "DRV-004",
      driverName: "Ana Martín",
      driverEmployeeId: "EMP-004",
      type: "temporary",
      status: "active",
      startDate: "2024-12-01",
      expectedEndDate: "2024-12-31",
      reason: "Relevo vacaciones Juan Pérez",
      notes: "Temporal 1 mes",
      createdBy: "ADM-001",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "ASG-005",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      vehicleBrand: "Volvo",
      vehicleModel: "FH 500",
      driverId: "DRV-004",
      driverName: "Ana Martín",
      driverEmployeeId: "EMP-004",
      type: "primary",
      status: "active",
      startDate: "2022-09-05",
      expectedEndDate: undefined,
      reason: "Asignación principal ruta internacional",
      notes: "",
      createdBy: "ADM-001",
      createdAt: "2022-09-05",
      updatedAt: "2024-12-10",
    },
  ]);

  filteredAssignments = computed(() => {
    let result = this.assignments();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();

    if (term) {
      result = result.filter(
        (a: any) =>
          a.vehiclePlate.toLowerCase().includes(term) ||
          a.driverName.toLowerCase().includes(term) ||
          a.id.toLowerCase().includes(term) ||
          a.reason.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((a: any) => a.status === status);
    }
    if (type) {
      result = result.filter((a: any) => a.type === type);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.startDate).getTime() - new Date(a.startDate).getTime(),
    );
  });

  paginatedAssignments = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredAssignments().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredAssignments().length / this.pageSize),
  );

  activeCount = computed(
    () => this.assignments().filter((a: any) => a.status === "active").length,
  );
  temporaryCount = computed(
    () =>
      this.assignments().filter(
        (a: any) => a.type === "temporary" && a.status === "active",
      ).length,
  );
  expiringSoonCount = computed(() => {
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return this.assignments().filter(
      (a: any) =>
        a.status === "active" &&
        a.expectedEndDate &&
        new Date(a.expectedEndDate) <= in7Days,
    ).length;
  });

  filterAssignments() {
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

  isExpiringSoon(assignment: VehicleAssignment): boolean {
    if (!assignment.expectedEndDate) return false;
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return new Date(assignment.expectedEndDate) <= in7Days;
  }

  getTypeBadgeClass(type: string): string {
    const classes: Record<string, string> = {
      primary: "badge-success",
      secondary: "badge-info",
      temporary: "badge-warning",
      relief: "badge-neutral",
    };
    return classes[type] || "badge-neutral";
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      primary: "Principal",
      secondary: "Secundaria",
      temporary: "Temporal",
      relief: "Relevo",
    };
    return labels[type] || type;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-success",
      completed: "badge-info",
      cancelled: "badge-error",
      pending: "badge-warning",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activa",
      completed: "Completada",
      cancelled: "Cancelada",
      pending: "Pendiente",
    };
    return labels[status] || status;
  }

  viewAssignment(assignment: any) {
    console.log("View assignment", assignment);
  }

  editAssignment(assignment: any) {
    console.log("Edit assignment", assignment);
  }

  endAssignment(assignment: any) {
    console.log("End assignment", assignment);
  }

  openCreateAssignmentModal() {
    console.log("Open create assignment modal");
  }
}
