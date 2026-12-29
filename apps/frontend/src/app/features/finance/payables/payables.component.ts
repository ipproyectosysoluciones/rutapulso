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
  DollarSign,
  CreditCard,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Upload,
  Send,
  Clock,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type PayableStatus =
  "pending" | "approved" | "paid" | "overdue" | "cancelled" | "disputed";
type PayableCategory =
  | "fuel"
  | "maintenance"
  | "tires"
  | "insurance"
  | "taxes"
  | "services"
  | "salaries"
  | "rent"
  | "utilities"
  | "other";

interface Payable {
  id: string;
  invoiceNumber: string;
  supplier: string;
  supplierEmail: string;
  category: PayableCategory;
  description: string;
  amount: number;
  currency: string;
  invoiceDate: string;
  dueDate: string;
  status: PayableStatus;
  paymentDate?: string;
  paymentMethod?: string;
  paymentReference?: string;
  attachments: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-finance-payables",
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
              Cuentas por Pagar
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona facturas de proveedores y pagos pendientes
            </p>
          </div>
        </div>
        <div class="flex gap-2">
          <rtp-button variant="primary" (click)="openCreatePayableModal()">
            <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
            Nueva factura
          </rtp-button>
          <rtp-button variant="secondary" (click)="importPayables()">
            <lucide-icon [img]="UploadIcon" class="w-4 h-4" />
            Importar
          </rtp-button>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="DollarSignIcon"
                class="w-6 h-6 text-red-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total pendiente
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalPending()) }}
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
                {{ formatCurrency(overdueAmount()) }}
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
                Pagadas (mes)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(paidThisMonth()) }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Por vencer (7 días)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(dueSoonAmount()) }}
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
              placeholder="Buscar facturas..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterPayables()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterPayables()"
              >
                <option value="">Todos los estados</option>
                <option value="pending">Pendientes</option>
                <option value="approved">Aprobadas</option>
                <option value="paid">Pagadas</option>
                <option value="overdue">Vencidas</option>
                <option value="cancelled">Canceladas</option>
                <option value="disputed">En disputa</option>
              </select>
              <select
                class="input"
                [(ngModel)]="categoryFilter"
                (ngModelChange)="filterPayables()"
              >
                <option value="">Todas las categorías</option>
                <option value="fuel">Combustible</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="tires">Neumáticos</option>
                <option value="insurance">Seguros</option>
                <option value="taxes">Impuestos</option>
                <option value="services">Servicios</option>
                <option value="salaries">Nóminas</option>
                <option value="rent">Alquileres</option>
                <option value="utilities">Servicios básicos</option>
                <option value="other">Otros</option>
              </select>
              <div class="flex gap-2">
                <rtp-input
                  placeholder="Desde"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateFrom"
                  (ngModelChange)="filterPayables()"
                />
                <rtp-input
                  placeholder="Hasta"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateTo"
                  (ngModelChange)="filterPayables()"
                />
              </div>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Payables Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Factura</th>
                <th>Proveedor</th>
                <th>Categoría</th>
                <th>Fecha factura</th>
                <th>Vencimiento</th>
                <th>Importe</th>
                <th>Estado</th>
                <th>Pago</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (payable of paginatedPayables(); track payable.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ payable.invoiceNumber }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ payable.id }}
                    </p>
                  </td>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ payable.supplier }}
                      </p>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        {{ payable.supplierEmail }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getCategoryBadgeClass(payable.category)"
                    >
                      {{ getCategoryLabel(payable.category) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(payable.invoiceDate) }}
                  </td>
                  <td
                    class="whitespace-nowrap"
                    [class.text-red-600]="
                      isOverdue(payable.dueDate) && payable.status !== 'paid'
                    "
                  >
                    {{ formatDate(payable.dueDate) }}
                  </td>
                  <td class="font-mono font-medium text-red-600">
                    {{ formatCurrency(payable.amount) }} {{ payable.currency }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(payable.status)"
                    >
                      {{ getStatusLabel(payable.status) }}
                    </span>
                  </td>
                  <td>
                    @if (payable.status === "paid") {
                      <span
                        class="text-green-600 dark:text-green-400 font-medium"
                      >
                        {{ formatDate(payable.paymentDate!) }}
                      </span>
                    } @else {
                      <span class="text-navy-500 dark:text-navy-400"
                        >Pendiente</span
                      >
                    }
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewPayable(payable)"
                        aria-label="Ver factura"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editPayable(payable)"
                        aria-label="Editar factura"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (
                        payable.status === "pending" ||
                        payable.status === "approved"
                      ) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="approvePayable(payable)"
                          aria-label="Aprobar factura"
                        >
                          <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="markPaid(payable)"
                          aria-label="Marcar como pagada"
                        >
                          <lucide-icon [img]="DollarSignIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      @if (payable.status === "overdue") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="sendReminder(payable)"
                          aria-label="Enviar recordatorio"
                        >
                          <lucide-icon [img]="SendIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deletePayable(payable)"
                        aria-label="Eliminar factura"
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
                      [img]="FileTextIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron facturas</p>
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
              {{
                Math.min(currentPage() * pageSize(), filteredPayables().length)
              }}
              de {{ filteredPayables().length }}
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
export class PayablesComponent {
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
  readonly DollarSignIcon = DollarSign;
  readonly CreditCardIcon = CreditCard;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly UploadIcon = Upload;
  readonly SendIcon = Send;
  readonly ClockIcon = Clock;

  searchTerm = signal("");
  statusFilter = signal<
    "pending" | "approved" | "paid" | "overdue" | "cancelled" | "disputed" | ""
  >("");
  categoryFilter = signal<
    | "fuel"
    | "maintenance"
    | "tires"
    | "insurance"
    | "taxes"
    | "services"
    | "salaries"
    | "rent"
    | "utilities"
    | "other"
    | ""
  >("");
  dateFrom = signal("");
  dateTo = signal("");
  currentPage = signal(1);
  pageSize = 20;

  payables = signal<Payable[]>([
    {
      id: "PAY-001",
      invoiceNumber: "FAC-2024-045",
      supplier: "Repsol",
      supplierEmail: "facturas@repsol.com",
      category: "fuel",
      description: "Combustible flota Noviembre",
      amount: 3875.5,
      currency: "EUR",
      invoiceDate: "2024-11-30",
      dueDate: "2024-12-15",
      status: "pending",
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "PAY-002",
      invoiceNumber: "FAC-2024-046",
      supplier: "Michelin",
      supplierEmail: "comercial@michelin.es",
      category: "tires",
      description: "20 neumáticos 315/80R22.5",
      amount: 5600.0,
      currency: "EUR",
      invoiceDate: "2024-11-25",
      dueDate: "2024-12-10",
      status: "overdue",
      attachments: [],
      notes: "",
      createdAt: "2024-11-25",
      updatedAt: "2024-12-10",
    },
    {
      id: "PAY-003",
      invoiceNumber: "FAC-2024-047",
      supplier: "Allianz Seguros",
      supplierEmail: "facturacion@allianz.es",
      category: "insurance",
      description: "Renovación seguro flota 2025",
      amount: 24500.0,
      currency: "EUR",
      invoiceDate: "2024-12-01",
      dueDate: "2025-01-01",
      status: "pending",
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "PAY-004",
      invoiceNumber: "FAC-2024-048",
      supplier: "Taller Neumáticos Express",
      supplierEmail: "admin@nexpress.es",
      category: "maintenance",
      description: "Cambio neumáticos vehículo ABC-1234",
      amount: 1240.0,
      currency: "EUR",
      invoiceDate: "2024-11-20",
      dueDate: "2024-12-05",
      status: "paid",
      paymentDate: "2024-12-04",
      paymentMethod: "Transferencia",
      paymentReference: "TRF-2024-12-04-001",
      attachments: [],
      notes: "",
      createdAt: "2024-11-20",
      updatedAt: "2024-12-04",
    },
    {
      id: "PAY-005",
      invoiceNumber: "FAC-2024-049",
      supplier: "Ayuntamiento Madrid - Impuesto Circulación",
      supplierEmail: "tributos@madrid.es",
      category: "taxes",
      description: "Impuesto circulación 2025 - 35 vehículos",
      amount: 3200.0,
      currency: "EUR",
      invoiceDate: "2024-12-01",
      dueDate: "2024-12-20",
      status: "pending",
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "PAY-006",
      invoiceNumber: "FAC-2024-050",
      supplier: "Servicios Informáticos CloudTech",
      supplierEmail: "facturas@cloudtech.es",
      category: "services",
      description: "Licencias SaaS mensuales Diciembre",
      amount: 890.0,
      currency: "EUR",
      invoiceDate: "2024-12-01",
      dueDate: "2024-12-10",
      status: "approved",
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "PAY-007",
      invoiceNumber: "FAC-2024-051",
      supplier: "Grupo Norte - Alquiler naves",
      supplierEmail: "admin@gruponorte.es",
      category: "rent",
      description: "Alquiler nave logística Diciembre",
      amount: 4500.0,
      currency: "EUR",
      invoiceDate: "2024-11-28",
      dueDate: "2024-12-05",
      status: "paid",
      paymentDate: "2024-12-03",
      paymentMethod: "Transferencia",
      paymentReference: "TRF-2024-12-03-001",
      attachments: [],
      notes: "",
      createdAt: "2024-11-28",
      updatedAt: "2024-12-03",
    },
    {
      id: "PAY-008",
      invoiceNumber: "FAC-2024-052",
      supplier: "Iberdrola",
      supplierEmail: "facturas@iberdrola.es",
      category: "utilities",
      description: "Electricidad nave logística Nov",
      amount: 1250.0,
      currency: "EUR",
      invoiceDate: "2024-11-30",
      dueDate: "2024-12-15",
      status: "pending",
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
  ]);

  filteredPayables = computed(() => {
    let result = this.payables();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const category = this.categoryFilter();
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;

    if (term) {
      result = result.filter(
        (p) =>
          p.invoiceNumber.toLowerCase().includes(term) ||
          p.supplier.toLowerCase().includes(term) ||
          p.id.toLowerCase().includes(term) ||
          p.description.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((p) => p.status === status);
    }
    if (category) {
      result = result.filter((p) => p.category === category);
    }
    if (from) {
      result = result.filter((p) => new Date(p.invoiceDate) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((p) => new Date(p.invoiceDate) <= toEnd);
    }

    return result.sort(
      (a, b) =>
        new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime(),
    );
  });

  paginatedPayables = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredPayables().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredPayables().length / this.pageSize),
  );

  totalPending = computed(() =>
    this.payables()
      .filter((p) => p.status === "pending" || p.status === "approved")
      .reduce((sum, p) => sum + p.amount, 0),
  );

  overdueAmount = computed(() =>
    this.payables()
      .filter((p) => p.status === "overdue")
      .reduce((sum, p) => sum + p.amount, 0),
  );

  paidThisMonth = computed(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return this.payables()
      .filter(
        (p) =>
          p.status === "paid" &&
          p.paymentDate &&
          new Date(p.paymentDate) >= startOfMonth,
      )
      .reduce((sum, p) => sum + p.amount, 0);
  });

  dueSoonAmount = computed(() => {
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return this.payables()
      .filter(
        (p) =>
          (p.status === "pending" || p.status === "approved") &&
          new Date(p.dueDate) <= in7Days &&
          new Date(p.dueDate) >= now,
      )
      .reduce((sum, p) => sum + p.amount, 0);
  });

  filterPayables() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  openCreatePayableModal() {
    console.log("Create payable modal");
  }

  importPayables() {
    console.log("Import payables");
  }

  viewPayable(payable: Payable) {
    console.log("View payable", payable);
  }

  editPayable(payable: Payable) {
    console.log("Edit payable", payable);
  }

  approvePayable(payable: Payable) {
    console.log("Approve payable", payable);
  }

  markPaid(payable: Payable) {
    console.log("Mark paid", payable);
  }

  sendReminder(payable: Payable) {
    console.log("Send reminder", payable);
  }

  deletePayable(payable: Payable) {
    console.log("Delete payable", payable);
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

  isOverdue(dueDate: string): boolean {
    return new Date(dueDate) < new Date();
  }

  getCategoryBadgeClass(category: PayableCategory): string {
    const classes: Record<PayableCategory, string> = {
      fuel: "badge-warning",
      maintenance: "badge-success",
      tires: "badge-warning",
      insurance: "badge-info",
      taxes: "badge-error",
      services: "badge-info",
      salaries: "badge-info",
      rent: "badge-warning",
      utilities: "badge-info",
      other: "badge-neutral",
    };
    return classes[category];
  }

  getCategoryLabel(category: PayableCategory): string {
    const labels: Record<PayableCategory, string> = {
      fuel: "Combustible",
      maintenance: "Mantenimiento",
      tires: "Neumáticos",
      insurance: "Seguros",
      taxes: "Impuestos",
      services: "Servicios",
      salaries: "Nóminas",
      rent: "Alquileres",
      utilities: "Servicios básicos",
      other: "Otros",
    };
    return labels[category];
  }

  getStatusBadgeClass(status: PayableStatus): string {
    const classes: Record<PayableStatus, string> = {
      pending: "badge-warning",
      approved: "badge-info",
      paid: "badge-success",
      overdue: "badge-error",
      cancelled: "badge-neutral",
      disputed: "badge-error",
    };
    return classes[status];
  }

  getStatusLabel(status: PayableStatus): string {
    const labels: Record<PayableStatus, string> = {
      pending: "Pendiente",
      approved: "Aprobada",
      paid: "Pagada",
      overdue: "Vencida",
      cancelled: "Cancelada",
      disputed: "En disputa",
    };
    return labels[status];
  }
}
