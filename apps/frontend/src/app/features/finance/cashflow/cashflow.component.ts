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
  TrendingUp,
  TrendingDown,
  DollarSign,
  CreditCard,
  Banknote,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type CashflowType = "income" | "expense";
type CashflowStatus = "pending" | "completed" | "cancelled" | "overdue";

interface CashflowEntry {
  id: string;
  date: string;
  type: CashflowType;
  category: string;
  description: string;
  amount: number;
  status: CashflowStatus;
  paymentMethod: string;
  reference: string;
  vehicleId?: string;
  workOrderId?: string;
}

@Component({
  selector: "rtp-finance-cashflow",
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
              Flujo de Caja
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona ingresos y egresos de la flota
            </p>
          </div>
        </div>
        <div class="flex gap-2">
          <rtp-button variant="primary" (click)="openCreateEntryModal()">
            <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
            Nuevo movimiento
          </rtp-button>
          <rtp-button variant="secondary" (click)="refreshCashflow()">
            <lucide-icon [img]="RefreshIcon" class="w-4 h-4" />
            Actualizar
          </rtp-button>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="TrendingUpIcon"
                class="w-6 h-6 text-green-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Ingresos (mes)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalIncome()) }}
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
                [img]="TrendingDownIcon"
                class="w-6 h-6 text-red-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Egresos (mes)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalExpenses()) }}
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
                [img]="DollarSignIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Balance neto
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
                [class.text-green-600]="netBalance() >= 0"
                [class.text-red-600]="netBalance() < 0"
              >
                {{ formatCurrency(netBalance()) }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Pendientes</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(pendingAmount()) }}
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
              (ngModelChange)="filterEntries()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterEntries()"
              >
                <option value="">Todos los tipos</option>
                <option value="income">Ingresos</option>
                <option value="expense">Egresos</option>
              </select>
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterEntries()"
              >
                <option value="">Todos los estados</option>
                <option value="completed">Completados</option>
                <option value="pending">Pendientes</option>
                <option value="overdue">Vencidos</option>
                <option value="cancelled">Cancelados</option>
              </select>
              <select
                class="input"
                [(ngModel)]="categoryFilter"
                (ngModelChange)="filterEntries()"
              >
                <option value="">Todas las categorías</option>
                <option value="fuel">Combustible</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="tires">Neumáticos</option>
                <option value="insurance">Seguros</option>
                <option value="taxes">Impuestos</option>
                <option value="salaries">Nóminas</option>
                <option value="services">Servicios</option>
                <option value="other">Otros</option>
              </select>
              <div class="flex gap-2">
                <rtp-input
                  placeholder="Desde"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateFrom"
                  (ngModelChange)="filterEntries()"
                />
                <rtp-input
                  placeholder="Hasta"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateTo"
                  (ngModelChange)="filterEntries()"
                />
              </div>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Cashflow Entries Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Tipo</th>
                <th>Categoría</th>
                <th>Descripción</th>
                <th>Importe</th>
                <th>Estado</th>
                <th>Método pago</th>
                <th>Referencia</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (entry of paginatedEntries(); track entry.id) {
                <tr>
                  <td class="whitespace-nowrap">
                    {{ formatDate(entry.date) }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class.badge-success]="entry.type === 'income'"
                      [class.badge-error]="entry.type === 'expense'"
                    >
                      <lucide-icon
                        [img]="
                          entry.type === 'income'
                            ? TrendingUpIcon
                            : TrendingDownIcon
                        "
                        class="w-3 h-3 mr-1"
                      />
                      {{ entry.type === "income" ? "Ingreso" : "Egreso" }}
                    </span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ entry.category }}
                  </td>
                  <td class="max-w-xs truncate text-navy-900 dark:text-white">
                    {{ entry.description }}
                  </td>
                  <td
                    class="font-mono font-medium"
                    [class.text-green-600]="entry.type === 'income'"
                    [class.text-red-600]="entry.type === 'expense'"
                  >
                    {{ entry.type === "income" ? "+" : "-"
                    }}{{ formatCurrency(entry.amount) }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(entry.status)"
                    >
                      {{ getStatusLabel(entry.status) }}
                    </span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ entry.paymentMethod }}
                  </td>
                  <td
                    class="font-mono text-sm text-navy-500 dark:text-navy-400"
                  >
                    {{ entry.reference }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewEntry(entry)"
                        aria-label="Ver detalles"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editEntry(entry)"
                        aria-label="Editar"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (entry.status === "pending") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="markCompleted(entry)"
                          aria-label="Marcar completado"
                        >
                          <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteEntry(entry)"
                        aria-label="Eliminar"
                      >
                        <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                      </rtp-button>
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
                      [img]="DollarSignIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron movimientos</p>
                    @if (
                      searchTerm() ||
                      typeFilter() ||
                      statusFilter() ||
                      categoryFilter() ||
                      dateFrom() ||
                      dateTo()
                    ) {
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
                Math.min(currentPage() * pageSize(), filteredEntries().length)
              }}
              de {{ filteredEntries().length }}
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
export class CashflowComponent {
  readonly TruckIcon = Truck;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly FilterIcon = Filter;
  readonly CalendarIcon = Calendar;
  readonly DownloadIcon = Download;
  readonly EyeIcon = Eye;
  readonly TrendingUpIcon = TrendingUp;
  readonly TrendingDownIcon = TrendingDown;
  readonly DollarSignIcon = DollarSign;
  readonly CreditCardIcon = CreditCard;
  readonly BanknoteIcon = Banknote;
  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly ArrowDownRightIcon = ArrowDownRight;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly ClockIcon = Calendar; // placeholder
  readonly EditIcon = Plus; // placeholder
  readonly CheckIcon = TrendingUp; // placeholder
  readonly Trash2Icon = TrendingDown; // placeholder

