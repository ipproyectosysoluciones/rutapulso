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
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Package,
  Truck as TruckIcon,
  RotateCw,
  AlertTriangle,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type MovementType = "in" | "out" | "transfer" | "adjustment" | "return";
type MovementStatus = "pending" | "completed" | "cancelled" | "draft";

interface StockMovement {
  id: string;
  reference: string;
  type: MovementType;
  status: MovementStatus;
  partId: string;
  partName: string;
  partNumber: string;
  warehouseFrom?: string;
  warehouseTo?: string;
  quantity: number;
  unitCost: number;
  totalCost: number;
  reason: string;
  performedBy: string;
  date: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-inventory-movements",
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
              Movimientos de Stock
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Historial y control de entradas, salidas y transferencias
            </p>
          </div>
        </div>
        <div class="flex gap-2">
          <rtp-button variant="primary" (click)="openCreateMovementModal()">
            <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
            Nuevo movimiento
          </rtp-button>
          <rtp-button variant="secondary" (click)="refreshMovements()">
            <lucide-icon [img]="RefreshIcon" class="w-4 h-4" />
            Actualizar
          </rtp-button>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="ArrowUpRightIcon"
                class="w-6 h-6 text-green-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Entradas (mes)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ inCount() }}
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
                [img]="ArrowDownRightIcon"
                class="w-6 h-6 text-red-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Salidas (mes)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ outCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="RotateCwIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Transferencias (mes)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ transferCount() }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Pendientes</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ pendingCount() }}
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
              placeholder="Buscar movimientos..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterMovements()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterMovements()"
              >
                <option value="">Todos los tipos</option>
                <option value="in">Entrada</option>
                <option value="out">Salida</option>
                <option value="transfer">Transferencia</option>
                <option value="adjustment">Ajuste</option>
                <option value="return">Devolución</option>
              </select>
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterMovements()"
              >
                <option value="">Todos los estados</option>
                <option value="completed">Completados</option>
                <option value="pending">Pendientes</option>
                <option value="draft">Borradores</option>
                <option value="cancelled">Cancelados</option>
              </select>
              <div class="flex gap-2">
                <rtp-input
                  placeholder="Desde"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateFrom"
                  (ngModelChange)="filterMovements()"
                />
                <rtp-input
                  placeholder="Hasta"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateTo"
                  (ngModelChange)="filterMovements()"
                />
              </div>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Movements Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Referencia</th>
                <th>Tipo</th>
                <th>Parte</th>
                <th>Almacén Origen</th>
                <th>Almacén Destino</th>
                <th>Cantidad</th>
                <th>Coste unit.</th>
                <th>Coste total</th>
                <th>Estado</th>
                <th>Fecha</th>
                <th>Realizado por</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (movement of paginatedMovements(); track movement.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ movement.reference }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ movement.id }}
                    </p>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTypeBadgeClass(movement.type)"
                    >
                      <lucide-icon
                        [img]="getTypeIcon(movement.type)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getTypeLabel(movement.type) }}
                    </span>
                  </td>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ movement.partName }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ movement.partNumber }}
                    </p>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ movement.warehouseFrom || "-" }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ movement.warehouseTo || "-" }}
                  </td>
                  <td class="font-mono">{{ movement.quantity }}</td>
                  <td class="font-mono">
                    {{ formatCurrency(movement.unitCost) }}
                  </td>
                  <td class="font-mono font-medium">
                    {{ formatCurrency(movement.totalCost) }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(movement.status)"
                    >
                      {{ getStatusLabel(movement.status) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(movement.date) }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ movement.performedBy }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewMovement(movement)"
                        aria-label="Ver movimiento"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editMovement(movement)"
                        aria-label="Editar movimiento"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (movement.status === "draft") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="confirmMovement(movement)"
                          aria-label="Confirmar movimiento"
                        >
                          <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteMovement(movement)"
                        aria-label="Eliminar movimiento"
                      >
                        <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                      </rtp-button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="13"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="PackageIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron movimientos</p>
                    @if (searchTerm() || typeFilter() || statusFilter()) {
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
                Math.min(currentPage() * pageSize(), filteredMovements().length)
              }}
              de {{ filteredMovements().length }}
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
export class MovementsComponent {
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
  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly ArrowDownRightIcon = ArrowDownRight;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly PackageIcon = Package;
  readonly RotateCwIcon = RotateCw;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckIcon = AlertTriangle;

