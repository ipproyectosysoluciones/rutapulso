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
  Package,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Truck as TruckIcon,
  DollarSign,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type TireInventoryStatus =
  "in_stock" | "low_stock" | "out_of_stock" | "reserved" | "in_transit";

interface TireInventory {
  id: string;
  serialNumber: string;
  brand: string;
  model: string;
  size: string;
  loadIndex: string;
  speedRating: string;
  dotCode: string;
  manufactureDate: string;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  unitCost: number;
  salePrice: number;
  currency: string;
  status: TireInventoryStatus;
  warehouseId: string;
  warehouseName: string;
  location: string;
  dotCodePrefix: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-tires-inventory",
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
              Inventario de Neumáticos
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona el stock de neumáticos en almacenes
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
              <lucide-icon [img]="PackageIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total referencias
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
              <p class="text-sm text-navy-500 dark:text-navy-400">En stock</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ inStockCount() }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Bajo stock</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ lowStockCount() }}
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
                [img]="DollarSignIcon"
                class="w-6 h-6 text-blue-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Valor inventario
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalValue()) }}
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
                <option value="in_stock">En stock</option>
                <option value="low_stock">Bajo stock</option>
                <option value="out_of_stock">Sin stock</option>
                <option value="reserved">Reservado</option>
                <option value="in_transit">En tránsito</option>
              </select>
              <select
                class="input"
                [(ngModel)]="warehouseFilter"
                (ngModelChange)="filterTires()"
              >
                <option value="">Todos los almacenes</option>
                <option value="WH-001">Almacén Central Madrid</option>
                <option value="WH-002">Almacén Norte Bilbao</option>
                <option value="WH-003">Almacén Sur Sevilla</option>
                <option value="WH-004">Almacén Este Barcelona</option>
                <option value="WH-005">Almacén Mantenimiento</option>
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
                <th>Medida</th>
                <th>DOT</th>
                <th>Almacén</th>
                <th>Ubicación</th>
                <th>Stock</th>
                <th>Reservado</th>
                <th>Disponible</th>
                <th>Coste</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (tire of paginatedTires(); track tire.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ tire.brand }} {{ tire.model }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ tire.id }}
                    </p>
                  </td>
                  <td class="font-mono text-navy-600 dark:text-navy-400">
                    {{ tire.size }} {{ tire.loadIndex }}{{ tire.speedRating }}
                  </td>
                  <td class="font-mono text-navy-600 dark:text-navy-400">
                    {{ tire.dotCode }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ tire.warehouseName }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ tire.location }}
                  </td>
                  <td class="font-mono text-center">{{ tire.quantity }}</td>
                  <td class="font-mono text-center text-amber-600">
                    {{ tire.reservedQuantity }}
                  </td>
                  <td class="font-mono text-center text-green-600">
                    {{ tire.availableQuantity }}
                  </td>
                  <td class="font-mono">{{ formatCurrency(tire.unitCost) }}</td>
                  <td class="font-mono">
                    {{ formatCurrency(tire.salePrice) }}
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
                    colspan="12"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="PackageIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron neumáticos</p>
                    @if (searchTerm() || statusFilter() || warehouseFilter()) {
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
export class TireInventoryComponent {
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
  readonly PackageIcon = Package;
  readonly DollarSignIcon = DollarSign;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;

  searchTerm = signal("");
  statusFilter = signal<
    "in_stock" | "low_stock" | "out_of_stock" | "reserved" | "in_transit" | ""
  >("");
  warehouseFilter = signal<
    "WH-001" | "WH-002" | "WH-003" | "WH-004" | "WH-005" | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;

  tires = signal([
    {
      id: "TIR-001",
      serialNumber: "MICH-2024-001",
      brand: "Michelin",
      model: "X Multi Energy",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      dotCode: "DOT 4523",
      manufactureDate: "2024-01-15",
      quantity: 50,
      reservedQuantity: 5,
      availableQuantity: 45,
      unitCost: 280.0,
      salePrice: 350.0,
      currency: "EUR",
      status: "in_stock",
      warehouseId: "WH-001",
      warehouseName: "Almacén Central Madrid",
      location: "A-01-01",
      dotCodePrefix: "DOT 4523",
      notes: "Stock disponible",
      createdAt: "2024-01-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "TIR-002",
      serialNumber: "MICH-2024-002",
      brand: "Michelin",
      model: "X Multi Energy",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      dotCode: "DOT 4523",
      manufactureDate: "2024-01-15",
      quantity: 30,
      reservedQuantity: 10,
      availableQuantity: 20,
      unitCost: 280.0,
      salePrice: 350.0,
      currency: "EUR",
      status: "low_stock",
      warehouseId: "WH-001",
      warehouseName: "Almacén Central Madrid",
      location: "A-01-02",
      dotCodePrefix: "DOT 4523",
      notes: "Reponer stock",
      createdAt: "2024-01-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "TIR-003",
      serialNumber: "BRID-2024-001",
      brand: "Bridgestone",
      model: "R250F",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      dotCode: "DOT 4823",
      manufactureDate: "2024-02-01",
      quantity: 25,
      reservedQuantity: 5,
      availableQuantity: 20,
      unitCost: 260.0,
      salePrice: 325.0,
      currency: "EUR",
      status: "in_stock",
      warehouseId: "WH-002",
      warehouseName: "Almacén Norte Bilbao",
      location: "B-02-01",
      dotCodePrefix: "DOT 4823",
      notes: "",
      createdAt: "2024-02-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "TIR-004",
      serialNumber: "BRID-2024-002",
      brand: "Bridgestone",
      model: "R250F",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      dotCode: "DOT 4823",
      manufactureDate: "2024-02-01",
      quantity: 15,
      reservedQuantity: 5,
      availableQuantity: 10,
      unitCost: 260.0,
      salePrice: 325.0,
      currency: "EUR",
      status: "low_stock",
      warehouseId: "WH-002",
      warehouseName: "Almacén Norte Bilbao",
      location: "B-02-02",
      dotCodePrefix: "DOT 4823",
      notes: "Pendiente reposición",
      createdAt: "2024-02-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "TIR-005",
      serialNumber: "CONT-2023-001",
      brand: "Continental",
      model: "HTR2",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      dotCode: "DOT 1223",
      manufactureDate: "2023-05-15",
      quantity: 20,
      reservedQuantity: 0,
      availableQuantity: 20,
      unitCost: 270.0,
      salePrice: 337.5,
      currency: "EUR",
      status: "in_stock",
      warehouseId: "WH-003",
      warehouseName: "Almacén Sur Sevilla",
      location: "C-03-01",
      dotCodePrefix: "DOT 1223",
      notes: "Stock de repuesto",
      createdAt: "2023-06-01",
      updatedAt: "2024-12-05",
    },
    {
      id: "TIR-006",
      serialNumber: "MICH-2023-001",
      brand: "Michelin",
      model: "X Multi Energy",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      dotCode: "DOT 1223",
      manufactureDate: "2023-03-10",
      quantity: 0,
      reservedQuantity: 0,
      availableQuantity: 0,
      unitCost: 280.0,
      salePrice: 350.0,
      currency: "EUR",
      status: "out_of_stock",
      warehouseId: "WH-004",
      warehouseName: "Almacén Este Barcelona",
      location: "D-04-01",
      dotCodePrefix: "DOT 1223",
      notes: "Agotado - pendiente pedido",
      createdAt: "2023-04-01",
      updatedAt: "2024-11-20",
    },
    {
      id: "TIR-007",
      serialNumber: "BRID-2024-003",
      brand: "Bridgestone",
      model: "R250F",
      size: "315/80R22.5",
      loadIndex: "156",
      speedRating: "L",
      dotCode: "DOT 2424",
      manufactureDate: "2024-06-15",
      quantity: 15,
      reservedQuantity: 0,
      availableQuantity: 15,
      unitCost: 260.0,
      salePrice: 325.0,
      currency: "EUR",
      status: "in_stock",
      warehouseId: "WH-001",
      warehouseName: "Almacén Central Madrid",
      location: "A-01-03",
      dotCodePrefix: "DOT 2424",
      notes: "Nuevo lote",
      createdAt: "2024-06-15",
      updatedAt: "2024-12-01",
    },
  ]);

  filteredTires = computed(() => {
    let result = this.tires();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const warehouse = this.warehouseFilter();

    if (term) {
      result = result.filter(
        (t: any) =>
          t.brand.toLowerCase().includes(term) ||
          t.model.toLowerCase().includes(term) ||
          t.size.toLowerCase().includes(term) ||
          t.id.toLowerCase().includes(term) ||
          t.serialNumber.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((t: any) => t.status === status);
    }
    if (warehouse) {
      result = result.filter((t: any) => t.warehouseId === warehouse);
    }

    return result.sort((a: any, b: any) => a.brand.localeCompare(b.brand));
  });

  paginatedTires = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredTires().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredTires().length / this.pageSize),
  );

  inStockCount = computed(
    () => this.tires().filter((t: any) => t.status === "in_stock").length,
  );
  lowStockCount = computed(
    () => this.tires().filter((t: any) => t.status === "low_stock").length,
  );
  totalValue = computed(() =>
    this.tires()
      .filter((t: any) => t.status !== "out_of_stock")
      .reduce((sum: number, t: any) => sum + t.unitCost * t.quantity, 0),
  );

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

  deleteTire(tire: any) {
    console.log("Delete tire", tire);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
    }).format(amount);
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      in_stock: "badge-success",
      low_stock: "badge-warning",
      out_of_stock: "badge-error",
      reserved: "badge-info",
      in_transit: "badge-warning",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      in_stock: "En stock",
      low_stock: "Bajo stock",
      out_of_stock: "Sin stock",
      reserved: "Reservado",
      in_transit: "En tránsito",
    };
    return labels[status] || status;
  }
}
