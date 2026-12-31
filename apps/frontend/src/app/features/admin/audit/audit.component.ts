import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  FileText,
  Search,
  Filter,
  Calendar,
  Download,
  Eye,
  AlertTriangle,
  CheckCircle,
  User,
  Clock,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type AuditAction =
  | "CREATE"
  | "READ"
  | "UPDATE"
  | "DELETE"
  | "LOGIN"
  | "LOGOUT"
  | "EXPORT"
  | "ERROR";

@Component({
  selector: "rtp-admin-audit",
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
              Auditoría y Logs
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Registro de actividades y cambios en el sistema
            </p>
          </div>
        </div>
        <div class="flex gap-2">
          <rtp-button variant="secondary" (click)="exportLogs()">
            <lucide-icon [img]="DownloadIcon" class="w-4 h-4" />
            Exportar
          </rtp-button>
        </div>
      </div>

      <!-- Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar en logs..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterLogs()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="actionFilter"
                (ngModelChange)="filterLogs()"
              >
                <option value="">Todas las acciones</option>
                @for (action of actions; track action) {
                  <option [value]="action">{{ action }}</option>
                }
              </select>
              <select
                class="input"
                [(ngModel)]="userFilter"
                (ngModelChange)="filterLogs()"
              >
                <option value="">Todos los usuarios</option>
                @for (user of users; track user) {
                  <option [value]="user">{{ user }}</option>
                }
              </select>
              <div class="flex gap-2">
                <rtp-input
                  placeholder="Desde"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateFrom"
                  (ngModelChange)="filterLogs()"
                />
                <rtp-input
                  placeholder="Hasta"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateTo"
                  (ngModelChange)="filterLogs()"
                />
              </div>
            </div>
          </div>
        </div>
      </rtp-card>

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
                Total eventos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ filteredLogs().length }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-error-100 dark:bg-error-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="AlertTriangleIcon"
                class="w-6 h-6 text-error-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Errores (24h)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ errorCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-success-100 dark:bg-success-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="CheckCircleIcon"
                class="w-6 h-6 text-success-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Usuarios únicos (24h)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ uniqueUsers() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-info-100 dark:bg-info-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ClockIcon" class="w-6 h-6 text-info-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Última actividad
              </p>
              <p
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ lastActivity() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Audit Logs Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Fecha/Hora</th>
                <th>Usuario</th>
                <th>Acción</th>
                <th>Recurso</th>
                <th>Detalles</th>
                <th>IP</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (log of paginatedLogs(); track log.id) {
                <tr>
                  <td
                    class="font-mono text-sm text-navy-600 dark:text-navy-400"
                  >
                    {{ formatDateTime(log.timestamp) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <lucide-icon
                        [img]="UserIcon"
                        class="w-4 h-4 text-navy-400"
                      />
                      <span class="text-navy-900 dark:text-white">{{
                        log.user
                      }}</span>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getActionBadgeClass(log.action)"
                    >
                      <lucide-icon
                        [img]="getActionIcon(log.action)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ log.action }}
                    </span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ log.resource }}
                  </td>
                  <td
                    class="max-w-md truncate text-navy-600 dark:text-navy-400"
                  >
                    {{ log.details }}
                  </td>
                  <td
                    class="font-mono text-sm text-navy-500 dark:text-navy-400"
                  >
                    {{ log.ip }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class.badge-success]="log.success"
                      [class.badge-error]="!log.success"
                    >
                      {{ log.success ? "Éxito" : "Fallido" }}
                    </span>
                  </td>
                  <td>
                    <button
                      class="btn btn-ghost btn-sm"
                      (click)="viewLogDetails(log)"
                      aria-label="Ver detalles"
                    >
                      <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="8"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="FileTextIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron logs</p>
                    @if (hasActiveFilters()) {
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
              {{ Math.min(currentPage() * pageSize(), filteredLogs().length) }}
              de {{ filteredLogs().length }}
            </p>
            <div class="flex gap-2">
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="prevPage()"
                [disabled]="currentPage() === 1"
              >
                Anterior
              </rtp-button>
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="nextPage()"
                [disabled]="currentPage() === totalPages()"
              >
                Siguiente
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
export class AuditComponent {
  readonly TruckIcon = Truck;
  readonly FileTextIcon = FileText;
  readonly SearchIcon = Search;
  readonly FilterIcon = Filter;
  readonly CalendarIcon = Calendar;
  readonly DownloadIcon = Download;
  readonly EyeIcon = Eye;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly UserIcon = User;
  readonly ClockIcon = Clock;

  searchTerm = signal("");
  actionFilter = signal("");
  userFilter = signal("");
  dateFrom = signal("");
  dateTo = signal("");
  currentPage = signal(1);
  pageSize = 25;

  actions: AuditAction[] = [
    "CREATE",
    "READ",
    "UPDATE",
    "DELETE",
    "LOGIN",
    "LOGOUT",
    "EXPORT",
    "ERROR",
  ];
  users = [
    "admin@rutapulso.com",
    "gestor@empresa.com",
    "mecanico@taller.com",
    "conductor@flota.com",
    "sistema",
  ];

  logs = signal([
    {
      id: "1",
      timestamp: "2024-12-15T10:30:00Z",
      user: "admin@rutapulso.com",
      action: "CREATE",
      resource: "Vehicle",
      details: "Creado vehículo VIN: WVWZZZ1JZXW123456",
      ip: "192.168.1.100",
      success: true,
    },
    {
      id: "2",
      timestamp: "2024-12-15T10:25:00Z",
      user: "gestor@empresa.com",
      action: "UPDATE",
      resource: "WorkOrder",
      details: "Actualizado WO-2024-001 a estado COMPLETED",
      ip: "192.168.1.101",
      success: true,
    },
    {
      id: "3",
      timestamp: "2024-12-15T10:20:00Z",
      user: "mecanico@taller.com",
      action: "LOGIN",
      resource: "Auth",
      details: "Inicio de sesión exitoso",
      ip: "192.168.1.102",
      success: true,
    },
    {
      id: "4",
      timestamp: "2024-12-15T10:15:00Z",
      user: "conductor@flota.com",
      action: "READ",
      resource: "Vehicle",
      details: "Consultado vehículo ABC-1234",
      ip: "192.168.1.103",
      success: true,
    },
    {
      id: "5",
      timestamp: "2024-12-15T10:10:00Z",
      user: "admin@rutapulso.com",
      action: "DELETE",
      resource: "User",
      details: "Eliminado usuario inactivo viewer@old.com",
      ip: "192.168.1.100",
      success: true,
    },
    {
      id: "6",
      timestamp: "2024-12-15T10:05:00Z",
      user: "sistema",
      action: "ERROR",
      resource: "Telemetry",
      details: "Error decodificando payload de dispositivo GPS-001",
      ip: "10.0.0.1",
      success: false,
    },
    {
      id: "7",
      timestamp: "2024-12-15T10:00:00Z",
      user: "gestor@empresa.com",
      action: "EXPORT",
      resource: "Report",
      details: "Exportado reporte mensual de flota (PDF)",
      ip: "192.168.1.101",
      success: true,
    },
    {
      id: "8",
      timestamp: "2024-12-15T09:55:00Z",
      user: "mecanico@taller.com",
      action: "UPDATE",
      resource: "Part",
      details: "Actualizado stock de filtro aceite (REF: FLT-001)",
      ip: "192.168.1.102",
      success: true,
    },
    {
      id: "9",
      timestamp: "2024-12-15T09:50:00Z",
      user: "conductor@flota.com",
      action: "CREATE",
      resource: "TelemetryReading",
      details: "Enviada lectura GPS: 40.4168, -3.7038",
      ip: "192.168.1.103",
      success: true,
    },
    {
      id: "10",
      timestamp: "2024-12-15T09:45:00Z",
      user: "admin@rutapulso.com",
      action: "LOGIN",
      resource: "Auth",
      details: "Inicio de sesión con 2FA",
      ip: "192.168.1.100",
      success: true,
    },
  ]);

  filteredLogs = computed(() => {
    let result = this.logs();
    const term = this.searchTerm().toLowerCase();
    const action = this.actionFilter();
    const user = this.userFilter();
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;

    if (term) {
      result = result.filter(
        (log) =>
          log.user.toLowerCase().includes(term) ||
          log.resource.toLowerCase().includes(term) ||
          log.details.toLowerCase().includes(term) ||
          log.ip.includes(term),
      );
    }
    if (action) {
      result = result.filter((log) => log.action === action);
    }
    if (user) {
      result = result.filter((log) => log.user === user);
    }
    if (from) {
      result = result.filter((log) => new Date(log.timestamp) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((log) => new Date(log.timestamp) <= toEnd);
    }

    // Sort by timestamp descending
    return result.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  });

  paginatedLogs = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredLogs().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredLogs().length / this.pageSize),
  );

  errorCount = computed(
    () =>
      this.logs().filter(
        (l) =>
          !l.success &&
          new Date(l.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000),
      ).length,
  );

  uniqueUsers = computed(() => {
    const recent = this.logs().filter(
      (l) => new Date(l.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000),
    );
    return new Set(recent.map((l) => l.user)).size;
  });

  lastActivity = computed(() => {
    const sorted = [...this.logs()].sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
    return sorted[0] ? this.formatDateTime(sorted[0].timestamp) : "N/A";
  });

  hasActiveFilters = computed(
    () =>
      !!this.searchTerm() ||
      !!this.actionFilter() ||
      !!this.userFilter() ||
      !!this.dateFrom() ||
      !!this.dateTo(),
  );

  filterLogs() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  formatDateTime(dateStr: string): string {
    try {
      return new Date(dateStr).toLocaleString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
    } catch {
      return dateStr;
    }
  }

  getActionBadgeClass(action: AuditAction): string {
    const classes: Record<AuditAction, string> = {
      CREATE: "badge-success",
      READ: "badge-info",
      UPDATE: "badge-warning",
      DELETE: "badge-error",
      LOGIN: "badge-success",
      LOGOUT: "badge-neutral",
      EXPORT: "badge-info",
      ERROR: "badge-error",
    };
    return classes[action] || "badge-neutral";
  }

  getActionIcon(action: AuditAction) {
    const icons: Record<AuditAction, any> = {
      CREATE: this.FileTextIcon,
      READ: this.EyeIcon,
      UPDATE: this.FileTextIcon,
      DELETE: this.AlertTriangleIcon,
      LOGIN: this.CheckCircleIcon,
      LOGOUT: this.CheckCircleIcon,
      EXPORT: this.DownloadIcon,
      ERROR: this.AlertTriangleIcon,
    };
    return icons[action] || this.FileTextIcon;
  }

  exportLogs() {
    // TODO: Implement export
    console.log("Export logs");
  }

  viewLogDetails(log: any) {
    // TODO: Implement modal with details
    console.log("View log details", log);
  }
}