  searchTerm = signal("");
  typeFilter = signal<"in" | "out" | "transfer" | "adjustment" | "return" | "">(
    "",
  );
  statusFilter = signal<"pending" | "completed" | "cancelled" | "draft" | "">(
    "",
  );
  dateFrom = signal("");
  dateTo = signal("");
  currentPage = signal(1);
  pageSize = 20;

  movements = signal<StockMovement[]>([
    {
      id: "MOV-001",
      reference: "ENT-2024-001",
      type: "in",
      status: "completed",
      partId: "PRT-001",
      partName: "Filtro aceite 5W30",
      partNumber: "FLT-001",
      warehouseFrom: undefined,
      warehouseTo: "Almacén Central",
      quantity: 100,
      unitCost: 12.5,
      totalCost: 1250.0,
      reason: "Compra proveedor",
      performedBy: "Carlos García",
      date: "2024-12-15",
      notes: "Recepción pedido PO-2024-234",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "MOV-002",
      reference: "SAL-2024-001",
      type: "out",
      status: "completed",
      partId: "PRT-001",
      partName: "Filtro aceite 5W30",
      partNumber: "FLT-001",
      warehouseFrom: "Almacén Central",
      warehouseTo: undefined,
      quantity: 20,
      unitCost: 12.5,
      totalCost: 250.0,
      reason: "Mantenimiento WO-2024-089",
      performedBy: "María Rodríguez",
      date: "2024-12-14",
      notes: "Cambio aceite vehículo ABC-1234",
      createdAt: "2024-12-14",
      updatedAt: "2024-12-14",
    },
    {
      id: "MOV-003",
      reference: "TRF-2024-001",
      type: "transfer",
      status: "completed",
      partId: "PRT-002",
      partName: "Neumático 315/80R22.5",
      partNumber: "TRE-001",
      warehouseFrom: "Almacén Norte",
      warehouseTo: "Almacén Sur",
      quantity: 10,
      unitCost: 280.0,
      totalCost: 2800.0,
      reason: "Rebalanceo stock",
      performedBy: "Juan Pérez",
      date: "2024-12-13",
      notes: "Transferencia por demanda zona sur",
      createdAt: "2024-12-13",
      updatedAt: "2024-12-13",
    },
    {
      id: "MOV-004",
      reference: "AJU-2024-001",
      type: "adjustment",
      status: "completed",
      partId: "PRT-003",
      partName: "Pastillas freno delanteras",
      partNumber: "BRK-001",
      warehouseFrom: undefined,
      warehouseTo: undefined,
      quantity: -5,
      unitCost: 45.0,
      totalCost: -225.0,
      reason: "Diferencia inventario",
      performedBy: "Ana Martínez",
      date: "2024-12-12",
      notes: "Ajuste por rotura detectada",
      createdAt: "2024-12-12",
      updatedAt: "2024-12-12",
    },
    {
      id: "MOV-005",
      reference: "DEV-2024-001",
      type: "return",
      status: "pending",
      partId: "PRT-004",
      partName: "Batería 12V 100Ah",
      partNumber: "BAT-001",
      warehouseFrom: "Taller Móvil",
      warehouseTo: "Almacén Central",
      quantity: 2,
      unitCost: 85.0,
      totalCost: 170.0,
      reason: "Devolución garantía",
      performedBy: "Pedro López",
      date: "2024-12-11",
      notes: "Defecto fabricación lote BAT-2024-005",
      createdAt: "2024-12-11",
      updatedAt: "2024-12-11",
    },
    {
      id: "MOV-006",
      reference: "ENT-2024-002",
      type: "in",
      status: "completed",
      partId: "PRT-005",
      partName: "AdBlue 10L",
      partNumber: "ADB-001",
      warehouseFrom: undefined,
      warehouseTo: "Almacén Central",
      quantity: 200,
      unitCost: 8.9,
      totalCost: 1780.0,
      reason: "Compra proveedor",
      performedBy: "Carlos García",
      date: "2024-12-10",
      notes: "Recepción pedido PO-2024-235",
      createdAt: "2024-12-10",
      updatedAt: "2024-12-10",
    },
    {
      id: "MOV-007",
      reference: "SAL-2024-002",
      type: "out",
      status: "completed",
      partId: "PRT-005",
      partName: "AdBlue 10L",
      partNumber: "ADB-001",
      warehouseFrom: "Almacén Central",
      warehouseTo: undefined,
      quantity: 50,
      unitCost: 8.9,
      totalCost: 445.0,
      reason: "Repostaje flota",
      performedBy: "María Rodríguez",
      date: "2024-12-09",
      notes: "Repostaje vehículos ruta Norte",
      createdAt: "2024-12-09",
      updatedAt: "2024-12-09",
    },
  ]);

