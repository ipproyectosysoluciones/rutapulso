import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Play,
  Pause,
  Zap,
  Clock,
  Filter,
  ChevronDown,
  Copy,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type WorkflowStatus = "active" | "inactive" | "draft" | "error";
type WorkflowTrigger = "scheduled" | "event" | "manual" | "webhook";

@Component({
  selector: "rtp-automation-workflows",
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
              Flujos de Trabajo
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Automatiza procesos y tareas recurrentes
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateWorkflowModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo flujo
        </rtp-button>
      </div>

      <!-- Search and Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar flujos..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterWorkflows()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterWorkflows()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
                <option value="draft">Borradores</option>
                <option value="error">Con errores</option>
              </select>
              <select
                class="input"
                [(ngModel)]="triggerFilter"
                (ngModelChange)="filterWorkflows()"
              >
                <option value="">Todos los triggers</option>
                <option value="scheduled">Programados</option>
                <option value="event">Por evento</option>
                <option value="manual">Manuales</option>
                <option value="webhook">Webhooks</option>
              </select>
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
              <lucide-icon [img]="ZapIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total flujos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ workflows().length }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-success-100 dark:bg-success-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="PlayIcon" class="w-6 h-6 text-success-600" />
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
              class="w-12 h-12 rounded-lg bg-warning-100 dark:bg-warning-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ClockIcon" class="w-6 h-6 text-warning-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Ejecuciones hoy
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ executionsToday() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-error-100 dark:bg-error-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="AlertIcon" class="w-6 h-6 text-error-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Con errores
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ errorCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Workflows Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Flujo</th>
                <th>Trigger</th>
                <th>Estado</th>
                <th>Última ejecución</th>
                <th>Próxima ejecución</th>
                <th>Ejecutadas (24h)</th>
                <th>Tasa éxito</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (workflow of filteredWorkflows(); track workflow.id) {
                <tr>
                  <td>
                    <div class="flex items-center gap-3">
                      <div
                        class="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                      >
                        <lucide-icon
                          [img]="ZapIcon"
                          class="w-5 h-5 text-amber-600"
                        />
                      </div>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ workflow.name }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{ workflow.id }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTriggerBadgeClass(workflow.trigger)"
                    >
                      <lucide-icon
                        [img]="getTriggerIcon(workflow.trigger)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getTriggerLabel(workflow.trigger) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(workflow.status)"
                    >
                      {{ getStatusLabel(workflow.status) }}
                    </span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{
                      workflow.lastRun
                        ? formatDateTime(workflow.lastRun)
                        : "Nunca"
                    }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{
                      workflow.nextRun
                        ? formatDateTime(workflow.nextRun)
                        : "Manual"
                    }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ workflow.runs24h }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <div
                        class="w-24 h-4 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden"
                      >
                        <div
                          class="h-full bg-success-500 rounded-full"
                          [style.width.%]="workflow.successRate"
                        ></div>
                      </div>
                      <span class="text-sm text-navy-600 dark:text-navy-400"
                        >{{ workflow.successRate }}%</span
                      >
                    </div>
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      @if (workflow.status === "active") {
                        <button
                          class="btn btn-ghost btn-sm"
                          (click)="pauseWorkflow(workflow)"
                          aria-label="Pausar flujo"
                        >
                          <lucide-icon [img]="PauseIcon" class="w-4 h-4" />
                        </button>
                      } @else if (workflow.status === "inactive") {
                        <button
                          class="btn btn-ghost btn-sm"
                          (click)="activateWorkflow(workflow)"
                          aria-label="Activar flujo"
                        >
                          <lucide-icon [img]="PlayIcon" class="w-4 h-4" />
                        </button>
                      }
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="runWorkflow(workflow)"
                        aria-label="Ejecutar ahora"
                      >
                        <lucide-icon [img]="PlayIcon" class="w-4 h-4" />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="editWorkflow(workflow)"
                        aria-label="Editar flujo"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="cloneWorkflow(workflow)"
                        aria-label="Clonar flujo"
                      >
                        <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm text-error-600 hover:text-error-700"
                        (click)="deleteWorkflow(workflow)"
                        aria-label="Eliminar flujo"
                      >
                        <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                      </button>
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
                      [img]="ZapIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron flujos de trabajo</p>
                    @if (searchTerm() || statusFilter() || triggerFilter()) {
                      <p class="text-sm mt-1">Intenta ajustar los filtros</p>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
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
export class WorkflowsComponent {
  readonly TruckIcon = Truck;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly MoreVerticalIcon = MoreVertical;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;
  readonly PlayIcon = Play;
  readonly PauseIcon = Pause;
  readonly ZapIcon = Zap;
  readonly ClockIcon = Clock;
  readonly FilterIcon = Filter;
  readonly ChevronDownIcon = ChevronDown;
  readonly CopyIcon = Copy;
  readonly AlertIcon = Zap; // placeholder

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "draft" | "error" | "">("");
  triggerFilter = signal<"scheduled" | "event" | "manual" | "webhook" | "">("");

  workflows = signal([
    {
      id: "WF-001",
      name: "Mantenimiento preventivo mensual",
      trigger: "scheduled" as WorkflowTrigger,
      status: "active" as WorkflowStatus,
      lastRun: "2024-12-15T06:00:00Z",
      nextRun: "2025-01-01T06:00:00Z",
      runs24h: 0,
      successRate: 100,
    },
    {
      id: "WF-002",
      name: "Alerta combustible bajo",
      trigger: "event" as WorkflowTrigger,
      status: "active" as WorkflowStatus,
      lastRun: "2024-12-15T10:15:00Z",
      nextRun: null,
      runs24h: 3,
      successRate: 100,
    },
    {
      id: "WF-003",
      name: "Reporte diario de flota",
      trigger: "scheduled" as WorkflowTrigger,
      status: "active" as WorkflowStatus,
      lastRun: "2024-12-15T07:00:00Z",
      nextRun: "2024-12-16T07:00:00Z",
      runs24h: 1,
      successRate: 100,
    },
    {
      id: "WF-004",
      name: "Crear OT por kilometraje",
      trigger: "event" as WorkflowTrigger,
      status: "active" as WorkflowStatus,
      lastRun: "2024-12-14T14:30:00Z",
      nextRun: null,
      runs24h: 2,
      successRate: 100,
    },
    {
      id: "WF-005",
      name: "Notificación vencimiento documentos",
      trigger: "scheduled" as WorkflowTrigger,
      status: "inactive" as WorkflowStatus,
      lastRun: "2024-11-30T09:00:00Z",
      nextRun: "2024-12-20T09:00:00Z",
      runs24h: 0,
      successRate: 95,
    },
    {
      id: "WF-006",
      name: "Sincronización GPS",
      trigger: "webhook" as WorkflowTrigger,
      status: "error" as WorkflowStatus,
      lastRun: "2024-12-15T10:00:00Z",
      nextRun: null,
      runs24h: 5,
      successRate: 60,
    },
    {
      id: "WF-007",
      name: "Asignación automática conductor",
      trigger: "event" as WorkflowTrigger,
      status: "draft" as WorkflowStatus,
      lastRun: null,
      nextRun: null,
      runs24h: 0,
      successRate: 0,
    },
    {
      id: "WF-008",
      name: "Backup diario base de datos",
      trigger: "scheduled" as WorkflowTrigger,
      status: "active" as WorkflowStatus,
      lastRun: "2024-12-15T03:00:00Z",
      nextRun: "2024-12-16T03:00:00Z",
      runs24h: 1,
      successRate: 100,
    },
  ]);

  filteredWorkflows = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const trigger = this.triggerFilter();
    return this.workflows().filter((w) => {
      const matchesSearch =
        w.name.toLowerCase().includes(term) ||
        w.id.toLowerCase().includes(term);
      const matchesStatus = !status || w.status === status;
      const matchesTrigger = !trigger || w.trigger === trigger;
      return matchesSearch && matchesStatus && matchesTrigger;
    });
  });

  activeCount = computed(
    () => this.workflows().filter((w) => w.status === "active").length,
  );
  errorCount = computed(
    () => this.workflows().filter((w) => w.status === "error").length,
  );
  executionsToday = computed(() =>
    this.workflows().reduce((sum, w) => sum + w.runs24h, 0),
  );

  filterWorkflows() {}

  formatDateTime(dateStr: string): string {
    try {
      return new Date(dateStr).toLocaleString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  }

  getTriggerBadgeClass(trigger: WorkflowTrigger): string {
    const classes: Record<WorkflowTrigger, string> = {
      scheduled: "badge-info",
      event: "badge-success",
      manual: "badge-warning",
      webhook: "badge-info",
    };
    return classes[trigger];
  }

  getTriggerIcon(trigger: WorkflowTrigger) {
    const icons: Record<WorkflowTrigger, any> = {
      scheduled: this.ClockIcon,
      event: this.ZapIcon,
      manual: this.PlayIcon,
      webhook: this.FilterIcon,
    };
    return icons[trigger] || this.ZapIcon;
  }

  getTriggerLabel(trigger: WorkflowTrigger): string {
    const labels: Record<WorkflowTrigger, string> = {
      scheduled: "Programado",
      event: "Evento",
      manual: "Manual",
      webhook: "Webhook",
    };
    return labels[trigger];
  }

  getStatusBadgeClass(status: WorkflowStatus): string {
    const classes: Record<WorkflowStatus, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      draft: "badge-warning",
      error: "badge-error",
    };
    return classes[status];
  }

  getStatusLabel(status: WorkflowStatus): string {
    const labels: Record<WorkflowStatus, string> = {
      active: "Activo",
      inactive: "Inactivo",
      draft: "Borrador",
      error: "Error",
    };
    return labels[status];
  }

  openCreateWorkflowModal() {
    console.log("Create workflow modal");
  }

  editWorkflow(workflow: any) {
    console.log("Edit workflow", workflow);
  }

  runWorkflow(workflow: any) {
    console.log("Run workflow", workflow);
  }

  pauseWorkflow(workflow: any) {
    console.log("Pause workflow", workflow);
  }

  activateWorkflow(workflow: any) {
    console.log("Activate workflow", workflow);
  }

  cloneWorkflow(workflow: any) {
    console.log("Clone workflow", workflow);
  }

  deleteWorkflow(workflow: any) {
    console.log("Delete workflow", workflow);
  }
}
