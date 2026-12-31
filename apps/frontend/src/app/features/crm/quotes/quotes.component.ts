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
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type QuoteStatus =
  "draft" | "sent" | "accepted" | "rejected" | "expired" | "converted";
type QuotePriority = "low" | "normal" | "high" | "urgent";

interface Quote {
  id: string;
  quoteNumber: string;
  client: string;
  clientEmail: string;
  clientPhone: string;
  items: QuoteItem[];
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  status: QuoteStatus;
  priority: QuotePriority;
  validUntil: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  sentAt?: string;
  acceptedAt?: string;
}

interface QuoteItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  total: number;
}

@Component({
  selector: "rtp-crm-quotes",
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
              Cotizaciones CRM
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona cotizaciones y propuestas comerciales
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateQuoteModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva cotización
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
                Total cotizaciones
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ quotes().length }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="SendIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Enviadas</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ sentCount() }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Aceptadas</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ acceptedCount() }}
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
                Valor pendiente
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(pendingValue()) }}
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
              placeholder="Buscar cotizaciones..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterQuotes()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterQuotes()"
              >
                <option value="">Todos los estados</option>
                <option value="draft">Borrador</option>
                <option value="sent">Enviada</option>
                <option value="accepted">Aceptada</option>
                <option value="rejected">Rechazada</option>
                <option value="expired">Expirada</option>
                <option value="converted">Convertida</option>
              </select>
              <select
                class="input"
                [(ngModel)]="priorityFilter"
                (ngModelChange)="filterQuotes()"
              >
                <option value="">Todas las prioridades</option>
                <option value="low">Baja</option>
                <option value="normal">Normal</option>
                <option value="high">Alta</option>
                <option value="urgent">Urgente</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Quotes Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Cotización</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Validez</th>
                <th>Subtotal</th>
                <th>IVA</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Prioridad</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (quote of paginatedQuotes(); track quote.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ quote.quoteNumber }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ quote.id }}
                    </p>
                  </td>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ quote.client }}
                      </p>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        {{ quote.clientEmail }}
                      </p>
                    </div>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(quote.createdAt) }}
                  </td>
                  <td
                    class="whitespace-nowrap"
                    [class.text-amber-600]="isExpiringSoon(quote.validUntil)"
                  >
                    {{ formatDate(quote.validUntil) }}
                  </td>
                  <td class="font-mono">
                    {{ formatCurrency(quote.subtotal) }} {{ quote.currency }}
                  </td>
                  <td class="font-mono">
                    {{ formatCurrency(quote.tax) }} {{ quote.currency }}
                  </td>
                  <td class="font-mono font-bold">
                    {{ formatCurrency(quote.total) }} {{ quote.currency }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(quote.status)"
                    >
                      {{ getStatusLabel(quote.status) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getPriorityBadgeClass(quote.priority)"
                    >
                      {{ getPriorityLabel(quote.priority) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewQuote(quote)"
                        aria-label="Ver cotización"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editQuote(quote)"
                        aria-label="Editar cotización"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (quote.status === "draft") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="sendQuote(quote)"
                          aria-label="Enviar cotización"
                        >
                          <lucide-icon [img]="SendIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      @if (quote.status === "sent") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="markAccepted(quote)"
                          aria-label="Marcar aceptada"
                        >
                          <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="markRejected(quote)"
                          aria-label="Marcar rechazada"
                        >
                          <lucide-icon [img]="XIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="duplicateQuote(quote)"
                        aria-label="Duplicar cotización"
                      >
                        <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteQuote(quote)"
                        aria-label="Eliminar cotización"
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
                    <p>No se encontraron cotizaciones</p>
                    @if (searchTerm() || statusFilter() || priorityFilter()) {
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
                Math.min(currentPage() * pageSize(), filteredQuotes().length)
              }}
              de {{ filteredQuotes().length }}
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
export class QuotesComponent {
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
  readonly CheckIcon = CheckCircle;
  readonly XIcon = XCircle;

  searchTerm = signal("");
  statusFilter = signal<
    "draft" | "sent" | "accepted" | "rejected" | "expired" | "converted" | ""
  >("");
  priorityFilter = signal<"low" | "normal" | "high" | "urgent" | "">("");
  currentPage = signal(1);
  pageSize = 20;

  quotes = signal<Quote[]>([
    {
      id: "QTE-001",
      quoteNumber: "COT-2024-045",
      client: "Transporte López SL",
      clientEmail: "compras@lopez.com",
      clientPhone: "+34 91 123 4567",
      items: [
        {
          id: "1",
          description: "Mantenimiento preventivo mensual - 35 vehículos",
          quantity: 1,
          unitPrice: 45000,
          discount: 0,
          total: 45000,
        },
      ],
      subtotal: 45000,
      tax: 9450,
      total: 54450,
      currency: "EUR",
      status: "sent",
      priority: "normal",
      validUntil: "2024-12-31",
      notes: "Cotización para mantenimiento 2025",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
      sentAt: "2024-12-02",
    },
    {
      id: "QTE-002",
      quoteNumber: "COT-2024-046",
      client: "Flota Madrid SA",
      clientEmail: "compras@madridflota.es",
      clientPhone: "+34 91 987 6543",
      items: [
        {
          id: "1",
          description: "Seguro flota integral 2025 - 85 vehículos",
          quantity: 1,
          unitPrice: 24500,
          discount: 5,
          total: 23275,
        },
      ],
      subtotal: 23275,
      tax: 4887.75,
      total: 28162.75,
      currency: "EUR",
      status: "accepted",
      priority: "high",
      validUntil: "2024-12-15",
      notes: "Aceptada con descuento 5%",
      createdAt: "2024-12-05",
      updatedAt: "2024-12-10",
      sentAt: "2024-12-06",
      acceptedAt: "2024-12-10",
    },
    {
      id: "QTE-003",
      quoteNumber: "COT-2024-047",
      client: "Logística Norte",
      clientEmail: "compras@norte.com",
      clientPhone: "+34 94 555 1234",
      items: [
        {
          id: "1",
          description: "Suministro combustible anual - 500.000L",
          quantity: 1,
          unitPrice: 180000,
          discount: 3,
          total: 174600,
        },
      ],
      subtotal: 174600,
      tax: 36666,
      total: 211266,
      currency: "EUR",
      status: "draft",
      priority: "normal",
      validUntil: "2025-01-31",
      notes: "Pendiente revisión cliente",
      createdAt: "2024-12-10",
      updatedAt: "2024-12-10",
    },
    {
      id: "QTE-004",
      quoteNumber: "COT-2024-048",
      client: "Distribuciones Este",
      clientEmail: "compras@este.com",
      clientPhone: "+34 93 333 4444",
      items: [
        {
          id: "1",
          description: "Leasing 10 furgonetas 36 meses",
          quantity: 10,
          unitPrice: 7200,
          discount: 0,
          total: 72000,
        },
      ],
      subtotal: 72000,
      tax: 15120,
      total: 87120,
      currency: "EUR",
      status: "sent",
      priority: "high",
      validUntil: "2024-12-20",
      notes: "Urgente - cliente espera respuesta",
      createdAt: "2024-12-12",
      updatedAt: "2024-12-12",
      sentAt: "2024-12-12",
    },
    {
      id: "QTE-005",
      quoteNumber: "COT-2024-049",
      client: "Camiones Sur SL",
      clientEmail: "compras@sur.com",
      clientPhone: "+34 95 111 2222",
      items: [
        {
          id: "1",
          description: "Mantenimiento correctivo - bolsa horas",
          quantity: 100,
          unitPrice: 85,
          discount: 0,
          total: 8500,
        },
      ],
      subtotal: 8500,
      tax: 1785,
      total: 10285,
      currency: "EUR",
      status: "rejected",
      priority: "low",
      validUntil: "2024-11-30",
      notes: "Cliente eligió otra opción",
      createdAt: "2024-11-15",
      updatedAt: "2024-11-20",
      sentAt: "2024-11-16",
    },
  ]);

  filteredQuotes = computed(() => {
    let result = this.quotes();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const priority = this.priorityFilter();

    if (term) {
      result = result.filter(
        (q) =>
          q.quoteNumber.toLowerCase().includes(term) ||
          q.client.toLowerCase().includes(term) ||
          q.id.toLowerCase().includes(term) ||
          q.clientEmail.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((q) => q.status === status);
    }
    if (priority) {
      result = result.filter((q) => q.priority === priority);
    }

    return result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  });

  paginatedQuotes = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredQuotes().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredQuotes().length / this.pageSize),
  );

  sentCount = computed(
    () => this.quotes().filter((q) => q.status === "sent").length,
  );
  acceptedCount = computed(
    () => this.quotes().filter((q) => q.status === "accepted").length,
  );
  pendingValue = computed(() =>
    this.quotes()
      .filter((q) => q.status === "sent" || q.status === "draft")
      .reduce((sum, q) => sum + q.total, 0),
  );

  filterQuotes() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  openCreateQuoteModal() {
    console.log("Create quote modal");
  }

  viewQuote(quote: Quote) {
    console.log("View quote", quote);
  }

  editQuote(quote: Quote) {
    console.log("Edit quote", quote);
  }

  sendQuote(quote: Quote) {
    console.log("Send quote", quote);
  }

  markAccepted(quote: Quote) {
    console.log("Mark accepted", quote);
  }

  markRejected(quote: Quote) {
    console.log("Mark rejected", quote);
  }

  duplicateQuote(quote: Quote) {
    console.log("Duplicate quote", quote);
  }

  deleteQuote(quote: Quote) {
    console.log("Delete quote", quote);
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

  isExpiringSoon(validUntil: string): boolean {
    const end = new Date(validUntil);
    const now = new Date();
    const diffDays = Math.ceil(
      (end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
    return diffDays <= 7 && diffDays >= 0;
  }

  getStatusBadgeClass(status: QuoteStatus): string {
    const classes: Record<QuoteStatus, string> = {
      draft: "badge-neutral",
      sent: "badge-info",
      accepted: "badge-success",
      rejected: "badge-error",
      expired: "badge-warning",
      converted: "badge-success",
    };
    return classes[status];
  }

  getStatusLabel(status: QuoteStatus): string {
    const labels: Record<QuoteStatus, string> = {
      draft: "Borrador",
      sent: "Enviada",
      accepted: "Aceptada",
      rejected: "Rechazada",
      expired: "Expirada",
      converted: "Convertida",
    };
    return labels[status];
  }

  getPriorityBadgeClass(priority: QuotePriority): string {
    const classes: Record<QuotePriority, string> = {
      low: "badge-neutral",
      normal: "badge-info",
      high: "badge-warning",
      urgent: "badge-error",
    };
    return classes[priority];
  }

  getPriorityLabel(priority: QuotePriority): string {
    const labels: Record<QuotePriority, string> = {
      low: "Baja",
      normal: "Normal",
      high: "Alta",
      urgent: "Urgente",
    };
    return labels[priority];
  }
}
