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
  Mail,
  Phone,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Copy,
  Send,
  Clock,
  ArrowUpRight,
  CreditCard,
  Banknote,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type InvoiceStatus =
  | "draft"
  | "sent"
  | "paid"
  | "overdue"
  | "cancelled"
  | "partial"
  | "refunded"
  | "pending";
type InvoiceType =
  "service" | "product" | "subscription" | "maintenance" | "fuel" | "other";

interface Invoice {
  id: string;
  invoiceNumber: string;
  client: string;
  clientEmail: string;
  clientPhone: string;
  clientAddress: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  status: InvoiceStatus;
  type: InvoiceType;
  invoiceDate: string;
  dueDate: string;
  paidAmount: number;
  paymentDate?: string;
  paymentMethod?: string;
  paymentReference?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  sentAt?: string;
}

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
}

@Component({
  selector: "rtp-crm-invoices",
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
              Facturas CRM
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona facturas emitidas a clientes
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateInvoiceModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva factura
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
                Total facturas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ invoices().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Pagadas</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ paidCount() }}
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
                {{ overdueCount() }}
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
                Pendiente cobro
              </p>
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
              placeholder="Buscar facturas..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterInvoices()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterInvoices()"
              >
                <option value="">Todos los estados</option>
                <option value="draft">Borrador</option>
                <option value="sent">Enviada</option>
                <option value="paid">Pagada</option>
                <option value="overdue">Vencida</option>
                <option value="cancelled">Cancelada</option>
                <option value="partial">Pago parcial</option>
                <option value="refunded">Reembolsada</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterInvoices()"
              >
                <option value="">Todos los tipos</option>
                <option value="service">Servicios</option>
                <option value="product">Productos</option>
                <option value="subscription">Suscripción</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="fuel">Combustible</option>
                <option value="other">Otros</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Invoices Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Factura</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Vencimiento</th>
                <th>Subtotal</th>
                <th>IVA</th>
                <th>Total</th>
                <th>Pagado</th>
                <th>Pendiente</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (invoice of paginatedInvoices(); track invoice.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ invoice.invoiceNumber }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ invoice.id }}
                    </p>
                  </td>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ invoice.client }}
                      </p>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        {{ invoice.clientEmail }}
                      </p>
                    </div>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(invoice.invoiceDate) }}
                  </td>
                  <td
                    class="whitespace-nowrap"
                    [class.text-red-600]="
                      isOverdue(invoice.dueDate) && invoice.status !== 'paid'
                    "
                  >
                    {{ formatDate(invoice.dueDate) }}
                  </td>
                  <td class="font-mono">
                    {{ formatCurrency(invoice.subtotal) }}
                    {{ invoice.currency }}
                  </td>
                  <td class="font-mono">
                    {{ formatCurrency(invoice.tax) }} {{ invoice.currency }}
                  </td>
                  <td class="font-mono font-bold">
                    {{ formatCurrency(invoice.total) }} {{ invoice.currency }}
                  </td>
                  <td class="font-mono text-blue-600">
                    {{ formatCurrency(invoice.paidAmount) }}
                    {{ invoice.currency }}
                  </td>
                  <td
                    class="font-mono"
                    [class.text-red-600]="invoice.total > invoice.paidAmount"
                    [class.text-green-600]="invoice.total <= invoice.paidAmount"
                  >
                    {{ formatCurrency(invoice.total - invoice.paidAmount) }}
                    {{ invoice.currency }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(invoice.status)"
                    >
                      {{ getStatusLabel(invoice.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewInvoice(invoice)"
                        aria-label="Ver factura"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editInvoice(invoice)"
                        aria-label="Editar factura"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (invoice.status === "draft") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="sendInvoice(invoice)"
                          aria-label="Enviar factura"
                        >
                          <lucide-icon [img]="SendIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      @if (
                        invoice.status === "sent" ||
                        invoice.status === "partial"
                      ) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="markPaid(invoice)"
                          aria-label="Marcar pagada"
                        >
                          <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="recordPartialPayment(invoice)"
                          aria-label="Pago parcial"
                        >
                          <lucide-icon [img]="CreditCardIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      @if (invoice.status === "overdue") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="sendReminder(invoice)"
                          aria-label="Enviar recordatorio"
                        >
                          <lucide-icon [img]="SendIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="downloadPDF(invoice)"
                        aria-label="Descargar PDF"
                      >
                        <lucide-icon [img]="DownloadIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteInvoice(invoice)"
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
                    colspan="12"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="FileTextIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron facturas</p>
                    @if (searchTerm() || statusFilter() || typeFilter()) {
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
                Math.min(currentPage() * pageSize(), filteredInvoices().length)
              }}
              de {{ filteredInvoices().length }}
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
export class InvoicesComponent {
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
  readonly MailIcon = Mail;
  readonly PhoneIcon = Phone;
  readonly DollarSignIcon = DollarSign;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly CopyIcon = ChevronLeft;
  readonly SendIcon = Send;
  readonly ClockIcon = Clock;
  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly CreditCardIcon = CreditCard;
  readonly BanknoteIcon = Banknote;
  readonly CheckIcon = CheckCircle;

  searchTerm = signal("");
  statusFilter = signal<
    | "draft"
    | "sent"
    | "paid"
    | "overdue"
    | "cancelled"
    | "partial"
    | "refunded"
    | ""
  >("");
  typeFilter = signal<
    | "service"
    | "product"
    | "subscription"
    | "maintenance"
    | "fuel"
    | "other"
    | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;

  invoices = signal<Invoice[]>([
    {
      id: "INV-001",
      invoiceNumber: "FAC-2024-045",
      client: "Transporte López SL",
      clientEmail: "compras@lopez.com",
      clientPhone: "+34 91 123 4567",
      clientAddress: "Calle Mayor 123, Madrid",
      items: [
        {
          id: "1",
          description: "Servicio transporte Noviembre",
          quantity: 1,
          unitPrice: 15420,
          discount: 0,
          total: 15420,
        },
      ],
      subtotal: 15420,
      tax: 3238.2,
      total: 18658.2,
      currency: "EUR",
      status: "sent",
      type: "service",
      invoiceDate: "2024-11-30",
      dueDate: "2024-12-15",
      paidAmount: 0,
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
      sentAt: "2024-12-01",
    },
    {
      id: "INV-002",
      invoiceNumber: "FAC-2024-046",
      client: "Flota Madrid SA",
      clientEmail: "finanzas@madridflota.es",
      clientPhone: "+34 91 987 6543",
      clientAddress: "Av. Castellana 45, Madrid",
      items: [
        {
          id: "1",
          description: "Contrato mensual Diciembre",
          quantity: 1,
          unitPrice: 8900,
          discount: 0,
          total: 8900,
        },
      ],
      subtotal: 8900,
      tax: 1869,
      total: 10769,
      currency: "EUR",
      status: "pending",
      type: "subscription",
      invoiceDate: "2024-12-01",
      dueDate: "2025-01-01",
      paidAmount: 0,
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "INV-003",
      invoiceNumber: "FAC-2024-047",
      client: "Logística Norte",
      clientEmail: "facturacion@norte.com",
      clientPhone: "+34 94 555 1234",
      clientAddress: "Pol. Ind. Norte, Bilbao",
      items: [
        {
          id: "1",
          description: "Suministro combustible Noviembre",
          quantity: 50000,
          unitPrice: 0.904,
          discount: 0,
          total: 45200,
        },
      ],
      subtotal: 45200,
      tax: 9492,
      total: 54692,
      currency: "EUR",
      status: "overdue",
      type: "fuel",
      invoiceDate: "2024-11-30",
      dueDate: "2024-12-10",
      paidAmount: 0,
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "INV-004",
      invoiceNumber: "FAC-2024-048",
      client: "Distribuciones Este",
      clientEmail: "contabilidad@este.com",
      clientPhone: "+34 93 333 4444",
      clientAddress: "C/ Provença 200, Barcelona",
      items: [
        {
          id: "1",
          description: "Cuota leasing Diciembre - 10 furgonetas",
          quantity: 1,
          unitPrice: 6000,
          discount: 0,
          total: 6000,
        },
      ],
      subtotal: 6000,
      tax: 1260,
      total: 7260,
      currency: "EUR",
      status: "paid",
      paymentDate: "2024-12-03",
      paymentMethod: "Transferencia",
      paymentReference: "TRF-2024-12-03-002",
      paidAmount: 7260,
      type: "subscription",
      invoiceDate: "2024-12-01",
      dueDate: "2024-12-05",
      notes: "",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-03",
      sentAt: "2024-12-01",
    },
    {
      id: "INV-005",
      invoiceNumber: "FAC-2024-049",
      client: "Camiones Sur SL",
      clientEmail: "admin@sur.com",
      clientPhone: "+34 95 111 2222",
      clientAddress: "Ctra. Cádiz 45, Sevilla",
      items: [
        {
          id: "1",
          description: "Reparación motor vehículo XYZ-789",
          quantity: 1,
          unitPrice: 2850,
          discount: 0,
          total: 2850,
        },
      ],
      subtotal: 2850,
      tax: 598.5,
      total: 3448.5,
      currency: "EUR",
      status: "partial",
      paidAmount: 1500,
      notes: "Pago parcial acordado",
      createdAt: "2024-11-25",
      updatedAt: "2024-12-05",
      invoiceDate: "2024-11-25",
      dueDate: "2024-12-10",
      sentAt: "2024-11-25",
      type: "maintenance",
    },
  ]);

  filteredInvoices = computed(() => {
    let result = this.invoices();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();

    if (term) {
      result = result.filter(
        (i) =>
          i.invoiceNumber.toLowerCase().includes(term) ||
          i.client.toLowerCase().includes(term) ||
          i.id.toLowerCase().includes(term) ||
          i.clientEmail.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((i) => i.status === status);
    }
    if (type) {
      result = result.filter((i) => i.type === type);
    }

    return result.sort(
      (a, b) =>
        new Date(b.invoiceDate).getTime() - new Date(a.invoiceDate).getTime(),
    );
  });

  paginatedInvoices = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredInvoices().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredInvoices().length / this.pageSize),
  );

  paidCount = computed(
    () => this.invoices().filter((i) => i.status === "paid").length,
  );
  overdueCount = computed(
    () => this.invoices().filter((i) => i.status === "overdue").length,
  );
  pendingAmount = computed(() =>
    this.invoices()
      .filter((i) => i.status !== "paid" && i.status !== "cancelled")
      .reduce((sum, i) => sum + (i.total - i.paidAmount), 0),
  );

  filterInvoices() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  openCreateInvoiceModal() {
    console.log("Create invoice modal");
  }

  viewInvoice(invoice: Invoice) {
    console.log("View invoice", invoice);
  }

  editInvoice(invoice: Invoice) {
    console.log("Edit invoice", invoice);
  }

  sendInvoice(invoice: Invoice) {
    console.log("Send invoice", invoice);
  }

  markPaid(invoice: Invoice) {
    console.log("Mark paid", invoice);
  }

  recordPartialPayment(invoice: Invoice) {
    console.log("Record partial payment", invoice);
  }

  sendReminder(invoice: Invoice) {
    console.log("Send reminder", invoice);
  }

  downloadPDF(invoice: Invoice) {
    console.log("Download PDF", invoice);
  }

  deleteInvoice(invoice: Invoice) {
    console.log("Delete invoice", invoice);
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

  getStatusBadgeClass(status: InvoiceStatus): string {
    const classes: Record<InvoiceStatus, string> = {
      draft: "badge-neutral",
      sent: "badge-info",
      paid: "badge-success",
      overdue: "badge-error",
      cancelled: "badge-neutral",
      partial: "badge-warning",
      refunded: "badge-info",
      pending: "badge-warning",
    };
    return classes[status];
  }

  getStatusLabel(status: InvoiceStatus): string {
    const labels: Record<InvoiceStatus, string> = {
      draft: "Borrador",
      sent: "Enviada",
      paid: "Pagada",
      overdue: "Vencida",
      cancelled: "Cancelada",
      partial: "Pago parcial",
      refunded: "Reembolsada",
      pending: "Pendiente",
    };
    return labels[status];
  }
}