  searchTerm = signal("");
  typeFilter = signal<"income" | "expense" | "">("");
  statusFilter = signal<"pending" | "completed" | "cancelled" | "overdue" | "">(
    "",
  );
  categoryFilter = signal("");
  dateFrom = signal("");
  dateTo = signal("");
  currentPage = signal(1);
  pageSize = 20;

  entries = signal<CashflowEntry[]>([
    {
      id: "CF-001",
      date: "2024-12-15",
      type: "income",
      category: "Servicios",
      description: "Factura cliente TransLogistics - Noviembre",
      amount: 15420.0,
      status: "completed",
      paymentMethod: "Transferencia",
      reference: "INV-2024-045",
      vehicleId: "",
      workOrderId: "",
    },
    {
      id: "CF-002",
      date: "2024-12-14",
      type: "expense",
      category: "Combustible",
      description: "Repostaje flota Madrid - 2.500L",
      amount: 3875.5,
      status: "completed",
      paymentMethod: "Tarjeta flota",
      reference: "FUEL-2024-12-14",
      vehicleId: "",
      workOrderId: "",
    },
    {
      id: "CF-003",
      date: "2024-12-13",
      type: "expense",
      category: "Mantenimiento",
      description: "Cambio neumáticos vehículo ABC-1234",
      amount: 1240.0,
      status: "completed",
      paymentMethod: "Transferencia",
      reference: "WO-2024-089",
      vehicleId: "ABC-1234",
      workOrderId: "WO-2024-089",
    },
    {
      id: "CF-004",
      date: "2024-12-12",
      type: "income",
      category: "Servicios",
      description: "Contrato mensual FleetCorp - Diciembre",
      amount: 8900.0,
      status: "pending",
      paymentMethod: "Transferencia",
      reference: "INV-2024-046",
      vehicleId: "",
      workOrderId: "",
    },
    {
      id: "CF-005",
      date: "2024-12-11",
      type: "expense",
      category: "Seguros",
      description: "Renovación seguro flota Q1 2025",
      amount: 24500.0,
      status: "pending",
      paymentMethod: "Transferencia",
      reference: "INS-2025-001",
      vehicleId: "",
      workOrderId: "",
    },
    {
      id: "CF-006",
      date: "2024-12-10",
      type: "expense",
      category: "Neumáticos",
      description: "Compra 20 neumáticos Michelin",
      amount: 5600.0,
      status: "completed",
      paymentMethod: "Tarjeta empresa",
      reference: "PO-2024-234",
      vehicleId: "",
      workOrderId: "",
    },
    {
      id: "CF-007",
      date: "2024-12-09",
      type: "income",
      category: "Servicios",
      description: "Factura cliente LogiTrans - Noviembre",
      amount: 12300.0,
      status: "completed",
      paymentMethod: "Transferencia",
      reference: "INV-2024-044",
      vehicleId: "",
      workOrderId: "",
    },
    {
      id: "CF-008",
      date: "2024-12-08",
      type: "expense",
      category: "Mantenimiento",
      description: "Revisión 50.000km vehículo XYZ-789",
      amount: 890.0,
      status: "completed",
      paymentMethod: "Transferencia",
      reference: "WO-2024-087",
      vehicleId: "XYZ-789",
      workOrderId: "WO-2024-087",
    },
    {
      id: "CF-009",
      date: "2024-12-07",
      type: "expense",
      category: "Impuestos",
      description: "Impuesto circulación flota 2025",
      amount: 3200.0,
      status: "overdue",
      paymentMethod: "Transferencia",
      reference: "TAX-2025-001",
      vehicleId: "",
      workOrderId: "",
    },
    {
      id: "CF-010",
      date: "2024-12-06",
      type: "income",
      category: "Servicios",
      description: "Servicio urgente transporte médico",
      amount: 2100.0,
      status: "completed",
      paymentMethod: "Efectivo",
      reference: "INV-2024-043",
      vehicleId: "",
      workOrderId: "",
    },
  ]);