  filteredMovements = computed(() => {
    let result = this.movements();
    const term = this.searchTerm().toLowerCase();
    const type = this.typeFilter();
    const status = this.statusFilter();
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;

    if (term) {
      result = result.filter(
        (m: StockMovement) =>
          m.reference.toLowerCase().includes(term) ||
          m.partName.toLowerCase().includes(term) ||
          m.partNumber.toLowerCase().includes(term) ||
          m.id.toLowerCase().includes(term),
      );
    }
    if (type) {
      result = result.filter((m: StockMovement) => m.type === type);
    }
    if (status) {
      result = result.filter((m: StockMovement) => m.status === status);
    }
    if (from) {
      result = result.filter((m: StockMovement) => new Date(m.date) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((m: StockMovement) => new Date(m.date) <= toEnd);
    }

    return result.sort(
      (a: StockMovement, b: StockMovement) =>
        new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  });

  paginatedMovements = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredMovements().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredMovements().length / this.pageSize),
  );

  inCount = computed(
    () =>
      this.movements().filter(
        (m: StockMovement) =>
          m.type === "in" &&
          m.status === "completed" &&
          new Date(m.date) >=
            new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      ).length,
  );
  outCount = computed(
    () =>
      this.movements().filter(
        (m: StockMovement) =>
          m.type === "out" &&
          m.status === "completed" &&
          new Date(m.date) >=
            new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      ).length,
  );
  transferCount = computed(
    () =>
      this.movements().filter(
        (m: StockMovement) =>
          m.type === "transfer" &&
          m.status === "completed" &&
          new Date(m.date) >=
            new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      ).length,
  );
  pendingCount = computed(
    () =>
      this.movements().filter(
        (m: StockMovement) => m.status === "pending" || m.status === "draft",
      ).length,
  );

  filterMovements() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  refreshMovements() {
    console.log("Refresh movements");
  }

  openCreateMovementModal() {
    console.log("Create movement modal");
  }

  viewMovement(movement: StockMovement) {
    console.log("View movement", movement);
  }

  editMovement(movement: StockMovement) {
    console.log("Edit movement", movement);
  }

  confirmMovement(movement: StockMovement) {
    console.log("Confirm movement", movement);
  }

  deleteMovement(movement: StockMovement) {
    console.log("Delete movement", movement);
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

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
    }).format(amount);
  }

  getTypeBadgeClass(type: MovementType): string {
    const classes: Record<MovementType, string> = {
      in: "badge-success",
      out: "badge-error",
      transfer: "badge-info",
      adjustment: "badge-warning",
      return: "badge-warning",
    };
    return classes[type];
  }

  getTypeIcon(type: MovementType) {
    const icons: Record<MovementType, any> = {
      in: this.ArrowUpRightIcon,
      out: this.ArrowDownRightIcon,
      transfer: this.RotateCwIcon,
      adjustment: this.AlertTriangleIcon,
      return: this.AlertTriangleIcon,
    };
    return icons[type];
  }

  getTypeLabel(type: MovementType): string {
    const labels: Record<MovementType, string> = {
      in: "Entrada",
      out: "Salida",
      transfer: "Transferencia",
      adjustment: "Ajuste",
      return: "Devolución",
    };
    return labels[type];
  }

  getStatusBadgeClass(status: MovementStatus): string {
    const classes: Record<MovementStatus, string> = {
      completed: "badge-success",
      pending: "badge-warning",
      cancelled: "badge-neutral",
      draft: "badge-neutral",
    };
    return classes[status];
  }

  getStatusLabel(status: MovementStatus): string {
    const labels: Record<MovementStatus, string> = {
      completed: "Completado",
      pending: "Pendiente",
      cancelled: "Cancelado",
      draft: "Borrador",
    };
    return labels[status];
  }
}
