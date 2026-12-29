import { Component, signal, computed } from "@angular/core";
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
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Truck as TruckIcon,
  Calendar as CalendarIcon,
  Wrench,
  Settings,
  Clock,
  AlertCircle,
  CheckCircle2,
  X,
  PlusCircle,
  MinusCircle,
  Hammer,
  Wrench as Wrench2,
  User,
  Building2,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type WorkOrderStatus =
  "open" | "scheduled" | "in_progress" | "on_hold" | "completed" | "cancelled";
type WorkOrderPriority = "low" | "medium" | "high" | "urgent";
type WorkOrderType =
  "preventive" | "corrective" | "inspection" | "modification" | "warranty";

interface WorkOrder {
  id: string;
  title: string;
  description: string;
  type: WorkOrderType;
  status: WorkOrderStatus;
  priority: WorkOrderPriority;
  vehicleId: string;
  vehiclePlate: string;
  planId?: string;
  planName?: string;
  assignedTo?: string;
  workshopId: string;
  workshopName: string;
  scheduledDate?: string;
  startedAt?: string;
  completedAt?: string;
  estimatedHours: number;
  actualHours?: number;
  parts: {
    partId: string;
    partName: string;
    quantity: number;
    unitCost: number;
  }[];
  laborCost: number;
  totalCost: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

@Component({
  selector: "rtp-maintenance-orders",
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
              Órdenes de Trabajo
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona órdenes de mantenimiento correctivo y preventivo
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateOrderModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva orden
        </rtp-button>
      </div>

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
              <lucide-icon [img]="WrenchIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                En progreso
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ inProgressCount() }}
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
              class="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="AlertTriangleIcon"
                class="w-6 h-6 text-red-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Urgentes</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ urgentCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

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
            <select
              class="input"
              [(ngModel)]="statusFilter"
              (ngModelChange)="filterOrders()"
            >
              <option value="">Todos los estados</option>
              <option value="open">Abierta</option>
              <option value="scheduled">Programada</option>
              <option value="in_progress">En progreso</option>
              <option value="on_hold">En espera</option>
              <option value="completed">Completada</option>
              <option value="cancelled">Cancelada</option>
            </select>
            <select
              class="input"
              [(ngModel)]="priorityFilter"
              (ngModelChange)="filterOrders()"
            >
              <option value="">Todas las prioridades</option>
              <option value="low">Baja</option>
              <option value="medium">Media</option>
              <option value="high">Alta</option>
              <option value="urgent">Urgente</option>
            </select>
            <select
              class="input"
              [(ngModel)]="typeFilter"
              (ngModelChange)="filterOrders()"
            >
              <option value="">Todos los tipos</option>
              <option value="preventive">Preventivo</option>
              <option value="corrective">Correctivo</option>
              <option value="inspection">Inspección</option>
              <option value="modification">Modificación</option>
              <option value="warranty">Garantía</option>
            </select>
          </div>
        </div>
      </rtp-card>

      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Orden</th>
                <th>Vehículo</th>
                <th>Tipo</th>
                <th>Prioridad</th>
                <th>Estado</th>
                <th>Taller</th>
                <th>Asignado a</th>
                <th>Programada</th>
                <th>Costo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (order of paginatedOrders(); track order.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ order.title }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ order.id }}
                    </p>
                  </td>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ order.vehiclePlate }}
                      </p>
                      <p
                        class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                      >
                        {{ order.vehicleId }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <span class="badge" [class]="getTypeBadgeClass(order.type)">
                      {{ getTypeLabel(order.type) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getPriorityBadgeClass(order.priority)"
                    >
                      {{ getPriorityLabel(order.priority) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(order.status)"
                    >
                      {{ getStatusLabel(order.status) }}
                    </span>
                  </td>
                  <td>{{ order.workshopName }}</td>
                  <td>{{ order.assignedTo || "-" }}</td>
                  <td class="whitespace-nowrap">
                    {{
                      order.scheduledDate
                        ? formatDate(order.scheduledDate)
                        : "-"
                    }}
                  </td>
                  <td class="font-mono">
                    {{ formatCurrency(order.totalCost) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewOrder(order)"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editOrder(order)"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (
                        order.status === "open" || order.status === "scheduled"
                      ) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="startOrder(order)"
                          class="text-blue-600"
                        >
                          <lucide-icon [img]="PlayIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      @if (order.status === "in_progress") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="completeOrder(order)"
                          class="text-green-600"
                        >
                          <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="holdOrder(order)"
                          class="text-amber-600"
                        >
                          <lucide-icon [img]="PauseIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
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
                    <p>No se encontraron órdenes</p>
                    @if (
                      searchTerm() ||
                      statusFilter() ||
                      priorityFilter() ||
                      typeFilter()
                    ) {
                      <p class="text-sm mt-1">Intenta ajustar los filtros</p>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (totalPages() > 1) {
          <div
            class="p-4 border-t border-navy-200 dark:border-navy-700 flex items-center justify-between"
          >
            <p class="text-sm text-navy-600 dark:text-navy-400">
              Mostrando {{ (currentPage() - 1) * pageSize + 1 }} -
              {{ Math.min(currentPage() * pageSize, filteredOrders().length) }}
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
export class OrdersComponent {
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
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly WrenchIcon = Wrench;
  readonly SettingsIcon = Settings;
  readonly ClockIcon = Clock;
  readonly AlertCircleIcon = AlertCircle;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly XIcon = X;
  readonly PlusCircleIcon = PlusCircle;
  readonly MinusCircleIcon = MinusCircle;
  readonly HammerIcon = Hammer;
  readonly Wrench2Icon = Wrench2;
  readonly UserIcon = User;
  readonly Building2Icon = Building2;
  readonly PlayIcon = CheckCircle2;
  readonly PauseIcon = AlertCircle;
  readonly CheckIcon = CheckCircle;

  searchTerm = signal("");
  statusFilter = signal<
    | "open"
    | "scheduled"
    | "in_progress"
    | "on_hold"
    | "completed"
    | "cancelled"
    | ""
  >("");
  priorityFilter = signal<"low" | "medium" | "high" | "urgent" | "">("");
  typeFilter = signal<
    | "preventive"
    | "corrective"
    | "inspection"
    | "modification"
    | "warranty"
    | ""
  >("");
  currentPage = signal(1);
  pageSize = 10;

  orders = signal<WorkOrder[]>([
    {
      id: "WO-001",
      title: "Cambio de aceite y filtros - ABC-1234",
      description: "Mantenimiento preventivo según plan PLN-001",
      type: "preventive",
      status: "completed",
      priority: "medium",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      planId: "PLN-001",
      planName: "Mantenimiento Preventivo 10k km",
      assignedTo: "MEC-001",
      workshopId: "WS-001",
      workshopName: "Taller Central",
      scheduledDate: "2024-12-10",
      startedAt: "2024-12-10T08:00:00Z",
      completedAt: "2024-12-10T09:30:00Z",
      estimatedHours: 1.5,
      actualHours: 1.5,
      parts: [
        {
          partId: "PRT-001",
          partName: "Aceite 15W40 20L",
          quantity: 1,
          unitCost: 85.0,
        },
        {
          partId: "PRT-002",
          partName: "Filtro aceite",
          quantity: 1,
          unitCost: 12.5,
        },
        {
          partId: "PRT-003",
          partName: "Filtro aire",
          quantity: 1,
          unitCost: 18.0,
        },
      ],
      laborCost: 45.0,
      totalCost: 160.5,
      notes: "Todo OK, próximo en 10.000 km",
      createdAt: "2024-12-05",
      updatedAt: "2024-12-10",
      createdBy: "ADM-001",
    },
    {
      id: "WO-002",
      title: "Reemplazo pastillas freno - XYZ-789",
      description: "Pastillas delanteras desgastadas (2mm)",
      type: "corrective",
      status: "in_progress",
      priority: "high",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      assignedTo: "MEC-002",
      workshopId: "WS-002",
      workshopName: "Taller Norte",
      scheduledDate: "2024-12-15",
      startedAt: "2024-12-15T09:00:00Z",
      estimatedHours: 2.0,
      parts: [
        {
          partId: "PRT-010",
          partName: "Pastillas freno delanteras",
          quantity: 1,
          unitCost: 65.0,
        },
      ],
      laborCost: 60.0,
      totalCost: 125.0,
      notes: "Verificar discos",
      createdAt: "2024-12-12",
      updatedAt: "2024-12-15",
      createdBy: "OP-001",
    },
    {
      id: "WO-003",
      title: "Inspección ITV - FLT-005",
      description: "Inspección técnica obligatoria",
      type: "inspection",
      status: "scheduled",
      priority: "medium",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      assignedTo: "MEC-003",
      workshopId: "WS-003",
      workshopName: "Taller ITV Sur",
      scheduledDate: "2024-12-20",
      estimatedHours: 1.0,
      parts: [],
      laborCost: 30.0,
      totalCost: 30.0,
      notes: "Cita confirmada para 10:00",
      createdAt: "2024-12-10",
      updatedAt: "2024-12-10",
      createdBy: "ADM-001",
    },
    {
      id: "WO-004",
      title: "Falla motor - TRK-222",
      description: "Motor no arranca, posible fallo inyección",
      type: "corrective",
      status: "open",
      priority: "urgent",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      assignedTo: undefined,
      workshopId: "WS-001",
      workshopName: "Taller Central",
      scheduledDate: "2024-12-16",
      estimatedHours: 4.0,
      parts: [],
      laborCost: 0,
      totalCost: 0,
      notes: "Diagnóstico pendiente",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
      createdBy: "OP-002",
    },
  ]);

  filteredOrders = computed(() => {
    let result = this.orders();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const priority = this.priorityFilter();
    const type = this.typeFilter();

    if (term) {
      result = result.filter(
        (o: any) =>
          o.title.toLowerCase().includes(term) ||
          o.description.toLowerCase().includes(term) ||
          o.vehiclePlate.toLowerCase().includes(term) ||
          o.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((o: any) => o.status === status);
    }
    if (priority) {
      result = result.filter((o: any) => o.priority === priority);
    }
    if (type) {
      result = result.filter((o: any) => o.type === type);
    }

    return result.sort((a: any, b: any) => {
      const priorityOrder: Record<string, number> = {
        urgent: 0,
        high: 1,
        medium: 2,
        low: 3,
      };
      return (
        (priorityOrder[a.priority] || 3) - (priorityOrder[b.priority] || 3)
      );
    });
  });

  paginatedOrders = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredOrders().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredOrders().length / this.pageSize),
  );

  inProgressCount = computed(
    () => this.orders().filter((o: any) => o.status === "in_progress").length,
  );
  completedThisMonth = computed(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return this.orders().filter(
      (o: any) =>
        o.status === "completed" &&
        new Date(o.completedAt || "") >= startOfMonth,
    ).length;
  });
  urgentCount = computed(
    () =>
      this.orders().filter(
        (o: any) => o.priority === "urgent" && o.status !== "completed",
      ).length,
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
    }).format(amount);
  }

  getTypeBadgeClass(type: string): string {
    const classes: Record<string, string> = {
      preventive: "badge-info",
      corrective: "badge-error",
      inspection: "badge-warning",
      modification: "badge-neutral",
      warranty: "badge-success",
    };
    return classes[type] || "badge-neutral";
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      preventive: "Preventivo",
      corrective: "Correctivo",
      inspection: "Inspección",
      modification: "Modificación",
      warranty: "Garantía",
    };
    return labels[type] || type;
  }

  getPriorityBadgeClass(priority: string): string {
    const classes: Record<string, string> = {
      low: "badge-info",
      medium: "badge-warning",
      high: "badge-error",
      urgent: "badge-error",
    };
    return classes[priority] || "badge-neutral";
  }

  getPriorityLabel(priority: string): string {
    const labels: Record<string, string> = {
      low: "Baja",
      medium: "Media",
      high: "Alta",
      urgent: "Urgente",
    };
    return labels[priority] || priority;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      open: "badge-info",
      scheduled: "badge-warning",
      in_progress: "badge-error",
      on_hold: "badge-neutral",
      completed: "badge-success",
      cancelled: "badge-neutral",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      open: "Abierta",
      scheduled: "Programada",
      in_progress: "En progreso",
      on_hold: "En espera",
      completed: "Completada",
      cancelled: "Cancelada",
    };
    return labels[status] || status;
  }

  viewOrder(order: any) {
    console.log("View order", order);
  }

  editOrder(order: any) {
    console.log("Edit order", order);
  }

  startOrder(order: any) {
    console.log("Start order", order);
  }

  completeOrder(order: any) {
    console.log("Complete order", order);
  }

  holdOrder(order: any) {
    console.log("Hold order", order);
  }

  openCreateOrderModal() {
    console.log("Open create order modal");
  }
}
