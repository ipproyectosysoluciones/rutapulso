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
  Building2,
  MapPin,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Truck as TruckIcon,
  Star,
  Package,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type WarehouseStatus = "active" | "inactive" | "maintenance" | "closed";

interface Warehouse {
  id: string;
  code: string;
  name: string;
  address: string;
  city: string;
  country: string;
  postalCode: string;
  phone: string;
  email: string;
  managerName: string;
  managerPhone: string;
  managerEmail: string;
  capacity: number;
  currentUsage: number;
  status: WarehouseStatus;
  isDefault: boolean;
  coordinates?: { lat: number; lng: number };
  openingHours: { open: string; close: string; days: string[] };
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-inventory-warehouses",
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
              Almacenes
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona ubicaciones de almacenamiento
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateWarehouseModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo almacén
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
                [img]="Building2Icon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total almacenes
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ warehouses().length }}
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
              <lucide-icon
                [img]="AlertTriangleIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Capacidad usada
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ totalUsagePercent() }}%
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="MapPinIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Capacidad total
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatNumber(totalCapacity()) }}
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
              placeholder="Buscar almacenes..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterWarehouses()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterWarehouses()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="closed">Cerrados</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Warehouses Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Almacén</th>
                <th>Código</th>
                <th>Ubicación</th>
                <th>Responsable</th>
                <th>Capacidad</th>
                <th>Uso actual</th>
                <th>Ocupación</th>
                <th>Estado</th>
                <th>Predeterminado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (warehouse of paginatedWarehouses(); track warehouse.id) {
                <tr>
                  <td>
                    <div class="flex items-center gap-3">
                      <div
                        class="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                      >
                        <lucide-icon
                          [img]="Building2Icon"
                          class="w-5 h-5 text-amber-600"
                        />
                      </div>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ warehouse.name }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{ warehouse.code }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400 font-mono">
                    {{ warehouse.code }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <lucide-icon
                        [img]="MapPinIcon"
                        class="w-4 h-4 text-navy-400"
                      />
                      <span class="text-navy-600 dark:text-navy-400"
                        >{{ warehouse.city }}, {{ warehouse.country }}</span
                      >
                    </div>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ warehouse.managerName }}
                  </td>
                  <td class="font-mono">
                    {{ formatNumber(warehouse.capacity) }}
                  </td>
                  <td class="font-mono">
                    {{ formatNumber(warehouse.currentUsage) }}
                  </td>
                  <td>
                    <div
                      class="w-24 h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden"
                    >
                      <div
                        class="h-full bg-amber-500 rounded-full"
                        [style.width.%]="getUsagePercent(warehouse)"
                      ></div>
                    </div>
                    <span class="text-xs text-navy-600 dark:text-navy-400 ml-1"
                      >{{ getUsagePercent(warehouse) }}%</span
                    >
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(warehouse.status)"
                    >
                      {{ getStatusLabel(warehouse.status) }}
                    </span>
                  </td>
                  <td class="text-center">
                    @if (warehouse.isDefault) {
                      <lucide-icon
                        [img]="StarIcon"
                        class="w-5 h-5 text-amber-500"
                        title="Almacén predeterminado"
                      />
                    } @else {
                      <span class="text-navy-400">-</span>
                    }
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewWarehouse(warehouse)"
                        aria-label="Ver almacén"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editWarehouse(warehouse)"
                        aria-label="Editar almacén"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="duplicateWarehouse(warehouse)"
                        aria-label="Duplicar almacén"
                      >
                        <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                      </rtp-button>
                      <div
                        class="relative"
                        (click)="toggleWarehouseMenu(warehouse, $event)"
                      >
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          aria-label="Más opciones"
                        >
                          <lucide-icon
                            [img]="MoreVerticalIcon"
                            class="w-4 h-4"
                          />
                        </rtp-button>
                        @if (warehouseMenuOpen() === warehouse.id) {
                          <div
                            class="absolute right-0 mt-1 w-48 bg-white dark:bg-navy-800 rounded-lg shadow-lg border border-navy-200 dark:border-navy-700 py-1 z-10"
                          >
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewStock(warehouse)"
                            >
                              <lucide-icon
                                [img]="PackageIcon"
                                class="w-4 h-4"
                              />
                              Ver stock
                            </button>
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="setAsDefault(warehouse)"
                            >
                              <lucide-icon [img]="StarIcon" class="w-4 h-4" />
                              {{
                                warehouse.isDefault
                                  ? "Quitar predeterminado"
                                  : "Establecer predeterminado"
                              }}
                            </button>
                            <hr
                              class="my-1 border-navy-200 dark:border-navy-700"
                            />
                            @if (warehouse.status === "active") {
                              <button
                                class="w-full px-4 py-2 text-left text-warning-600 hover:bg-warning-50 dark:hover:bg-warning-900/20 flex items-center gap-2"
                                (click)="closeWarehouse(warehouse)"
                              >
                                <lucide-icon
                                  [img]="XCircleIcon"
                                  class="w-4 h-4"
                                />
                                Cerrar temporalmente
                              </button>
                            } @else if (warehouse.status === "inactive") {
                              <button
                                class="w-full px-4 py-2 text-left text-success-600 hover:bg-success-50 dark:hover:bg-success-900/20 flex items-center gap-2"
                                (click)="reactivateWarehouse(warehouse)"
                              >
                                <lucide-icon
                                  [img]="CheckCircleIcon"
                                  class="w-4 h-4"
                                />
                                Reactivar
                              </button>
                            }
                            <button
                              class="w-full px-4 py-2 text-left text-error-600 hover:bg-error-50 dark:hover:bg-error-900/20 flex items-center gap-2"
                              (click)="deleteWarehouse(warehouse)"
                            >
                              <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                              Eliminar
                            </button>
                          </div>
                        }
                      </div>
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
                      [img]="Building2Icon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron almacenes</p>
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
                Math.min(
                  currentPage() * pageSize(),
                  filteredWarehouses().length
                )
              }}
              de {{ filteredWarehouses().length }}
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
export class WarehousesComponent {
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
  readonly Building2Icon = Building2;
  readonly MapPinIcon = MapPin;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly CopyIcon = ChevronLeft;
  readonly StarIcon = Star;
  readonly PackageIcon = Package;
  readonly MapPinIcon2 = MapPin;
  readonly XCircleIcon2 = XCircle;

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "maintenance" | "closed" | "">(
    "",
  );
  currentPage = signal(1);
  pageSize = 20;
  warehouseMenuOpen = signal<string | null>(null);

