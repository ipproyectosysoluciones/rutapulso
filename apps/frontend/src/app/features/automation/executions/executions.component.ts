import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Search,
  Filter,
  Calendar,
  Download,
  Eye,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Play,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type ExecutionStatus =
  "pending" | "running" | "success" | "failed" | "cancelled";

@Component({
  selector: "rtp-automation-executions",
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
              Ejecuciones de Flujos
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Historial y monitoreo de ejecuciones automatizadas
            </p>
          </div>
        </div>
        <rtp-button variant="secondary" (click)="refreshExecutions()">
          <lucide-icon [img]="RefreshIcon" class="w-4 h-4" />
          Actualizar
        </rtp-button>
      </div>

      <!-- Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar ejecuciones..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterExecutions()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterExecutions()"
              >
                <option value="">Todos los estados</option>
                <option value="success">Exitosas</option>
                <option value="failed">Fallidas</option>
                <option value="running">En ejecución</option>
                <option value="pending">Pendientes</option>
                <option value="cancelled">Canceladas</option>
              </select>
              <select
                class="input"
                [(ngModel)]="workflowFilter"
                (ngModelChange)="filterExecutions()"
              >
                <option value="">Todos los flujos</option>
                @for (wf of workflows(); track wf) {
                  <option [value]="wf">{{ wf }}</option>
                }
              </select>
              <div class="flex gap-2">
                <rtp-input
                  placeholder="Desde"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateFrom"
                  (ngModelChange)="filterExecutions()"
                />
                <rtp-input
                  placeholder="Hasta"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateTo"
                  (ngModelChange)="filterExecutions()"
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
              <lucide-icon [img]="ClockIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total ejecuciones
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ executions().length }}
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
                Exitosas (24h)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ successCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-error-100 dark:bg-error-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="XCircleIcon" class="w-6 h-6 text-error-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Fallidas (24h)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ failedCount() }}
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
                Tiempo medio
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ avgDuration() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Executions Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Ejecución</th>
                <th>Flujo</th>
                <th>Trigger</th>
                <th>Estado</th>
                <th>Iniciado</th>
                <th>Finalizado</th>
                <th>Duración</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (execution of paginatedExecutions(); track execution.id) {
                <tr>
                  <td
                    class="font-mono text-sm text-navy-600 dark:text-navy-400"
                  >
                    {{ execution.id }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <lucide-icon
                        [img]="ZapIcon"
                        class="w-4 h-4 text-amber-500"
                      />
                      <span class="text-navy-900 dark:text-white">{{
                        execution.workflow
                      }}</span>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTriggerBadgeClass(execution.trigger)"
                    >
                      <lucide-icon
                        [img]="getTriggerIcon(execution.trigger)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getTriggerLabel(execution.trigger) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(execution.status)"
                    >
                      <lucide-icon
                        [img]="getStatusIcon(execution.status)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getStatusLabel(execution.status) }}
                    </span>
                  </td>
                  <td
                    class="font-mono text-sm text-navy-600 dark:text-navy-400"
                  >
                    {{ formatDateTime(execution.startedAt) }}
                  </td>
                  <td
                    class="font-mono text-sm text-navy-600 dark:text-navy-400"
                  >
                    {{
                      execution.finishedAt
                        ? formatDateTime(execution.finishedAt)
                        : "-"
                    }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ execution.duration }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="viewExecutionDetails(execution)"
                        aria-label="Ver detalles"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </button>
                      @if (
                        execution.status === "running" ||
                        execution.status === "pending"
                      ) {
                        <button
                          class="btn btn-ghost btn-sm text-warning-600 hover:text-warning-700"
                          (click)="cancelExecution(execution)"
                          aria-label="Cancelar ejecución"
                        >
                          <lucide-icon [img]="XCircleIcon" class="w-4 h-4" />
                        </button>
                      }
                      @if (execution.status === "failed") {
                        <button
                          class="btn btn-ghost btn-sm"
                          (click)="retryExecution(execution)"
                          aria-label="Reintentar"
                        >
                          <lucide-icon [img]="RefreshCwIcon" class="w-4 h-4" />
                        </button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="8"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="ClockIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron ejecuciones</p>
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
              {{
                Math.min(
                  currentPage() * pageSize(),
                  filteredExecutions().length
                )
              }}
              de {{ filteredExecutions().length }}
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
export class ExecutionsComponent {
  readonly TruckIcon = Truck;
  readonly SearchIcon = Search;
  readonly FilterIcon = Filter;
  readonly CalendarIcon = Calendar;
  readonly DownloadIcon = Download;
  readonly EyeIcon = Eye;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly ClockIcon = Clock;
  readonly ChevronDownIcon = ChevronDown;
  readonly ChevronUpIcon = ChevronUp;
  readonly RefreshCwIcon = RefreshCw;
  readonly ZapIcon = Clock; // placeholder
  readonly RefreshIcon = RefreshCw;
  readonly PlayIcon = Play;

  searchTerm = signal("");
  statusFilter = signal<
    "success" | "failed" | "running" | "pending" | "cancelled" | ""
  >("");
  workflowFilter = signal("");
  dateFrom = signal("");
  dateTo = signal("");
  currentPage = signal(1);
  pageSize = 25;

  workflows = signal([
    "Mantenimiento preventivo mensual",
    "Alerta combustible bajo",
    "Reporte diario de flota",
    "Crear OT por kilometraje",
    "Notificación vencimiento documentos",
    "Sincronización GPS",
    "Asignación automática conductor",
    "Backup diario base de datos",
  ]);

  executions = signal([
    {
      id: "EXEC-001",
      workflow: "Mantenimiento preventivo mensual",
      trigger: "scheduled",
      status: "success" as ExecutionStatus,
      startedAt: "2024-12-15T06:00:00Z",
      finishedAt: "2024-12-15T06:05:30Z",
      duration: "5m 30s",
    },
    {
      id: "EXEC-002",
      workflow: "Alerta combustible bajo",
      trigger: "event",
      status: "success" as ExecutionStatus,
      startedAt: "2024-12-15T10:15:00Z",
      finishedAt: "2024-12-15T10:15:02Z",
      duration: "2s",
    },
    {
      id: "EXEC-003",
      workflow: "Reporte diario de flota",
      trigger: "scheduled",
      status: "success" as ExecutionStatus,
      startedAt: "2024-12-15T07:00:00Z",
      finishedAt: "2024-12-15T07:02:15Z",
      duration: "2m 15s",
    },
    {
      id: "EXEC-004",
      workflow: "Crear OT por kilometraje",
      trigger: "event",
      status: "success" as ExecutionStatus,
      startedAt: "2024-12-14T14:30:00Z",
      finishedAt: "2024-12-14T14:30:05Z",
      duration: "5s",
    },
    {
      id: "EXEC-005",
      workflow: "Sincronización GPS",
      trigger: "webhook",
      status: "failed" as ExecutionStatus,
      startedAt: "2024-12-15T10:00:00Z",
      finishedAt: "2024-12-15T10:00:10Z",
      duration: "10s",
    },
    {
      id: "EXEC-006",
      workflow: "Sincronización GPS",
      trigger: "webhook",
      status: "failed" as ExecutionStatus,
      startedAt: "2024-12-15T09:00:00Z",
      finishedAt: "2024-12-15T09:00:08Z",
      duration: "8s",
    },
    {
      id: "EXEC-007",
      workflow: "Backup diario base de datos",
      trigger: "scheduled",
      status: "success" as ExecutionStatus,
      startedAt: "2024-12-15T03:00:00Z",
      finishedAt: "2024-12-15T03:15:00Z",
      duration: "15m",
    },
    {
      id: "EXEC-008",
      workflow: "Alerta combustible bajo",
      trigger: "event",
      status: "success" as ExecutionStatus,
      startedAt: "2024-12-14T16:45:00Z",
      finishedAt: "2024-12-14T16:45:01Z",
      duration: "1s",
    },
    {
      id: "EXEC-009",
      workflow: "Crear OT por kilometraje",
      trigger: "event",
      status: "success" as ExecutionStatus,
      startedAt: "2024-12-14T11:20:00Z",
      finishedAt: "2024-12-14T11:20:03Z",
      duration: "3s",
    },
    {
      id: "EXEC-010",
      workflow: "Notificación vencimiento documentos",
      trigger: "scheduled",
      status: "cancelled" as ExecutionStatus,
      startedAt: "2024-12-14T09:00:00Z",
      finishedAt: "2024-12-14T09:00:00Z",
      duration: "0s",
    },
  ]);

  filteredExecutions = computed(() => {
    let result = this.executions();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const workflow = this.workflowFilter();
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;

    if (term) {
      result = result.filter(
        (e) =>
          e.id.toLowerCase().includes(term) ||
          e.workflow.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((e) => e.status === status);
    }
    if (workflow) {
      result = result.filter((e) => e.workflow === workflow);
    }
    if (from) {
      result = result.filter((e) => new Date(e.startedAt) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((e) => new Date(e.startedAt) <= toEnd);
    }

    return result.sort(
      (a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
    );
  });

  paginatedExecutions = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredExecutions().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredExecutions().length / this.pageSize),
  );

  successCount = computed(
    () =>
      this.executions().filter(
        (e) =>
          e.status === "success" &&
          new Date(e.startedAt) > new Date(Date.now() - 24 * 60 * 60 * 1000),
      ).length,
  );

  failedCount = computed(
    () =>
      this.executions().filter(
        (e) =>
          e.status === "failed" &&
          new Date(e.startedAt) > new Date(Date.now() - 24 * 60 * 60 * 1000),
      ).length,
  );

  avgDuration = computed(() => {
    const completed = this.executions().filter(
      (e) => e.status === "success" || e.status === "failed",
    );
    if (completed.length === 0) return "0s";
    const totalSeconds = completed.reduce((sum, e) => {
      const parts = e.duration.match(/(\d+)m?\s*(\d+)?s?/);
      if (!parts) return sum;
      const mins = parseInt(parts[1] || "0");
      const secs = parseInt(parts[2] || "0");
      return sum + mins * 60 + secs;
    }, 0);
    const avg = totalSeconds / completed.length;
    const m = Math.floor(avg / 60);
    const s = Math.round(avg % 60);
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  });

  hasActiveFilters = computed(
    () =>
      !!this.searchTerm() ||
      !!this.statusFilter() ||
      !!this.workflowFilter() ||
      !!this.dateFrom() ||
      !!this.dateTo(),
  );

  filterExecutions() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  refreshExecutions() {
    // TODO: Refresh from backend
    console.log("Refresh executions");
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

  getTriggerBadgeClass(trigger: string): string {
    const classes: Record<string, string> = {
      scheduled: "badge-info",
      event: "badge-success",
      manual: "badge-warning",
      webhook: "badge-info",
    };
    return classes[trigger] || "badge-neutral";
  }

  getTriggerIcon(trigger: string) {
    const icons: Record<string, any> = {
      scheduled: this.ClockIcon,
      event: this.ZapIcon,
      manual: this.PlayIcon,
      webhook: this.FilterIcon,
    };
    return icons[trigger] || this.ZapIcon;
  }

  getTriggerLabel(trigger: string): string {
    const labels: Record<string, string> = {
      scheduled: "Programado",
      event: "Evento",
      manual: "Manual",
      webhook: "Webhook",
    };
    return labels[trigger] || trigger;
  }

  getStatusBadgeClass(status: ExecutionStatus): string {
    const classes: Record<ExecutionStatus, string> = {
      success: "badge-success",
      failed: "badge-error",
      running: "badge-info",
      pending: "badge-warning",
      cancelled: "badge-neutral",
    };
    return classes[status];
  }

  getStatusIcon(status: ExecutionStatus) {
    const icons: Record<ExecutionStatus, any> = {
      success: this.CheckCircleIcon,
      failed: this.XCircleIcon,
      running: this.RefreshCwIcon,
      pending: this.ClockIcon,
      cancelled: this.XCircleIcon,
    };
    return icons[status] || this.ClockIcon;
  }

  getStatusLabel(status: ExecutionStatus): string {
    const labels: Record<ExecutionStatus, string> = {
      success: "Éxito",
      failed: "Fallido",
      running: "Ejecutando",
      pending: "Pendiente",
      cancelled: "Cancelado",
    };
    return labels[status];
  }

  viewExecutionDetails(execution: any) {
    console.log("View execution details", execution);
  }

  cancelExecution(execution: any) {
    console.log("Cancel execution", execution);
  }

  retryExecution(execution: any) {
    console.log("Retry execution", execution);
  }
}
