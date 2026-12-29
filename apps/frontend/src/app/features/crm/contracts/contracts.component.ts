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
  MapPin,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Copy,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type ContractStatus =
  "draft" | "active" | "expired" | "cancelled" | "pending_renewal";
type ContractType =
  "service" | "maintenance" | "leasing" | "insurance" | "fuel" | "other";

interface Contract {
  id: string;
  name: string;
  type: ContractType;
  client: string;
  clientEmail: string;
  clientPhone: string;
  startDate: string;
  endDate: string;
  value: number;
  currency: string;
  status: ContractStatus;
  autoRenew: boolean;
  description: string;
  attachments: string[];
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-crm-contracts",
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
              Contratos CRM
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona contratos con clientes y proveedores
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateContractModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo contrato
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
                Total contratos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ contracts().length }}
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
                Por vencer (30 días)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ expiringSoonCount() }}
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
                Valor total anual
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalAnnualValue()) }}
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
              placeholder="Buscar contratos..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterContracts()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterContracts()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="draft">Borradores</option>
                <option value="expired">Vencidos</option>
                <option value="cancelled">Cancelados</option>
                <option value="pending_renewal">Por renovar</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterContracts()"
              >
                <option value="">Todos los tipos</option>
                <option value="service">Servicios</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="leasing">Leasing</option>
                <option value="insurance">Seguros</option>
                <option value="fuel">Combustible</option>
                <option value="other">Otros</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Contracts Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Contrato</th>
                <th>Cliente</th>
                <th>Tipo</th>
                <th>Fecha inicio</th>
                <th>Fecha fin</th>
                <th>Valor anual</th>
                <th>Estado</th>
                <th>Renovación</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (contract of paginatedContracts(); track contract.id) {
                <tr>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ contract.name }}
                      </p>
                      <p
                        class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                      >
                        {{ contract.id }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ contract.client }}
                      </p>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        {{ contract.clientEmail }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTypeBadgeClass(contract.type)"
                    >
                      {{ getTypeLabel(contract.type) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(contract.startDate) }}
                  </td>
                  <td
                    class="whitespace-nowrap"
                    [class.text-amber-600]="isExpiringSoon(contract.endDate)"
                  >
                    {{ formatDate(contract.endDate) }}
                  </td>
                  <td class="font-mono">
                    {{ formatCurrency(contract.value) }} {{ contract.currency }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(contract.status)"
                    >
                      {{ getStatusLabel(contract.status) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class.badge-success]="contract.autoRenew"
                      [class.badge-neutral]="!contract.autoRenew"
                    >
                      {{ contract.autoRenew ? "Automática" : "Manual" }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewContract(contract)"
                        aria-label="Ver contrato"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editContract(contract)"
                        aria-label="Editar contrato"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="duplicateContract(contract)"
                        aria-label="Duplicar contrato"
                      >
                        <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (
                        contract.status === "active" ||
                        contract.status === "pending_renewal"
                      ) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="renewContract(contract)"
                          aria-label="Renovar contrato"
                        >
                          <lucide-icon [img]="RefreshIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteContract(contract)"
                        aria-label="Eliminar contrato"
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
                    <p>No se encontraron contratos</p>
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
                Math.min(currentPage() * pageSize(), filteredContracts().length)
              }}
              de {{ filteredContracts().length }}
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
export class ContractsComponent {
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
  readonly MapPinIcon = MapPin;
  readonly DollarSignIcon = DollarSign;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly CopyIcon = ChevronLeft; // placeholder

  searchTerm = signal("");
  statusFilter = signal<
    "active" | "draft" | "expired" | "cancelled" | "pending_renewal" | ""
  >("");
  typeFilter = signal<
    "service" | "maintenance" | "leasing" | "insurance" | "fuel" | "other" | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;

  contracts = signal<Contract[]>([
    {
      id: "CTR-001",
      name: "Mantenimiento preventivo flota Madrid",
      type: "maintenance",
      client: "Transporte López SL",
      clientEmail: "compras@lopez.com",
      clientPhone: "+34 91 123 4567",
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      value: 45000,
      currency: "EUR",
      status: "active",
      autoRenew: true,
      description:
        "Contrato de mantenimiento preventivo mensual para 35 vehículos",
      attachments: [],
      createdAt: "2023-12-01",
      updatedAt: "2024-01-15",
    },
    {
      id: "CTR-002",
      name: "Seguro flota integral 2024",
      type: "insurance",
      client: "Flota Madrid SA",
      clientEmail: "seguros@madridflota.es",
      clientPhone: "+34 91 987 6543",
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      value: 24500,
      currency: "EUR",
      status: "active",
      autoRenew: true,
      description: "Seguro a todo riesgo para 85 vehículos",
      attachments: [],
      createdAt: "2023-11-15",
      updatedAt: "2024-01-10",
    },
    {
      id: "CTR-003",
      name: "Suministro combustible - Gasóleo A",
      type: "fuel",
      client: "Logística Norte",
      clientEmail: "compras@norte.com",
      clientPhone: "+34 94 555 1234",
      startDate: "2024-01-01",
      endDate: "2024-06-30",
      value: 180000,
      currency: "EUR",
      status: "active",
      autoRenew: false,
      description: "Suministro mensual de 50.000L gasóleo A",
      attachments: [],
      createdAt: "2023-12-01",
      updatedAt: "2024-01-05",
    },
    {
      id: "CTR-004",
      name: "Leasing 10 furgonetas Renault Master",
      type: "leasing",
      client: "Distribuciones Este",
      clientEmail: "flota@este.com",
      clientPhone: "+34 93 333 4444",
      startDate: "2023-07-01",
      endDate: "2025-06-30",
      value: 72000,
      currency: "EUR",
      status: "active",
      autoRenew: false,
      description: "Leasing 36 meses con mantenimiento incluido",
      attachments: [],
      createdAt: "2023-06-15",
      updatedAt: "2023-07-01",
    },
    {
      id: "CTR-005",
      name: "Mantenimiento correctivo camiones",
      type: "maintenance",
      client: "Camiones Sur SL",
      clientEmail: "taller@sur.com",
      clientPhone: "+34 95 111 2222",
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      value: 28000,
      currency: "EUR",
      status: "pending_renewal",
      autoRenew: false,
      description: "Contrato por horas de taller para reparaciones imprevistas",
      attachments: [],
      createdAt: "2023-12-01",
      updatedAt: "2024-11-20",
    },
    {
      id: "CTR-006",
      name: "Servicio lavado y detalle mensual",
      type: "service",
      client: "Transporte López SL",
      clientEmail: "compras@lopez.com",
      clientPhone: "+34 91 123 4567",
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      value: 12000,
      currency: "EUR",
      status: "active",
      autoRenew: true,
      description: "Lavado exterior e interior quincenal para 35 vehículos",
      attachments: [],
      createdAt: "2023-12-01",
      updatedAt: "2024-01-15",
    },
    {
      id: "CTR-007",
      name: "Seguro responsabilidad civil flota",
      type: "insurance",
      client: "Flota Madrid SA",
      clientEmail: "seguros@madridflota.es",
      clientPhone: "+34 91 987 6543",
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      value: 8500,
      currency: "EUR",
      status: "active",
      autoRenew: true,
      description: "RC obligatoria + voluntaria hasta 50M EUR",
      attachments: [],
      createdAt: "2023-11-15",
      updatedAt: "2024-01-10",
    },
    {
      id: "CTR-008",
      name: "Suministro AdBlue y lubricantes",
      type: "fuel",
      client: "Logística Norte",
      clientEmail: "compras@norte.com",
      clientPhone: "+34 94 555 1234",
      startDate: "2024-01-01",
      endDate: "2024-12-31",
      value: 15000,
      currency: "EUR",
      status: "expired",
      autoRenew: false,
      description: "Suministro mensual AdBlue 1000L + aceites",
      attachments: [],
      createdAt: "2023-12-01",
      updatedAt: "2024-01-05",
    },
  ]);

  filteredContracts = computed(() => {
    let result = this.contracts();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();

    if (term) {
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(term) ||
          c.client.toLowerCase().includes(term) ||
          c.id.toLowerCase().includes(term) ||
          c.clientEmail.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((c) => c.status === status);
    }
    if (type) {
      result = result.filter((c) => c.type === type);
    }

    return result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  });

  paginatedContracts = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredContracts().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredContracts().length / this.pageSize),
  );

  activeCount = computed(
    () => this.contracts().filter((c) => c.status === "active").length,
  );
  expiringSoonCount = computed(
    () => this.contracts().filter((c) => this.isExpiringSoon(c.endDate)).length,
  );
  totalAnnualValue = computed(() =>
    this.contracts()
      .filter((c) => c.status === "active")
      .reduce((sum, c) => sum + c.value, 0),
  );

  filterContracts() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  openCreateContractModal() {
    console.log("Create contract modal");
  }

  viewContract(contract: Contract) {
    console.log("View contract", contract);
  }

  editContract(contract: Contract) {
    console.log("Edit contract", contract);
  }

  duplicateContract(contract: Contract) {
    console.log("Duplicate contract", contract);
  }

  renewContract(contract: Contract) {
    console.log("Renew contract", contract);
  }

  deleteContract(contract: Contract) {
    console.log("Delete contract", contract);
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
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  isExpiringSoon(endDate: string): boolean {
    const end = new Date(endDate);
    const now = new Date();
    const diffDays = Math.ceil(
      (end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
    return diffDays <= 30 && diffDays >= 0;
  }

  getTypeBadgeClass(type: ContractType): string {
    const classes: Record<ContractType, string> = {
      service: "badge-info",
      maintenance: "badge-success",
      leasing: "badge-warning",
      insurance: "badge-info",
      fuel: "badge-warning",
      other: "badge-neutral",
    };
    return classes[type];
  }

  getTypeLabel(type: ContractType): string {
    const labels: Record<ContractType, string> = {
      service: "Servicios",
      maintenance: "Mantenimiento",
      leasing: "Leasing",
      insurance: "Seguros",
      fuel: "Combustible",
      other: "Otros",
    };
    return labels[type];
  }

  getStatusBadgeClass(status: ContractStatus): string {
    const classes: Record<ContractStatus, string> = {
      active: "badge-success",
      draft: "badge-neutral",
      expired: "badge-error",
      cancelled: "badge-error",
      pending_renewal: "badge-warning",
    };
    return classes[status];
  }

  getStatusLabel(status: ContractStatus): string {
    const labels: Record<ContractStatus, string> = {
      active: "Activo",
      draft: "Borrador",
      expired: "Vencido",
      cancelled: "Cancelado",
      pending_renewal: "Por renovar",
    };
    return labels[status];
  }
}
