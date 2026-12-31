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
  Send,
  Mail,
  Phone,
  Clock,
  ArrowUpRight,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type ReceivableStatus =
  | "pending"
  | "sent"
  | "paid"
  | "overdue"
  | "cancelled"
  | "partial"
  | "disputed";
type ReceivableCategory =
  "services" | "maintenance" | "fuel" | "leasing" | "insurance" | "other";

interface Receivable {
  id: string;
  invoiceNumber: string;
  client: string;
  clientEmail: string;
  clientPhone: string;
  category: ReceivableCategory;
  description: string;
  amount: number;
  currency: string;
  invoiceDate: string;
  dueDate: string;
  status: ReceivableStatus;
  paymentDate?: string;
  paymentMethod?: string;
  paymentReference?: string;
  paidAmount: number;
  attachments: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-finance-receivables",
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
              Cuentas por Cobrar
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona facturas emitidas y cobros pendientes
            </p>
          </div>
        </div>
        <div class="flex gap-2">
          <rtp-button variant="primary" (click)="openCreateReceivableModal()">
            <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
            Nueva factura
          </rtp-button>
          <rtp-button variant="secondary" (click)="sendReminders()">
            <lucide-icon [img]="SendIcon" class="w-4 h-4" />
            Enviar recordatorios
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
                [img]="DollarSignIcon"
                class="w-6 h-6 text-green-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total por cobrar
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalReceivable()) }}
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
                Cobradas (mes)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(collectedThisMonth()) }}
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

      <!-- Aging Summary -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <h3
            class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-4"
          >
            Envejecimiento de cuentas por cobrar
          </h3>
          <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div
              class="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800"
            >
              <p class="text-sm font-medium text-green-800 dark:text-green-200">
                Corriente
              </p>
              <p
                class="font-display font-bold text-2xl text-green-600 dark:text-green-400"
              >
                {{ formatCurrency(agingCurrent()) }}
              </p>
              <p class="text-sm text-green-600 dark:text-green-400">
                0-30 días
              </p>
            </div>
            <div
              class="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800"
            >
              <p class="text-sm font-medium text-blue-800 dark:text-blue-200">
                1-30 días
              </p>
              <p
                class="font-display font-bold text-2xl text-blue-600 dark:text-blue-400"
              >
                {{ formatCurrency(aging1_30()) }}
              </p>
              <p class="text-sm text-blue-600 dark:text-blue-400">31-60 días</p>
            </div>
            <div
              class="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800"
            >
              <p class="text-sm font-medium text-amber-800 dark:text-amber-200">
                31-60 días
              </p>
              <p
                class="font-display font-bold text-2xl text-amber-600 dark:text-amber-400"
              >
                {{ formatCurrency(aging31_60()) }}
              </p>
              <p class="text-sm text-amber-600 dark:text-amber-400">
                61-90 días
              </p>
            </div>
            <div
              class="p-4 bg-orange-50 dark:bg-orange-900/20 rounded-lg border border-orange-200 dark:border-orange-800"
            >
              <p
                class="text-sm font-medium text-orange-800 dark:text-orange-200"
              >
                61-90 días
              </p>
              <p
                class="font-display font-bold text-2xl text-orange-600 dark:text-orange-400"
              >
                {{ formatCurrency(aging61_90()) }}
              </p>
              <p class="text-sm text-orange-600 dark:text-orange-400">
                91-120 días
              </p>
            </div>
            <div
              class="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800"
            >
              <p class="text-sm font-medium text-red-800 dark:text-red-200">
                +90 días
              </p>
              <p
                class="font-display font-bold text-2xl text-red-600 dark:text-red-400"
              >
                {{ formatCurrency(aging90_plus()) }}
              </p>
              <p class="text-sm text-red-600 dark:text-red-400">
                Más de 90 días
              </p>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar facturas..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterReceivables()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterReceivables()"
              >
                <option value="">Todos los estados</option>
                <option value="pending">Pendientes</option>
                <option value="sent">Enviadas</option>
                <option value="paid">Cobradas</option>
                <option value="overdue">Vencidas</option>
                <option value="cancelled">Canceladas</option>
                <option value="partial">Pago parcial</option>
                <option value="disputed">En disputa</option>
              </select>
              <select
                class="input"
                [(ngModel)]="categoryFilter"
                (ngModelChange)="filterReceivables()"
              >
                <option value="">Todas las categorías</option>
                <option value="services">Servicios</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="fuel">Combustible</option>
                <option value="leasing">Leasing</option>
                <option value="insurance">Seguros</option>
                <option value="other">Otros</option>
              </select>
              <div class="flex gap-2">
                <rtp-input
                  placeholder="Desde"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateFrom"
                  (ngModelChange)="filterReceivables()"
                />
                <rtp-input
                  placeholder="Hasta"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateTo"
                  (ngModelChange)="filterReceivables()"
                />
              </div>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Receivables Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Factura</th>
                <th>Cliente</th>
                <th>Categoría</th>
                <th>Fecha factura</th>
                <th>Vencimiento</th>
                <th>Importe</th>
                <th>Cobrado</th>
                <th>Pendiente</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (receivable of paginatedReceivables(); track receivable.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ receivable.invoiceNumber }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ receivable.id }}
                    </p>
                  </td>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ receivable.client }}
                      </p>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        {{ receivable.clientEmail }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getCategoryBadgeClass(receivable.category)"
                    >
                      {{ getCategoryLabel(receivable.category) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(receivable.invoiceDate) }}
                  </td>
                  <td
                    class="whitespace-nowrap"
                    [class.text-red-600]="
                      isOverdue(receivable.dueDate) &&
                      receivable.status !== 'paid'
                    "
                  >
                    {{ formatDate(receivable.dueDate) }}
                  </td>
                  <td class="font-mono font-medium text-green-600">
                    {{ formatCurrency(receivable.amount) }}
                    {{ receivable.currency }}
                  </td>
                  <td class="font-mono font-medium text-blue-600">
                    {{ formatCurrency(receivable.paidAmount) }}
                    {{ receivable.currency }}
                  </td>
                  <td
                    class="font-mono font-medium"
                    [class.text-red-600]="
                      receivable.amount > receivable.paidAmount
                    "
                    [class.text-green-600]="
                      receivable.amount <= receivable.paidAmount
                    "
                  >
                    {{
                      formatCurrency(receivable.amount - receivable.paidAmount)
                    }}
                    {{ receivable.currency }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(receivable.status)"
                    >
                      {{ getStatusLabel(receivable.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewReceivable(receivable)"
                        aria-label="Ver factura"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editReceivable(receivable)"
                        aria-label="Editar factura"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (
                        receivable.status === "sent" ||
                        receivable.status === "pending"
                      ) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="sendInvoice(receivable)"
                          aria-label="Enviar factura"
                        >
                          <lucide-icon [img]="MailIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="markPaid(receivable)"
                          aria-label="Marcar como cobrada"
                        >
                          <lucide-icon
                            [img]="CheckCircleIcon"
                            class="w-4 h-4"
                          />
                        </rtp-button>
                      }
                      @if (
                        receivable.status === "overdue" ||
                        receivable.status === "partial"
                      ) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="sendReminder(receivable)"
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
                        (click)="deleteReceivable(receivable)"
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
                    colspan="10"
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
                Math.min(
                  currentPage() * pageSize(),
                  filteredReceivables().length
                )
              }}
              de {{ filteredReceivables().length }}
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
export class ReceivablesComponent {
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
  readonly SendIcon = Send;
  readonly MailIcon = Mail;
  readonly PhoneIcon = Phone;
  readonly ClockIcon = Clock;
  readonly ArrowUpRightIcon = ArrowUpRight;

  searchTerm = signal("");
  statusFilter = signal<
    | "pending"
    | "sent"
    | "paid"
    | "overdue"
    | "cancelled"
    | "partial"
    | "disputed"
    | ""
  >("");
  categoryFilter = signal<
    "services" | "maintenance" | "fuel" | "leasing" | "insurance" | "other" | ""
  >("");
  dateFrom = signal("");
  dateTo = signal("");
  currentPage = signal(1);
  pageSize = 20;

  receivables = signal<Receivable[]>([
    {
      id: "REC-001",
      invoiceNumber: "FAC-2024-045",
      client: "Transporte López SL",
      clientEmail: "compras@lopez.com",
      clientPhone: "+34 91 123 4567",
      category: "services",
      description: "Servicio transporte Noviembre",
      amount: 15420.0,
      currency: "EUR",
      invoiceDate: "2024-11-30",
      dueDate: "2024-12-15",
      status: "sent",
      paidAmount: 0,
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "REC-002",
      invoiceNumber: "FAC-2024-046",
      client: "Flota Madrid SA",
      clientEmail: "finanzas@madridflota.es",
      clientPhone: "+34 91 987 6543",
      category: "services",
      description: "Contrato mensual Diciembre",
      amount: 8900.0,
      currency: "EUR",
      invoiceDate: "2024-12-01",
      dueDate: "2025-01-01",
      status: "pending",
      paidAmount: 0,
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "REC-003",
      invoiceNumber: "FAC-2024-047",
      client: "Logística Norte",
      clientEmail: "facturacion@norte.com",
      clientPhone: "+34 94 555 1234",
      category: "fuel",
      description: "Suministro combustible Noviembre",
      amount: 45200.0,
      currency: "EUR",
      invoiceDate: "2024-11-30",
      dueDate: "2024-12-10",
      status: "overdue",
      paidAmount: 0,
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "REC-004",
      invoiceNumber: "FAC-2024-048",
      client: "Distribuciones Este",
      clientEmail: "contabilidad@este.com",
      clientPhone: "+34 93 333 4444",
      category: "leasing",
      description: "Cuota leasing Diciembre - 10 furgonetas",
      amount: 6000.0,
      currency: "EUR",
      invoiceDate: "2024-12-01",
      dueDate: "2024-12-05",
      status: "paid",
      paymentDate: "2024-12-03",
      paymentMethod: "Transferencia",
      paymentReference: "TRF-2024-12-03-002",
      paidAmount: 6000.0,
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-03",
    },
    {
      id: "REC-005",
      invoiceNumber: "FAC-2024-049",
      client: "Camiones Sur SL",
      clientEmail: "admin@sur.com",
      clientPhone: "+34 95 111 2222",
      category: "maintenance",
      description: "Reparación motor vehículo XYZ-789",
      amount: 2850.0,
      currency: "EUR",
      invoiceDate: "2024-11-25",
      dueDate: "2024-12-10",
      status: "partial",
      paidAmount: 1500.0,
      attachments: [],
      notes: "Pago parcial acordado",
      createdAt: "2024-11-25",
      updatedAt: "2024-12-05",
    },
    {
      id: "REC-006",
      invoiceNumber: "FAC-2024-050",
      client: "Transporte López SL",
      clientEmail: "compras@lopez.com",
      clientPhone: "+34 91 123 4567",
      category: "services",
      description: "Lavado y detalle mensual Noviembre",
      amount: 1000.0,
      currency: "EUR",
      invoiceDate: "2024-11-30",
      dueDate: "2024-12-15",
      status: "sent",
      paidAmount: 0,
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "REC-007",
      invoiceNumber: "FAC-2024-051",
      client: "Flota Madrid SA",
      clientEmail: "finanzas@madridflota.es",
      clientPhone: "+34 91 987 6543",
      category: "insurance",
      description: "Seguro responsabilidad civil - cuota",
      amount: 708.33,
      currency: "EUR",
      invoiceDate: "2024-12-01",
      dueDate: "2024-12-20",
      status: "pending",
      paidAmount: 0,
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "REC-008",
      invoiceNumber: "FAC-2024-052",
      client: "Logística Norte",
      clientEmail: "facturacion@norte.com",
      clientPhone: "+34 94 555 1234",
      category: "fuel",
      description: "AdBlue y lubricantes Diciembre",
      amount: 1250.0,
      currency: "EUR",
      invoiceDate: "2024-12-01",
      dueDate: "2024-12-15",
      status: "sent",
      paidAmount: 0,
      attachments: [],
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
  ]);

  filteredReceivables = computed(() => {
    let result = this.receivables();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const category = this.categoryFilter();
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;

    if (term) {
      result = result.filter(
        (r) =>
          r.invoiceNumber.toLowerCase().includes(term) ||
          r.client.toLowerCase().includes(term) ||
          r.id.toLowerCase().includes(term) ||
          r.description.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((r) => r.status === status);
    }
    if (category) {
      result = result.filter((r) => r.category === category);
    }
    if (from) {
      result = result.filter((r) => new Date(r.invoiceDate) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((r) => new Date(r.invoiceDate) <= toEnd);
    }

    return result.sort(
      (a, b) =>
        new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime(),
    );
  });

  paginatedReceivables = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredReceivables().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredReceivables().length / this.pageSize),
  );

  totalReceivable = computed(() =>
    this.receivables()
      .filter((r) => r.status !== "paid" && r.status !== "cancelled")
      .reduce((sum, r) => sum + (r.amount - r.paidAmount), 0),
  );

  overdueAmount = computed(() =>
    this.receivables()
      .filter((r) => r.status === "overdue")
      .reduce((sum, r) => sum + (r.amount - r.paidAmount), 0),
  );

  collectedThisMonth = computed(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return this.receivables()
      .filter(
        (r) =>
          r.status === "paid" &&
          r.paymentDate &&
          new Date(r.paymentDate) >= startOfMonth,
      )
      .reduce((sum, r) => sum + r.amount, 0);
  });

  dueSoonAmount = computed(() => {
    const now = new Date();
    const in7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    return this.receivables()
      .filter(
        (r) =>
          (r.status === "pending" || r.status === "sent") &&
          new Date(r.dueDate) <= in7Days &&
          new Date(r.dueDate) >= now,
      )
      .reduce((sum, r) => sum + (r.amount - r.paidAmount), 0);
  });

  // Aging buckets
  agingCurrent = computed(() => this.calculateAging(0, 30));
  aging1_30 = computed(() => this.calculateAging(1, 30));
  aging31_60 = computed(() => this.calculateAging(31, 60));
  aging61_90 = computed(() => this.calculateAging(61, 90));
  aging90_plus = computed(() => this.calculateAging(91, 9999));

  calculateAging(minDays: number, maxDays: number): number {
    const now = new Date();
    return this.receivables()
      .filter((r) => r.status !== "paid" && r.status !== "cancelled")
      .filter((r) => {
        const daysOverdue = Math.floor(
          (now.getTime() - new Date(r.dueDate).getTime()) /
            (1000 * 60 * 60 * 24),
        );
        return daysOverdue >= minDays && daysOverdue <= maxDays;
      })
      .reduce((sum, r) => sum + (r.amount - r.paidAmount), 0);
  }

  filterReceivables() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  openCreateReceivableModal() {
    console.log("Create receivable modal");
  }

  sendReminders() {
    console.log("Send reminders");
  }

  viewReceivable(receivable: Receivable) {
    console.log("View receivable", receivable);
  }

  editReceivable(receivable: Receivable) {
    console.log("Edit receivable", receivable);
  }

  sendInvoice(receivable: Receivable) {
    console.log("Send invoice", receivable);
  }

  markPaid(receivable: Receivable) {
    console.log("Mark paid", receivable);
  }

  sendReminder(receivable: Receivable) {
    console.log("Send reminder", receivable);
  }

  deleteReceivable(receivable: Receivable) {
    console.log("Delete receivable", receivable);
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

  getCategoryBadgeClass(category: ReceivableCategory): string {
    const classes: Record<ReceivableCategory, string> = {
      services: "badge-info",
      maintenance: "badge-success",
      fuel: "badge-warning",
      leasing: "badge-warning",
      insurance: "badge-info",
      other: "badge-neutral",
    };
    return classes[category];
  }

  getCategoryLabel(category: ReceivableCategory): string {
    const labels: Record<ReceivableCategory, string> = {
      services: "Servicios",
      maintenance: "Mantenimiento",
      fuel: "Combustible",
      leasing: "Leasing",
      insurance: "Seguros",
      other: "Otros",
    };
    return labels[category];
  }

  getStatusBadgeClass(status: ReceivableStatus): string {
    const classes: Record<ReceivableStatus, string> = {
      pending: "badge-warning",
      sent: "badge-info",
      paid: "badge-success",
      overdue: "badge-error",
      cancelled: "badge-neutral",
      partial: "badge-warning",
      disputed: "badge-error",
    };
    return classes[status];
  }

  getStatusLabel(status: ReceivableStatus): string {
    const labels: Record<ReceivableStatus, string> = {
      pending: "Pendiente",
      sent: "Enviada",
      paid: "Cobrada",
      overdue: "Vencida",
      cancelled: "Cancelada",
      partial: "Pago parcial",
      disputed: "En disputa",
    };
    return labels[status];
  }
}
