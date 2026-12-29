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
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type TireStatus =
  "new" | "in_use" | "retreaded" | "damaged" | "scrapped" | "in_storage";
type TirePosition = "FL" | "FR" | "RL" | "RR" | "spare";

interface Tire {
  id: string;
  serialNumber: string;
  brand: string;
  model: string;
  size: string;
  loadIndex: string;
  speedRating: string;
  status: TireStatus;
  position: TirePosition;
  vehicleId?: string;
  vehiclePlate?: string;
  manufactureDate: string;
  installDate?: string;
  removalDate?: string;
  initialTreadDepth: number;
  currentTreadDepth: number;
  minTreadDepth: number;
  totalMileage: number;
  retreadCount: number;
  maxRetreads: number;
  dotCode: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-tires-lifecycle",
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
              Ciclo de Vida de Neumáticos
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona el ciclo completo de vida de cada neumático
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateTireModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo neumático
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
                Total neumáticos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ tires().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">En uso</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ inUseCount() }}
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
                Por reemplazar
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ nearEndCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="BarChartIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Promedio profundidad
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ avgTreadDepth() }} mm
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
              placeholder="Buscar neumáticos..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterTires()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterTires()"
              >
                <option value="">Todos los estados</option>
                <option value="new">Nuevo</option>
                <option value="in_use">En uso</option>
                <option value="retreaded">Reesculturado</option>
                <option value="damaged">Dañado</option>
                <option value="scrapped">Desechado</option>
                <option value="in_storage">En almacenamiento</option>
              </select>
              <select
                class="input"
                [(ngModel)]="positionFilter"
                (ngModelChange)="filterTires()"
              >
                <option value="">Todas las posiciones</option>
                <option value="FL">Delantero Izq</option>
                <option value="FR">Delantero Der</option>
                <option value="RL">Trasero Izq</option>
                <option value="RR">Trasero Der</option>
                <option value="spare">Repuesto</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Tires Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Neumático</th>
                <th>Marca/Modelo</th>
                <th>Medida</th>
                <th>Estado</th>
                <th>Posición</th>
                <th>Vehículo</th>
                <th>Prof. inicial</th>
                <th>Prof. actual</th>
                <th>Mínima</th>
                <th>Kilometraje</th>
                <th>Reesculturas</th>
                <th>Estado desgaste</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (tire of paginatedTires(); track tire.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ tire.serialNumber }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ tire.id }}
                    </p>
                  </td>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ tire.brand }} {{ tire.model }}
                    </p>
                  </td>
                  <td class="font-mono text-navy-600 dark:text-navy-400">
                    {{ tire.size }} {{ tire.loadIndex }}{{ tire.speedRating }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(tire.status)"
                    >
                      {{ getStatusLabel(tire.status) }}
                    </span>
                  </td>
                  <td>
                    <span class="badge badge-info badge-sm">{{
                      tire.position
                    }}</span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ tire.vehiclePlate || "-" }}
                  </td>
                  <td class="font-mono text-center">
                    {{ tire.initialTreadDepth }} mm
                  </td>
                  <td
                    class="font-mono text-center font-bold"
                    [class.text-red-600]="
                      tire.currentTreadDepth <= tire.minTreadDepth
                    "
                  >
                    {{ tire.currentTreadDepth }} mm
                  </td>
                  <td class="font-mono text-center">
                    {{ tire.minTreadDepth }} mm
                  </td>
                  <td class="font-mono">
                    {{ formatNumber(tire.totalMileage) }} km
                  </td>
                  <td class="text-center">
                    <span
                      class="badge"
                      [class]="
                        tire.retreadCount >= tire.maxRetreads
                          ? 'badge-error'
                          : 'badge-info'
                      "
                    >
                      {{ tire.retreadCount }}/{{ tire.maxRetreads }}
                    </span>
                  </td>
                  <td>
                    <div
                      class="w-24 h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden"
                    >
                      <div
                        class="h-full bg-amber-500 rounded-full"
                        [style.width.%]="getTreadWearPercent(tire)"
                      ></div>
                    </div>
                    <span class="text-xs text-navy-600 dark:text-navy-400 ml-1"
                      >{{ getTreadWearPercent(tire) }}%</span
                    >
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewTire(tire)"
                        aria-label="Ver neumático"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editTire(tire)"
                        aria-label="Editar neumático"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <ng-container
                        *ngIf="
                          tire.status === 'in_use' &&
                          tire.currentTreadDepth <= tire.minTreadDepth
                        "
                      >
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          text-error-600
                          hover:text-error-700
                          (click)="markForReplacement(tire)"
                          aria-label="Marcar para reemplazo"
                        >
                          <lucide-icon
                            [img]="AlertTriangleIcon"
                            class="w-4 h-4"
                          />
                        </rtp-button>
                      </ng-container>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteTire(tire)"
                        aria-label="Eliminar neumático"
                      >
                        <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                      </rtp-button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="14"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="GaugeIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron neumáticos</p>
                    @if (searchTerm() || statusFilter() || positionFilter()) {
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
              {{ Math.min(currentPage() * pageSize(), filteredTires().length) }}
              de {{ filteredTires().length }}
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
export class LifecycleComponent {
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
  readonly GaugeIcon = Gauge;
  readonly BarChartIcon = BarChart2;

  searchTerm = signal("");
  statusFilter = signal<
    "new" | "in_use" | "retreaded" | "damaged" | "scrapped" | "in_storage" | ""
  >("");
  positionFilter = signal<"FL" | "FR" | "RL" | "RR" | "spare" | "">("");
  currentPage = signal(1);
  pageSize = 20;

  tires = signal([
    {
      id: "TYRE-001",
      serialNumber: "MICH-2024-001",
      brand: "Michelin",
      model: "X Multi Energy",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      status: "in_use",
      position: "FL",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      manufactureDate: "2024-01-15",
      installDate: "2024-02-01",
      removalDate: undefined,
      initialTreadDepth: 16.0,
      currentTreadDepth: 12.5,
      minTreadDepth: 2.0,
      totalMileage: 45000,
      retreadCount: 0,
      maxRetreads: 2,
      dotCode: "DOT 4523",
      notes: "Desgaste uniforme",
      createdAt: "2024-02-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "TYRE-002",
      serialNumber: "MICH-2024-002",
      brand: "Michelin",
      model: "X Multi Energy",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      status: "in_use",
      position: "FR",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      manufactureDate: "2024-01-15",
      installDate: "2024-02-01",
      removalDate: undefined,
      initialTreadDepth: 16.0,
      currentTreadDepth: 12.8,
      minTreadDepth: 2.0,
      totalMileage: 45000,
      retreadCount: 0,
      maxRetreads: 2,
      dotCode: "DOT 4523",
      notes: "",
      createdAt: "2024-02-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "TYRE-003",
      serialNumber: "BRID-2024-001",
      brand: "Bridgestone",
      model: "R250F",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      status: "in_use",
      position: "RL",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      manufactureDate: "2024-02-01",
      installDate: "2024-02-01",
      removalDate: undefined,
      initialTreadDepth: 15.5,
      currentTreadDepth: 11.2,
      minTreadDepth: 2.0,
      totalMileage: 45000,
      retreadCount: 0,
      maxRetreads: 2,
      dotCode: "DOT 4823",
      notes: "Ligero desgaste irregular",
      createdAt: "2024-02-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "TYRE-004",
      serialNumber: "BRID-2024-002",
      brand: "Bridgestone",
      model: "R250F",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      status: "in_use",
      position: "RR",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      manufactureDate: "2024-02-01",
      installDate: "2024-02-01",
      removalDate: undefined,
      initialTreadDepth: 15.5,
      currentTreadDepth: 11.5,
      minTreadDepth: 2.0,
      totalMileage: 45000,
      retreadCount: 0,
      maxRetreads: 2,
      dotCode: "DOT 4823",
      notes: "",
      createdAt: "2024-02-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "TYRE-005",
      serialNumber: "CONT-2023-001",
      brand: "Continental",
      model: "HTR2",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      status: "retreaded",
      position: "FL",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      manufactureDate: "2023-05-15",
      installDate: "2023-06-01",
      removalDate: undefined,
      initialTreadDepth: 16.0,
      currentTreadDepth: 14.2,
      minTreadDepth: 2.0,
      totalMileage: 120000,
      retreadCount: 1,
      maxRetreads: 2,
      dotCode: "DOT 1223",
      notes: "Primera reescultura realizada",
      createdAt: "2023-06-01",
      updatedAt: "2024-12-05",
    },
    {
      id: "TYRE-006",
      serialNumber: "MICH-2023-001",
      brand: "Michelin",
      model: "X Multi Energy",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      status: "damaged",
      position: "RL",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      manufactureDate: "2023-03-10",
      installDate: "2023-04-01",
      removalDate: "2024-11-20",
      initialTreadDepth: 16.0,
      currentTreadDepth: 1.5,
      minTreadDepth: 2.0,
      totalMileage: 180000,
      retreadCount: 1,
      maxRetreads: 2,
      dotCode: "DOT 1223",
      notes: "Corte en flanco - marcado para desecho",
      createdAt: "2023-04-01",
      updatedAt: "2024-11-20",
    },
    {
      id: "TYRE-007",
      serialNumber: "BRID-2024-003",
      brand: "Bridgestone",
      model: "R250F",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      status: "in_storage",
      position: "spare",
      vehicleId: undefined,
      vehiclePlate: undefined,
      manufactureDate: "2024-06-15",
      installDate: undefined,
      removalDate: undefined,
      initialTreadDepth: 15.5,
      currentTreadDepth: 15.5,
      minTreadDepth: 2.0,
      totalMileage: 0,
      retreadCount: 0,
      maxRetreads: 2,
      dotCode: "DOT 2424",
      notes: "Neumático de repuesto en almacén",
      createdAt: "2024-06-15",
      updatedAt: "2024-12-01",
    },
  ]);

  filteredTires = computed(() => {
    let result = this.tires();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const position = this.positionFilter();

    if (term) {
      result = result.filter(
        (t: any) =>
          t.serialNumber.toLowerCase().includes(term) ||
          t.brand.toLowerCase().includes(term) ||
          t.model.toLowerCase().includes(term) ||
          t.id.toLowerCase().includes(term) ||
          t.vehiclePlate?.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((t: any) => t.status === status);
    }
    if (position) {
      result = result.filter((t: any) => t.position === position);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  });

  paginatedTires = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredTires().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredTires().length / this.pageSize),
  );

  inUseCount = computed(
    () => this.tires().filter((t: any) => t.status === "in_use").length,
  );
  nearEndCount = computed(
    () =>
      this.tires().filter(
        (t: any) =>
          t.status === "in_use" && t.currentTreadDepth <= t.minTreadDepth + 2,
      ).length,
  );
  avgTreadDepth = computed(() => {
    const inUse = this.tires().filter((t: any) => t.status === "in_use");
    if (inUse.length === 0) return 0;
    return (
      Math.round(
        (inUse.reduce((sum: number, t: any) => sum + t.currentTreadDepth, 0) /
          inUse.length) *
          10,
      ) / 10
    );
  });

  filterTires() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateTireModal() {
    console.log("Create tire modal");
  }

  viewTire(tire: any) {
    console.log("View tire", tire);
  }

  editTire(tire: any) {
    console.log("Edit tire", tire);
  }

  markForReplacement(tire: any) {
    console.log("Mark for replacement", tire);
  }

  deleteTire(tire: any) {
    console.log("Delete tire", tire);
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
      new: "badge-info",
      in_use: "badge-success",
      retreaded: "badge-warning",
      damaged: "badge-error",
      scrapped: "badge-neutral",
      in_storage: "badge-info",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      new: "Nuevo",
      in_use: "En uso",
      retreaded: "Reesculturado",
      damaged: "Dañado",
      scrapped: "Desechado",
      in_storage: "En almacenamiento",
    };
    return labels[status] || status;
  }

  getTreadWearPercent(tire: any): number {
    const totalWear = tire.initialTreadDepth - tire.minTreadDepth;
    const currentWear = tire.initialTreadDepth - tire.currentTreadDepth;
    if (totalWear <= 0) return 100;
    return Math.round((currentWear / totalWear) * 100);
  }
}