  warehouses = signal([
    {
      id: "WH-001",
      code: "ALM-001",
      name: "Almacén Central Madrid",
      address: "Ctra. A-2 Km 15",
      city: "Madrid",
      country: "España",
      postalCode: "28805",
      phone: "+34 91 123 4567",
      email: "almacen.central@rutapulso.com",
      managerName: "Carlos Ruiz",
      managerPhone: "+34 91 123 4567",
      managerEmail: "carlos@rutapulso.com",
      capacity: 5000,
      currentUsage: 3500,
      status: "active",
      isDefault: true,
      coordinates: { lat: 40.4168, lng: -3.7038 },
      openingHours: {
        open: "07:00",
        close: "20:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      },
      createdAt: "2023-01-15",
      updatedAt: "2024-12-01",
    },
    {
      id: "WH-002",
      code: "ALM-002",
      name: "Almacén Norte Bilbao",
      address: "Pol. Ind. Arasur, C/ A 5",
      city: "Bilbao",
      country: "España",
      postalCode: "48014",
      phone: "+34 94 555 1234",
      email: "norte@rutapulso.com",
      managerName: "Javier López",
      managerPhone: "+34 94 555 1234",
      managerEmail: "javier@rutapulso.com",
      capacity: 3000,
      currentUsage: 2200,
      status: "active",
      isDefault: false,
      coordinates: { lat: 43.263, lng: -2.935 },
      openingHours: {
        open: "08:00",
        close: "19:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      },
      createdAt: "2023-03-20",
      updatedAt: "2024-11-15",
    },
    {
      id: "WH-003",
      code: "ALM-003",
      name: "Almacén Sur Sevilla",
      address: "Ctra. Cádiz Km 12",
      city: "Sevilla",
      country: "España",
      postalCode: "41013",
      phone: "+34 95 111 2222",
      email: "sur@rutapulso.com",
      managerName: "Antonio García",
      managerPhone: "+34 95 111 2222",
      managerEmail: "antonio@rutapulso.com",
      capacity: 2000,
      currentUsage: 1800,
      status: "active",
      isDefault: false,
      coordinates: { lat: 37.3891, lng: -5.9845 },
      openingHours: {
        open: "08:30",
        close: "18:30",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      },
      createdAt: "2023-07-10",
      updatedAt: "2024-10-20",
    },
    {
      id: "WH-004",
      code: "ALM-004",
      name: "Almacén Este Barcelona",
      address: "C/ Provença 200",
      city: "Barcelona",
      country: "España",
      postalCode: "08036",
      phone: "+34 93 333 4444",
      email: "este@rutapulso.com",
      managerName: "Marta García",
      managerPhone: "+34 93 333 4444",
      managerEmail: "marta@rutapulso.com",
      capacity: 1500,
      currentUsage: 1200,
      status: "active",
      isDefault: false,
      coordinates: { lat: 41.3851, lng: 2.1734 },
      openingHours: {
        open: "09:00",
        close: "18:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      },
      createdAt: "2023-11-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "WH-005",
      code: "ALM-005",
      name: "Almacén Mantenimiento",
      address: "Av. América 50",
      city: "Madrid",
      country: "España",
      postalCode: "28028",
      phone: "+34 91 555 6666",
      email: "mantenimiento@rutapulso.com",
      managerName: "Luis Martín",
      managerPhone: "+34 91 555 6666",
      managerEmail: "luis@rutapulso.com",
      capacity: 1000,
      currentUsage: 0,
      status: "maintenance",
      isDefault: false,
      coordinates: { lat: 40.432, lng: -3.662 },
      openingHours: {
        open: "08:00",
        close: "17:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      },
      createdAt: "2024-11-01",
      updatedAt: "2024-11-15",
    },
  ]);

  filteredWarehouses = computed(() => {
    let result = this.warehouses();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();

    if (term) {
      result = result.filter(
        (w: any) =>
          w.name.toLowerCase().includes(term) ||
          w.code.toLowerCase().includes(term) ||
          w.city.toLowerCase().includes(term) ||
          w.managerName.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((w: any) => w.status === status);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  });

  paginatedWarehouses = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredWarehouses().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredWarehouses().length / this.pageSize),
  );

  activeCount = computed(
    () => this.warehouses().filter((w: any) => w.status === "active").length,
  );
  totalCapacity = computed(() =>
    this.warehouses().reduce((sum: number, w: any) => sum + w.capacity, 0),
  );
  totalUsagePercent = computed(() => {
    const totalCap = this.totalCapacity();
    const totalUsage = this.warehouses().reduce(
      (sum: number, w: any) => sum + w.currentUsage,
      0,
    );
    return totalCap > 0 ? Math.round((totalUsage / totalCap) * 100) : 0;
  });

  filterWarehouses() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateWarehouseModal() {
    console.log("Create warehouse modal");
  }

  viewWarehouse(warehouse: any) {
    console.log("View warehouse", warehouse);
  }

  editWarehouse(warehouse: any) {
    console.log("Edit warehouse", warehouse);
  }

  duplicateWarehouse(warehouse: any) {
    console.log("Duplicate warehouse", warehouse);
  }

  viewStock(warehouse: any) {
    console.log("View stock", warehouse);
    this.warehouseMenuOpen.set(null);
  }

  setAsDefault(warehouse: any) {
    console.log("Set as default", warehouse);
    this.warehouseMenuOpen.set(null);
  }

  closeWarehouse(warehouse: any) {
    console.log("Close warehouse", warehouse);
    this.warehouseMenuOpen.set(null);
  }

  reactivateWarehouse(warehouse: any) {
    console.log("Reactivate warehouse", warehouse);
    this.warehouseMenuOpen.set(null);
  }

  deleteWarehouse(warehouse: any) {
    console.log("Delete warehouse", warehouse);
    this.warehouseMenuOpen.set(null);
  }

  toggleWarehouseMenu(warehouse: any, event: MouseEvent) {
    event.stopPropagation();
    this.warehouseMenuOpen.set(
      this.warehouseMenuOpen() === warehouse.id ? null : warehouse.id,
    );
  }

  getUsagePercent(warehouse: any): number {
    if (warehouse.capacity === 0) return 0;
    return Math.round((warehouse.currentUsage / warehouse.capacity) * 100);
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      maintenance: "badge-warning",
      closed: "badge-error",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activo",
      inactive: "Inactivo",
      maintenance: "Mantenimiento",
      closed: "Cerrado",
    };
    return labels[status] || status;
  }

  formatNumber(num: number): string {
    return new Intl.NumberFormat("es-ES").format(num);
  }
}
