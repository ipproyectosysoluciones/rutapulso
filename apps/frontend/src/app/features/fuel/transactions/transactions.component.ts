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
  CreditCard,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Truck as TruckIcon,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type TransactionType =
  "purchase" | "sale" | "transfer" | "adjustment" | "return";
type TransactionStatus = "pending" | "completed" | "cancelled" | "failed";

interface FuelTransaction {
  id: string;
  transactionNumber: string;
  type: TransactionType;
  status: TransactionStatus;
  vehicleId?: string;
  vehiclePlate?: string;
  driverId?: string;
  driverName?: string;
  stationId?: string;
  stationName?: string;
  fuelType: string;
  quantity: number;
  unit: "liters" | "gallons";
  pricePerUnit: number;
  totalAmount: number;
  currency: string;
  paymentMethod: string;
  transactionDate: string;
  odometerReading?: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-fuel-transactions",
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
              Transacciones de Combustible
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Historial de compras y consumos de combustible
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateTransactionModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva transacción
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
                [img]="FileTextIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total transacciones
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ transactions().length }}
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
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="DollarSignIcon"
                class="w-6 h-6 text-blue-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Volumen total (L)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatNumber(totalVolume()) }}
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
                Importe total
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalAmount()) }}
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
              placeholder="Buscar transacciones..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterTransactions()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterTransactions()"
              >
                <option value="">Todos los tipos</option>
                <option value="purchase">Compra</option>
                <option value="sale">Venta</option>
                <option value="transfer">Transferencia</option>
                <option value="adjustment">Ajuste</option>
                <option value="return">Devolución</option>
              </select>
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterTransactions()"
              >
                <option value="">Todos los estados</option>
                <option value="completed">Completada</option>
                <option value="pending">Pendiente</option>
                <option value="cancelled">Cancelada</option>
                <option value="failed">Fallida</option>
              </select>
              <select
                class="input"
                [(ngModel)]="fuelTypeFilter"
                (ngModelChange)="filterTransactions()"
              >
                <option value="">Todos los combustibles</option>
                <option value="diesel">Diésel</option>
                <option value="gasoline">Gasolina</option>
                <option value="adblue">AdBlue</option>
                <option value="cng">GNC</option>
                <option value="lng">GNL</option>
              </select>
              <div class="flex gap-2">
                <rtp-input
                  placeholder="Desde"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateFrom"
                  (ngModelChange)="filterTransactions()"
                />
                <rtp-input
                  placeholder="Hasta"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateTo"
                  (ngModelChange)="filterTransactions()"
                />
              </div>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Transactions Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Transacción</th>
                <th>Tipo</th>
                <th>Vehículo</th>
                <th>Conductor</th>
                <th>Estación</th>
                <th>Combustible</th>
                <th>Cantidad (L)</th>
                <th>Precio/L</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Fecha</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (tx of paginatedTransactions(); track tx.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ tx.transactionNumber }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ tx.id }}
                    </p>
                  </td>
                  <td>
                    <span class="badge" [class]="getTypeBadgeClass(tx.type)">
                      {{ getTypeLabel(tx.type) }}
                    </span>
                  </td>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ tx.vehiclePlate || "-" }}
                    </p>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ tx.vehicleId || "-" }}
                    </p>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ tx.driverName || "-" }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ tx.stationName || "-" }}
                  </td>
                  <td>
                    <span class="badge badge-info">{{ tx.fuelType }}</span>
                  </td>
                  <td class="font-mono">{{ formatNumber(tx.quantity) }}</td>
                  <td class="font-mono">
                    {{ formatCurrency(tx.pricePerUnit) }}/L
                  </td>
                  <td class="font-mono font-bold">
                    {{ formatCurrency(tx.totalAmount) }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(tx.status)"
                    >
                      {{ getStatusLabel(tx.status) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(tx.transactionDate) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewTransaction(tx)"
                        aria-label="Ver transacción"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editTransaction(tx)"
                        aria-label="Editar transacción"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteTransaction(tx)"
                        aria-label="Eliminar transacción"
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
                      [img]="FileTextIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron transacciones</p>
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
                Math.min(
                  currentPage() * pageSize(),
                  filteredTransactions().length
                )
              }}
              de {{ filteredTransactions().length }}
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
export class TransactionsComponent {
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
  readonly CreditCardIcon = CreditCard;
  readonly DollarSignIcon = DollarSign;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;

  searchTerm = signal("");
  typeFilter = signal<
    "purchase" | "sale" | "transfer" | "adjustment" | "return" | ""
  >("");
  statusFilter = signal<"pending" | "completed" | "cancelled" | "failed" | "">(
    "",
  );
  fuelTypeFilter = signal<
    "diesel" | "gasoline" | "adblue" | "cng" | "lng" | ""
  >("");
  dateFrom = signal("");
  dateTo = signal("");
  currentPage = signal(1);
  pageSize = 20;

  transactions = signal([
    {
      id: "TXN-001",
      transactionNumber: "TXN-2024-045",
      type: "purchase",
      status: "completed",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      driverId: "DRV-001",
      driverName: "Juan Pérez",
      stationId: "STN-001",
      stationName: "Repsol Madrid A-2",
      fuelType: "Diesel",
      quantity: 500,
      unit: "liters",
      pricePerUnit: 1.45,
      totalAmount: 725.0,
      currency: "EUR",
      paymentMethod: "Tarjeta flota",
      transactionDate: "2024-12-15",
      odometerReading: 45000,
      notes: "",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "TXN-002",
      transactionNumber: "TXN-2024-046",
      type: "purchase",
      status: "completed",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      driverId: "DRV-002",
      driverName: "María García",
      stationId: "STN-002",
      stationName: "Cepsa Bilbao Norte",
      fuelType: "Diesel",
      quantity: 300,
      unit: "liters",
      pricePerUnit: 1.42,
      totalAmount: 426.0,
      currency: "EUR",
      paymentMethod: "Tarjeta flota",
      transactionDate: "2024-12-14",
      odometerReading: 52000,
      notes: "",
      createdAt: "2024-12-14",
      updatedAt: "2024-12-14",
    },
    {
      id: "TXN-003",
      transactionNumber: "TXN-2024-047",
      type: "purchase",
      status: "completed",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      driverId: "DRV-003",
      driverName: "Pedro López",
      stationId: "STN-003",
      stationName: "Shell Sevilla Sur",
      fuelType: "Gasolina 95",
      quantity: 50,
      unit: "liters",
      pricePerUnit: 1.65,
      totalAmount: 82.5,
      currency: "EUR",
      paymentMethod: "Efectivo",
      transactionDate: "2024-12-13",
      odometerReading: 12000,
      notes: "",
      createdAt: "2024-12-13",
      updatedAt: "2024-12-13",
    },
    {
      id: "TXN-004",
      transactionNumber: "TXN-2024-048",
      type: "purchase",
      status: "completed",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      driverId: "DRV-004",
      driverName: "Ana Martínez",
      stationId: "STN-004",
      stationName: "BP Barcelona Centro",
      fuelType: "Diesel",
      quantity: 400,
      unit: "liters",
      pricePerUnit: 1.48,
      totalAmount: 592.0,
      currency: "EUR",
      paymentMethod: "Tarjeta flota",
      transactionDate: "2024-12-12",
      odometerReading: 85000,
      notes: "",
      createdAt: "2024-12-12",
      updatedAt: "2024-12-12",
    },
    {
      id: "TXN-005",
      transactionNumber: "TXN-2024-049",
      type: "transfer",
      status: "completed",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      driverId: "DRV-001",
      driverName: "Juan Pérez",
      stationId: "",
      stationName: "Almacén Central",
      fuelType: "AdBlue",
      quantity: 200,
      unit: "liters",
      pricePerUnit: 0.85,
      totalAmount: 170.0,
      currency: "EUR",
      paymentMethod: "Interno",
      transactionDate: "2024-12-10",
      odometerReading: 45000,
      notes: "Transferencia interna AdBlue",
      createdAt: "2024-12-10",
      updatedAt: "2024-12-10",
    },
  ]);

  filteredTransactions = computed(() => {
    let result = this.transactions();
    const term = this.searchTerm().toLowerCase();
    const type = this.typeFilter();
    const status = this.statusFilter();
    const fuelType = this.fuelTypeFilter();
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;

    if (term) {
      result = result.filter(
        (t: any) =>
          t.transactionNumber.toLowerCase().includes(term) ||
          t.vehiclePlate?.toLowerCase().includes(term) ||
          t.driverName?.toLowerCase().includes(term) ||
          t.id.toLowerCase().includes(term),
      );
    }
    if (type) {
      result = result.filter((t: any) => t.type === type);
    }
    if (status) {
      result = result.filter((t: any) => t.status === status);
    }
    if (fuelType) {
      result = result.filter((t: any) => t.fuelType === fuelType);
    }
    if (from) {
      result = result.filter((t: any) => new Date(t.transactionDate) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((t: any) => new Date(t.transactionDate) <= toEnd);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.transactionDate).getTime() -
        new Date(a.transactionDate).getTime(),
    );
  });

  paginatedTransactions = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredTransactions().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredTransactions().length / this.pageSize),
  );

  completedThisMonth = computed(
    () =>
      this.transactions().filter(
        (t: any) =>
          t.status === "completed" &&
          new Date(t.transactionDate) >=
            new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      ).length,
  );
  totalVolume = computed(() =>
    this.transactions()
      .filter((t: any) => t.status === "completed")
      .reduce((sum: number, t: any) => sum + t.quantity, 0),
  );
  totalAmount = computed(() =>
    this.transactions()
      .filter((t: any) => t.status === "completed")
      .reduce((sum: number, t: any) => sum + t.totalAmount, 0),
  );

  filterTransactions() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateTransactionModal() {
    console.log("Create transaction modal");
  }

  viewTransaction(tx: any) {
    console.log("View transaction", tx);
  }

  editTransaction(tx: any) {
    console.log("Edit transaction", tx);
  }

  deleteTransaction(tx: any) {
    console.log("Delete transaction", tx);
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

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
    }).format(amount);
  }

  getTypeBadgeClass(type: string): string {
    const classes: Record<string, string> = {
      purchase: "badge-success",
      sale: "badge-info",
      transfer: "badge-warning",
      adjustment: "badge-info",
      return: "badge-warning",
    };
    return classes[type] || "badge-neutral";
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      purchase: "Compra",
      sale: "Venta",
      transfer: "Transferencia",
      adjustment: "Ajuste",
      return: "Devolución",
    };
    return labels[type] || type;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      completed: "badge-success",
      pending: "badge-warning",
      cancelled: "badge-error",
      failed: "badge-error",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      completed: "Completada",
      pending: "Pendiente",
      cancelled: "Cancelada",
      failed: "Fallida",
    };
    return labels[status] || status;
  }
}