  filteredEntries = computed(() => {
    let result = this.entries();
    const term = this.searchTerm().toLowerCase();
    const type = this.typeFilter();
    const status = this.statusFilter();
    const category = this.categoryFilter();
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;

    if (term) {
      result = result.filter(
        (e) =>
          e.description.toLowerCase().includes(term) ||
          e.category.toLowerCase().includes(term) ||
          e.reference.toLowerCase().includes(term) ||
          e.id.toLowerCase().includes(term),
      );
    }
    if (type) {
      result = result.filter((e) => e.type === type);
    }
    if (status) {
      result = result.filter((e) => e.status === status);
    }
    if (category) {
      result = result.filter((e) => e.category === category);
    }
    if (from) {
      result = result.filter((e) => new Date(e.date) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((e) => new Date(e.date) <= toEnd);
    }

    return result.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  });

  paginatedEntries = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredEntries().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredEntries().length / this.pageSize),
  );

  totalIncome = computed(() =>
    this.entries()
      .filter(
        (e) =>
          e.type === "income" &&
          e.status === "completed" &&
          new Date(e.date) >=
            new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      )
      .reduce((sum, e) => sum + e.amount, 0),
  );

  totalExpenses = computed(() =>
    this.entries()
      .filter(
        (e) =>
          e.type === "expense" &&
          e.status === "completed" &&
          new Date(e.date) >=
            new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      )
      .reduce((sum, e) => sum + e.amount, 0),
  );

  netBalance = computed(() => this.totalIncome() - this.totalExpenses());

  pendingAmount = computed(() =>
    this.entries()
      .filter((e) => e.status === "pending")
      .reduce(
        (sum, e) => sum + (e.type === "income" ? e.amount : -e.amount),
        0,
      ),
  );

  filterEntries() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  refreshCashflow() {
    console.log("Refresh cashflow");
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

  getStatusBadgeClass(status: CashflowStatus): string {
    const classes: Record<CashflowStatus, string> = {
      completed: "badge-success",
      pending: "badge-warning",
      overdue: "badge-error",
      cancelled: "badge-neutral",
    };
    return classes[status];
  }

  getStatusLabel(status: CashflowStatus): string {
    const labels: Record<CashflowStatus, string> = {
      completed: "Completado",
      pending: "Pendiente",
      overdue: "Vencido",
      cancelled: "Cancelado",
    };
    return labels[status];
  }

  openCreateEntryModal() {
    console.log("Create entry modal");
  }

  viewEntry(entry: CashflowEntry) {
    console.log("View entry", entry);
  }

  editEntry(entry: CashflowEntry) {
    console.log("Edit entry", entry);
  }

  markCompleted(entry: CashflowEntry) {
    console.log("Mark completed", entry);
  }

  deleteEntry(entry: CashflowEntry) {
    console.log("Delete entry", entry);
  }
}
