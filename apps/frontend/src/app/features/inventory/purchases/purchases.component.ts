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
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  CreditCard,
  Truck as TruckIcon,
  Send,
  Mail,
  Phone,
  Clock,
  ArrowUpRight,
  Copy,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type PurchaseOrderStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "ordered"
  | "partial_received"
  | "received"
  | "cancelled";

interface PurchaseOrder {
  id: string;
  orderNumber: string;
  supplier: string;
  supplierEmail: string;
  items: PurchaseOrderItem[];
  subtotal: number;
  tax: number;
  total: number;
  currency: string;
  status: PurchaseOrderStatus;
  orderDate: string;
  expectedDate: string;
  receivedDate?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

interface PurchaseOrderItem {
  id: string;
  partId: string;
  partName: string;
  partNumber: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

@Component({
  selector: "rtp-inventory-purchases",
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
              Órdenes de Compra
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona órdenes de compra a proveedores
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateOrderModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva orden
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
                Total órdenes
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ orders().length }}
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
                Pendientes aprobación
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ pendingApprovalCount() }}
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
                Recibidas (mes)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ receivedThisMonth() }}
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
              placeholder="Buscar órdenes..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterOrders()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterOrders()"
              >
                <option value="">Todos los estados</option>
                <option value="draft">Borrador</option>
                <option value="pending_approval">Pendiente aprobación</option>
                <option value="approved">Aprobada</option>
                <option value="ordered">Ordenada</option>
                <option value="partial_received">Parcial recibida</option>
                <option value="received">Recibida</option>
                <option value="cancelled">Cancelada</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Orders Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Orden</th>
                <th>Proveedor</th>
                <th>Fecha</th>
                <th>Entrega esperada</th>
                <th>Subtotal</th>
                <th>IVA</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (order of paginatedOrders(); track order.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ order.orderNumber }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ order.id }}
                    </p>
                  </td>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ order.supplier }}
                    </p>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ order.supplierEmail }}
                    </p>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(order.orderDate) }}
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(order.expectedDate) }}
                  </td>
                  <td class="font-mono">
                    {{ formatCurrency(order.subtotal) }}
                  </td>
                  <td class="font-mono">{{ formatCurrency(order.tax) }}</td>
                  <td class="font-mono font-bold">
                    {{ formatCurrency(order.total) }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(order.status)"
                    >
                      {{ getStatusLabel(order.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewOrder(order)"
                        aria-label="Ver orden"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editOrder(order)"
                        aria-label="Editar orden"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (order.status === "draft") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="submitForApproval(order)"
                          aria-label="Enviar a aprobación"
                        >
                          <lucide-icon [img]="SendIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      @if (
                        order.status === "approved" ||
                        order.status === "ordered"
                      ) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="receiveOrder(order)"
                          aria-label="Marcar recibida"
                        >
                          <lucide-icon
                            [img]="CheckCircleIcon"
                            class="w-4 h-4"
                          />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="downloadPDF(order)"
                        aria-label="Descargar PDF"
                      >
                        <lucide-icon [img]="DownloadIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteOrder(order)"
                        aria-label="Eliminar orden"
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
                    <p>No se encontraron órdenes de compra</p>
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
                Math.min(currentPage() * pageSize(), filteredOrders().length)
              }}
              de {{ filteredOrders().length }}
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
export class PurchasesComponent {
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
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly CreditCardIcon = CreditCard;
  readonly SendIcon = Send;
  readonly MailIcon = Mail;
  readonly PhoneIcon = Phone;
  readonly ClockIcon = Clock;
  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly CopyIcon = ChevronLeft;
  readonly CheckIcon = CheckCircle;

  searchTerm = signal("");
  statusFilter = signal<
    | "draft"
    | "pending_approval"
    | "approved"
    | "ordered"
    | "partial_received"
    | "received"
    | "cancelled"
    | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;

  orders = signal<PurchaseOrder[]>([
    {
      id: "PO-001",
      orderNumber: "OC-2024-045",
      supplier: "Repsol",
      supplierEmail: "compras@repsol.com",
      items: [
        {
          id: "1",
          partId: "PRT-005",
          partName: "AdBlue 10L",
          partNumber: "ADB-001",
          quantity: 200,
          unitPrice: 8.9,
          total: 1780.0,
        },
      ],
      subtotal: 1780.0,
      tax: 373.8,
      total: 2153.8,
      currency: "EUR",
      status: "received",
      orderDate: "2024-12-10",
      expectedDate: "2024-12-12",
      receivedDate: "2024-12-12",
      notes: "Recepción completa",
      createdAt: "2024-12-10",
      updatedAt: "2024-12-12",
    },
    {
      id: "PO-002",
      orderNumber: "OC-2024-046",
      supplier: "Michelin",
      supplierEmail: "comercial@michelin.es",
      items: [
        {
          id: "1",
          partId: "PRT-002",
          partName: "Neumático 315/80R22.5",
          partNumber: "TRE-001",
          quantity: 20,
          unitPrice: 280.0,
          total: 5600.0,
        },
      ],
      subtotal: 5600.0,
      tax: 1176.0,
      total: 6776.0,
      currency: "EUR",
      status: "ordered",
      orderDate: "2024-11-25",
      expectedDate: "2024-12-10",
      notes: "Entrega urgente",
      createdAt: "2024-11-25",
      updatedAt: "2024-12-10",
    },
    {
      id: "PO-003",
      orderNumber: "OC-2024-047",
      supplier: "Allianz Seguros",
      supplierEmail: "facturacion@allianz.es",
      items: [
        {
          id: "1",
          partId: "",
          partName: "Seguro flota 2025",
          partNumber: "INS-2025",
          quantity: 1,
          unitPrice: 24500.0,
          total: 24500.0,
        },
      ],
      subtotal: 24500.0,
      tax: 5145.0,
      total: 29645.0,
      currency: "EUR",
      status: "pending_approval",
      orderDate: "2024-12-01",
      expectedDate: "2025-01-01",
      notes: "Pendiente aprobación gerencia",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "PO-004",
      orderNumber: "OC-2024-048",
      supplier: "Taller Neumáticos Express",
      supplierEmail: "admin@nexpress.es",
      items: [
        {
          id: "1",
          partId: "PRT-002",
          partName: "Neumático 315/80R22.5",
          partNumber: "TRE-001",
          quantity: 10,
          unitPrice: 280.0,
          total: 2800.0,
        },
      ],
      subtotal: 2800.0,
      tax: 588.0,
      total: 3388.0,
      currency: "EUR",
      status: "received",
      orderDate: "2024-11-20",
      expectedDate: "2024-12-05",
      receivedDate: "2024-12-04",
      notes: "",
      createdAt: "2024-11-20",
      updatedAt: "2024-12-04",
    },
  ]);

  filteredOrders = computed(() => {
    let result = this.orders();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();

    if (term) {
      result = result.filter(
        (o: PurchaseOrder) =>
          o.orderNumber.toLowerCase().includes(term) ||
          o.supplier.toLowerCase().includes(term) ||
          o.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((o: PurchaseOrder) => o.status === status);
    }

    return result.sort(
      (a: PurchaseOrder, b: PurchaseOrder) =>
        new Date(b.orderDate).getTime() - new Date(a.orderDate).getTime(),
    );
  });

  paginatedOrders = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredOrders().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredOrders().length / this.pageSize),
  );

  pendingApprovalCount = computed(
    () =>
      this.orders().filter(
        (o: PurchaseOrder) => o.status === "pending_approval",
      ).length,
  );
  receivedThisMonth = computed(
    () =>
      this.orders().filter(
        (o: PurchaseOrder) =>
          o.status === "received" &&
          new Date(o.orderDate) >=
            new Date(new Date().getFullYear(), new Date().getMonth(), 1),
      ).length,
  );
  pendingAmount = computed(() =>
    this.orders()
      .filter(
        (o: PurchaseOrder) =>
          o.status !== "received" && o.status !== "cancelled",
      )
      .reduce((sum, o) => sum + o.total, 0),
  );

  filterOrders() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateOrderModal() {
    console.log("Create order modal");
  }

  viewOrder(order: PurchaseOrder) {
    console.log("View order", order);
  }

  editOrder(order: PurchaseOrder) {
    console.log("Edit order", order);
  }

  submitForApproval(order: PurchaseOrder) {
    console.log("Submit for approval", order);
  }

  receiveOrder(order: PurchaseOrder) {
    console.log("Receive order", order);
  }

  downloadPDF(order: PurchaseOrder) {
    console.log("Download PDF", order);
  }

  deleteOrder(order: PurchaseOrder) {
    console.log("Delete order", order);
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

  getStatusBadgeClass(status: PurchaseOrderStatus): string {
    const classes: Record<PurchaseOrderStatus, string> = {
      draft: "badge-neutral",
      pending_approval: "badge-warning",
      approved: "badge-info",
      ordered: "badge-info",
      partial_received: "badge-warning",
      received: "badge-success",
      cancelled: "badge-neutral",
    };
    return classes[status];
  }

  getStatusLabel(status: PurchaseOrderStatus): string {
    const labels: Record<PurchaseOrderStatus, string> = {
      draft: "Borrador",
      pending_approval: "Pendiente aprobación",
      approved: "Aprobada",
      ordered: "Ordenada",
      partial_received: "Parcial recibida",
      received: "Recibida",
      cancelled: "Cancelada",
    };
    return labels[status];
  }
}
