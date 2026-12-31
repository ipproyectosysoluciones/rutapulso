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
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type MaintenanceCalendarEvent =
  | "preventive"
  | "corrective"
  | "inspection"
  | "tire_change"
  | "oil_change"
  | "brake_service"
  | "other";

interface CalendarEvent {
  id: string;
  title: string;
  vehicleId: string;
  vehiclePlate: string;
  eventType: MaintenanceCalendarEvent;
  startDate: string;
  endDate: string;
  status: "scheduled" | "in_progress" | "completed" | "cancelled";
  assignedTo?: string;
  workshopId?: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-maintenance-calendar",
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
              Calendario de Mantenimiento
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Programa y gestiona mantenimientos de la flota
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateEventModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo evento
        </rtp-button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="CalendarIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total eventos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ events().length }}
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
                Completados (mes)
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
              class="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="AlertTriangleIcon"
                class="w-6 h-6 text-red-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Vencidos</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ overdueCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4 mb-4">
            <rtp-button variant="ghost" size="sm" (click)="prevMonth()">
              <lucide-icon [img]="ChevronLeftIcon" class="w-4 h-4" />
              Mes anterior
            </rtp-button>
            <div class="flex-1 text-center">
              <h3
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ currentMonthName() }} {{ currentYear() }}
              </h3>
            </div>
            <rtp-button variant="ghost" size="sm" (click)="nextMonth()">
              <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4" />
              Mes siguiente
            </rtp-button>
          </div>
          <div class="grid grid-cols-7 gap-1">
            @for (day of weekDays; track day) {
              <div
                class="text-center text-sm font-medium text-navy-500 dark:text-navy-400 py-2"
              >
                {{ day }}
              </div>
            }
            @for (day of calendarDays(); track day) {
              <div
                class="min-h-[100px] border border-navy-200 dark:border-navy-700 p-2 bg-white dark:bg-navy-800 relative"
              >
                @if (day.isCurrentMonth) {
                  <div
                    class="text-right text-sm font-medium text-navy-900 dark:text-white mb-1"
                  >
                    {{ day.date }}
                  </div>
                  @for (event of eventsByDate(day.date); track event.id) {
                    <div
                      class="text-xs p-1 mb-1 rounded bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-200 truncate"
                      (click)="viewEvent(event)"
                    >
                      {{ event.title }}
                    </div>
                  }
                } @else {
                  <div
                    class="text-right text-sm text-navy-400 dark:text-navy-500"
                  >
                    {{ day.date }}
                  </div>
                }
              </div>
            }
          </div>
        </div>
      </rtp-card>

      <rtp-card variant="outlined">
        <div class="p-6">
          <h3
            class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-4"
          >
            Próximos eventos
          </h3>
          <div class="space-y-3">
            @for (event of upcomingEvents(); track event.id) {
              <div
                class="flex items-center justify-between p-4 bg-navy-50 dark:bg-navy-800 rounded-lg"
              >
                <div class="flex items-center gap-4">
                  <div
                    class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                  >
                    <lucide-icon
                      [img]="getEventTypeIcon(event.eventType)"
                      class="w-6 h-6 text-amber-600"
                    />
                  </div>
                  <div>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ event.title }}
                    </p>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ event.vehiclePlate }} -
                      {{ formatDate(event.startDate) }}
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-2">
                  <span
                    class="badge"
                    [class]="getStatusBadgeClass(event.status)"
                  >
                    {{ getStatusLabel(event.status) }}
                  </span>
                  <rtp-button
                    variant="ghost"
                    size="sm"
                    (click)="viewEvent(event)"
                  >
                    <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                  </rtp-button>
                </div>
              </div>
            } @empty {
              <p class="text-center text-navy-500 dark:text-navy-400 py-8">
                No hay eventos programados
              </p>
            }
          </div>
        </div>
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
export class CalendarComponent {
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
  readonly WrenchIcon2 = Wrench;

  currentMonth = signal(12);
  currentYear = signal(2024);
  searchTerm = signal("");
  statusFilter = signal("");
  typeFilter = signal("");

