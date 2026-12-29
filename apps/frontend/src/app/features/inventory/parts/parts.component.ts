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
  DollarSign as DollarSignIcon,
  ChevronLeft as ChevronLeftIcon,
  ChevronRight as ChevronRightIcon,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type PartStatus = "active" | "discontinued" | "obsolete" | "pending";
type PartCategory =
  | "filters"
  | "brakes"
  | "suspension"
  | "engine"
  | "transmission"
  | "electrical"
  | "bodywork"
  | "tires"
  | "fluids"
  | "accessories"
  | "other";

interface Part {
  id: string;
  partNumber: string;
  name: string;
  category: PartCategory;
  brand: string;
  description: string;
  unitCost: number;
  salePrice: number;
  currency: string;
  status: PartStatus;
  minStock: number;
  maxStock: number;
  unitOfMeasure: string;
  weight?: number;
  dimensions?: string;
  compatibleVehicles: string[];
  oemReferences: string[];
  barcode?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-inventory-parts",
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
              Catálogo de Partes
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona el catálogo de repuestos y consumibles
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreatePartModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva parte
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
                Total partes
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ parts().length }}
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
              placeholder="Buscar partes..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterParts()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterParts()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activas</option>
                <option value="discontinued">Descontinuadas</option>
                <option value="obsolete">Obsoletas</option>
                <option value="pending">Pendientes</option>
              </select>
              <select
                class="input"
                [(ngModel)]="categoryFilter"
                (ngModelChange)="filterParts()"
              >
                <option value="">Todas las categorías</option>
                <option value="filters">Filtros</option>
                <option value="brakes">Frenos</option>
                <option value="suspension">Suspensión</option>
                <option value="engine">Motor</option>
                <option value="transmission">Transmisión</option>
                <option value="electrical">Eléctrico</option>
                <option value="bodywork">Carrocería</option>
                <option value="tires">Neumáticos</option>
                <option value="fluids">Fluidos</option>
                <option value="accessories">Accesorios</option>
                <option value="other">Otros</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Parts Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Parte</th>
                <th>Número</th>
                <th>Categoría</th>
                <th>Marca</th>
                <th>Stock Mín</th>
                <th>Stock Máx</th>
                <th>Coste</th>
                <th>Precio</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (part of paginatedParts(); track part.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ part.name }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ part.id }}
                    </p>
                  </td>
                  <td class="font-mono text-navy-600 dark:text-navy-400">
                    {{ part.partNumber }}
                  </td>
                  <td>
                    <span class="badge badge-info">{{
                      getCategoryLabel(part.category)
                    }}</span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ part.brand }}
                  </td>
                  <td class="font-mono text-center">{{ part.minStock }}</td>
                  <td class="font-mono text-center">{{ part.maxStock }}</td>
                  <td class="font-mono">{{ formatCurrency(part.unitCost) }}</td>
                  <td class="font-mono">
                    {{ formatCurrency(part.salePrice) }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(part.status)"
                    >
                      {{ getStatusLabel(part.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewPart(part)"
                        aria-label="Ver parte"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editPart(part)"
                        aria-label="Editar parte"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deletePart(part)"
                        aria-label="Eliminar parte"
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
                      [img]="PackageIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron partes</p>
                    @if (searchTerm() || statusFilter() || categoryFilter()) {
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
              {{ Math.min(currentPage() * pageSize(), filteredParts().length) }}
              de {{ filteredParts().length }}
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
export class PartsComponent {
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
  readonly DollarSignIcon = DollarSignIcon;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;

  searchTerm = signal("");
  statusFilter = signal<
    "active" | "discontinued" | "obsolete" | "pending" | ""
  >("");
  categoryFilter = signal<
    | "filters"
    | "brakes"
    | "suspension"
    | "engine"
    | "transmission"
    | "electrical"
    | "bodywork"
    | "tires"
    | "fluids"
    | "accessories"
    | "other"
    | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;

  parts = signal([
    {
      id: "PRT-001",
      partNumber: "FLT-001",
      name: "Filtro aceite 5W30",
      category: "filters",
      brand: "Mann-Filter",
      description: "Filtro de aceite para motor diésel",
      unitCost: 12.5,
      salePrice: 18.75,
      currency: "EUR",
      status: "active",
      minStock: 20,
      maxStock: 100,
      unitOfMeasure: "unidad",
      compatibleVehicles: ["IVECO", "MAN", "SCANIA"],
      oemReferences: ["51.05504.0049", "81.05504.0061"],
      barcode: "4011558012345",
      notes: "Filtro estándar para motores Euro 6",
      createdAt: "2024-01-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "PRT-002",
      partNumber: "TRE-001",
      name: "Neumático 315/80R22.5",
      category: "tires",
      brand: "Michelin",
      description: "Neumático radial para eje directriz",
      unitCost: 280.0,
      salePrice: 350.0,
      currency: "EUR",
      status: "active",
      minStock: 8,
      maxStock: 40,
      unitOfMeasure: "unidad",
      compatibleVehicles: ["ALL"],
      oemReferences: ["X MULTI ENERGY Z"],
      barcode: "3528770012345",
      notes: "Neumático para eje delantero",
      createdAt: "2024-01-10",
      updatedAt: "2024-12-01",
    },
    {
      id: "PRT-003",
      partNumber: "BRK-001",
      name: "Pastillas freno delanteras",
      category: "brakes",
      brand: "Ferodo",
      description: "Juego pastillas freno disco delantero",
      unitCost: 45.0,
      salePrice: 67.5,
      currency: "EUR",
      status: "active",
      minStock: 10,
      maxStock: 50,
      unitOfMeasure: "juego",
      compatibleVehicles: ["MERCEDES", "VOLVO", "SCANIA"],
      oemReferences: ["A0004205020", "20944578"],
      barcode: "4011558023456",
      notes: "Material cerámico baja polvo",
      createdAt: "2024-02-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "PRT-004",
      partNumber: "BAT-001",
      name: "Batería 12V 100Ah",
      category: "electrical",
      brand: "Varta",
      description: "Batería AGM para vehículo pesado",
      unitCost: 85.0,
      salePrice: 127.5,
      currency: "EUR",
      status: "active",
      minStock: 5,
      maxStock: 20,
      unitOfMeasure: "unidad",
      compatibleVehicles: ["ALL"],
      oemReferences: ["600402083133"],
      barcode: "4011558034567",
      notes: "Batería libre de mantenimiento",
      createdAt: "2024-01-20",
      updatedAt: "2024-11-15",
    },
    {
      id: "PRT-005",
      partNumber: "ADB-001",
      name: "AdBlue 10L",
      category: "fluids",
      brand: "Yara",
      description: "Solución de urea 32.5% para SCR",
      unitCost: 8.9,
      salePrice: 12.5,
      currency: "EUR",
      status: "active",
      minStock: 50,
      maxStock: 200,
      unitOfMeasure: "bidón",
      compatibleVehicles: ["EURO6"],
      oemReferences: ["AUS32"],
      barcode: "4011558045678",
      notes: "Certificado ISO 22241",
      createdAt: "2024-01-15",
      updatedAt: "2024-12-05",
    },
  ]);

  filteredParts = computed(() => {
    let result = this.parts();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const category = this.categoryFilter();

    if (term) {
      result = result.filter(
        (p: any) =>
          p.name.toLowerCase().includes(term) ||
          p.partNumber.toLowerCase().includes(term) ||
          p.brand.toLowerCase().includes(term) ||
          p.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((p: any) => p.status === status);
    }
    if (category) {
      result = result.filter((p: any) => p.category === category);
    }

    return result.sort((a: any, b: any) => a.name.localeCompare(b.name));
  });

  paginatedParts = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredParts().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredParts().length / this.pageSize),
  );

  activeCount = computed(
    () => this.parts().filter((p: any) => p.status === "active").length,
  );
  lowStockCount = computed(
    () =>
      this.parts().filter(
        (p: any) => p.status === "active" && p.minStock >= p.maxStock * 0.8,
      ).length,
  );
  totalValue = computed(() =>
    this.parts()
      .filter((p: any) => p.status === "active")
      .reduce((sum: number, p: any) => sum + p.unitCost * p.minStock, 0),
  );

  filterParts() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreatePartModal() {
    console.log("Create part modal");
  }

  viewPart(part: any) {
    console.log("View part", part);
  }

  editPart(part: any) {
    console.log("Edit part", part);
  }

  deletePart(part: any) {
    console.log("Delete part", part);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
    }).format(amount);
  }

  getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      filters: "Filtros",
      brakes: "Frenos",
      suspension: "Suspensión",
      engine: "Motor",
      transmission: "Transmisión",
      electrical: "Eléctrico",
      bodywork: "Carrocería",
      tires: "Neumáticos",
      fluids: "Fluidos",
      accessories: "Accesorios",
      other: "Otros",
    };
    return labels[category] || category;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-success",
      discontinued: "badge-neutral",
      obsolete: "badge-error",
      pending: "badge-warning",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activa",
      discontinued: "Descontinuada",
      obsolete: "Obsoleta",
      pending: "Pendiente",
    };
    return labels[status] || status;
  }
}