  events = signal<CalendarEvent[]>([
    {
      id: "EVT-001",
      title: "Cambio de aceite - ABC-1234",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      eventType: "oil_change",
      startDate: "2024-12-20",
      endDate: "2024-12-20",
      status: "scheduled",
      assignedTo: "Mecánico 1",
      workshopId: "WS-001",
      notes: "Cambio de aceite y filtro",
      createdAt: "2024-12-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "EVT-002",
      title: "Revisión frenos - XYZ-789",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      eventType: "brake_service",
      startDate: "2024-12-22",
      endDate: "2024-12-22",
      status: "scheduled",
      assignedTo: "Mecánico 2",
      workshopId: "WS-002",
      notes: "Revisión pastillas y discos",
      createdAt: "2024-12-05",
      updatedAt: "2024-12-12",
    },
    {
      id: "EVT-003",
      title: "Cambio neumáticos - FLT-005",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      eventType: "tire_change",
      startDate: "2024-12-18",
      endDate: "2024-12-18",
      status: "completed",
      assignedTo: "Mecánico 3",
      workshopId: "WS-001",
      notes: "Cambio 4 neumáticos",
      createdAt: "2024-12-10",
      updatedAt: "2024-12-18",
    },
    {
      id: "EVT-004",
      title: "Mantenimiento preventivo - TRK-222",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      eventType: "preventive",
      startDate: "2024-12-25",
      endDate: "2024-12-25",
      status: "scheduled",
      assignedTo: "Mecánico 1",
      workshopId: "WS-003",
      notes: "Mantenimiento preventivo Q1 2025",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
  ]);

  weekDays = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

  currentMonthName = computed(() => {
    const months = [
      "Enero",
      "Febrero",
      "Marzo",
      "Abril",
      "Mayo",
      "Junio",
      "Julio",
      "Agosto",
      "Septiembre",
      "Octubre",
      "Noviembre",
      "Diciembre",
    ];
    return months[this.currentMonth() - 1];
  });

  calendarDays = computed(() => {
    const year = this.currentYear();
    const month = this.currentMonth();
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const startDay = firstDay.getDay();
    const daysInMonth = lastDay.getDate();

    const days = [];

    for (let i = startDay - 1; i >= 0; i--) {
      const date = new Date(year, month - 1, -i);
      days.push({
        date: date.getDate(),
        isCurrentMonth: false,
        fullDate: date.toISOString().split("T")[0],
      });
    }

    for (let i = 1; i <= daysInMonth; i++) {
      const date = new Date(year, month - 1, i);
      days.push({
        date: i,
        isCurrentMonth: true,
        fullDate: date.toISOString().split("T")[0],
      });
    }

    const totalCells = Math.ceil(days.length / 7) * 7;
    for (let i = 1; days.length < totalCells; i++) {
      const date = new Date(year, month, i);
      days.push({
        date: i,
        isCurrentMonth: false,
        fullDate: date.toISOString().split("T")[0],
      });
    }

    return days;
  });

  eventsByDate = (dateStr: string) => {
    return this.events().filter((e: any) => e.startDate === dateStr);
  };

  completedThisMonth = computed(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    return this.events().filter(
      (e: any) =>
        e.status === "completed" && new Date(e.endDate) >= startOfMonth,
    ).length;
  });

  inProgressCount = computed(
    () => this.events().filter((e: any) => e.status === "in_progress").length,
  );
  overdueCount = computed(
    () =>
      this.events().filter(
        (e: any) =>
          e.status === "scheduled" && new Date(e.startDate) < new Date(),
      ).length,
  );

  filterEvents() {
    this.currentMonth.set(1);
  }

  prevMonth() {
    if (this.currentMonth() === 1) {
      this.currentMonth.set(12);
      this.currentYear.update((y: number) => y - 1);
    } else {
      this.currentMonth.update((m: number) => m - 1);
    }
  }

  nextMonth() {
    if (this.currentMonth() === 12) {
      this.currentMonth.set(1);
      this.currentYear.update((y: number) => y + 1);
    } else {
      this.currentMonth.update((m: number) => m + 1);
    }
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

  getEventTypeIcon(type: string) {
    const icons: Record<string, any> = {
      preventive: this.WrenchIcon2,
      corrective: this.AlertTriangleIcon,
      inspection: this.SearchIcon,
      tire_change: this.WrenchIcon,
      oil_change: this.WrenchIcon2,
      brake_service: this.AlertTriangleIcon,
      other: this.WrenchIcon,
    };
    return icons[type] || this.WrenchIcon;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      scheduled: "badge-info",
      in_progress: "badge-warning",
      completed: "badge-success",
      cancelled: "badge-neutral",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      scheduled: "Programado",
      in_progress: "En progreso",
      completed: "Completado",
      cancelled: "Cancelado",
    };
    return labels[status] || status;
  }

  upcomingEvents = computed(() => {
    const now = new Date();
    const oneMonthLater = new Date();
    oneMonthLater.setMonth(now.getMonth() + 1);
    return this.events()
      .filter(
        (e: any) =>
          e.status === "scheduled" &&
          new Date(e.startDate) >= now &&
          new Date(e.startDate) <= oneMonthLater,
      )
      .sort(
        (a: any, b: any) =>
          new Date(a.startDate).getTime() - new Date(b.startDate).getTime(),
      )
      .slice(0, 10);
  });

  viewEvent(event: CalendarEvent) {
    console.log("View event:", event);
  }

  openCreateEventModal() {
    console.log("Open create event modal");
  }
}
