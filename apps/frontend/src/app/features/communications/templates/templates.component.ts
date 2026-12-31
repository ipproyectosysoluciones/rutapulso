import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Mail,
  MessageSquare,
  Bell,
  FileText,
  Copy,
  Eye,
  Download,
  Filter,
  Zap,
  Globe,
  Save,
  ChevronLeft,
  ChevronRight,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type TemplateChannel = "email" | "sms" | "push" | "whatsapp" | "in_app";
type TemplateStatus = "active" | "draft" | "archived";

interface Template {
  id: string;
  name: string;
  event: string;
  channels: TemplateChannel[];
  subject: string;
  content: string;
  variables: string[];
  status: TemplateStatus;
  createdAt: string;
  updatedAt: string;
  version: number;
}

@Component({
  selector: "rtp-communications-templates",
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
              Plantillas de Notificación
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona plantillas para comunicaciones automatizadas
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateTemplateModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva plantilla
        </rtp-button>
      </div>

      <!-- Search and Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar plantillas..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterTemplates()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterTemplates()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activas</option>
                <option value="draft">Borradores</option>
                <option value="archived">Archivadas</option>
              </select>
              <select
                class="input"
                [(ngModel)]="channelFilter"
                (ngModelChange)="filterTemplates()"
              >
                <option value="">Todos los canales</option>
                <option value="email">Email</option>
                <option value="sms">SMS</option>
                <option value="push">Push</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="in_app">In-App</option>
              </select>
              <select
                class="input"
                [(ngModel)]="eventFilter"
                (ngModelChange)="filterTemplates()"
              >
                <option value="">Todos los eventos</option>
                @for (event of availableEvents(); track event) {
                  <option [value]="event">{{ event }}</option>
                }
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
              <lucide-icon
                [img]="FileTextIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total plantillas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ templates().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Activas</p>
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
              <lucide-icon [img]="EditIcon" class="w-6 h-6 text-warning-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Borradores</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ draftCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-info-100 dark:bg-info-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="GlobeIcon" class="w-6 h-6 text-info-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Canales únicos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ uniqueChannels() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Templates Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        @for (template of paginatedTemplates(); track template.id) {
          <rtp-card
            variant="outlined"
            [class.opacity-50]="template.status === 'archived'"
          >
            <div class="p-6">
              <div class="flex items-start justify-between mb-4">
                <div>
                  <div class="flex items-center gap-2 mb-1">
                    <h3
                      class="font-display font-semibold text-navy-900 dark:text-white"
                    >
                      {{ template.name }}
                    </h3>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(template.status)"
                    >
                      {{ getStatusLabel(template.status) }}
                    </span>
                  </div>
                  <p class="text-sm text-navy-500 dark:text-navy-400">
                    {{ template.event }}
                  </p>
                </div>
                <div class="flex items-center gap-1">
                  <rtp-button
                    variant="ghost"
                    size="sm"
                    (click)="viewTemplate(template)"
                    aria-label="Ver plantilla"
                  >
                    <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                  </rtp-button>
                  <rtp-button
                    variant="ghost"
                    size="sm"
                    (click)="editTemplate(template)"
                    aria-label="Editar plantilla"
                  >
                    <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                  </rtp-button>
                  <rtp-button
                    variant="ghost"
                    size="sm"
                    (click)="duplicateTemplate(template)"
                    aria-label="Duplicar plantilla"
                  >
                    <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                  </rtp-button>
                  <div
                    class="relative"
                    (click)="toggleTemplateMenu(template, $event)"
                  >
                    <rtp-button
                      variant="ghost"
                      size="sm"
                      aria-label="Más opciones"
                    >
                      <lucide-icon [img]="MoreVerticalIcon" class="w-4 h-4" />
                    </rtp-button>
                    @if (templateMenuOpen() === template.id) {
                      <div
                        class="absolute right-0 mt-1 w-40 bg-white dark:bg-navy-800 rounded-lg shadow-lg border border-navy-200 dark:border-navy-700 py-1 z-10"
                      >
                        <button
                          class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                          (click)="previewTemplate(template)"
                        >
                          <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                          Vista previa
                        </button>
                        <button
                          class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                          (click)="downloadTemplate(template)"
                        >
                          <lucide-icon [img]="DownloadIcon" class="w-4 h-4" />
                          Descargar HTML
                        </button>
                        <hr class="my-1 border-navy-200 dark:border-navy-700" />
                        @if (template.status === "active") {
                          <button
                            class="w-full px-4 py-2 text-left text-warning-600 hover:bg-warning-50 dark:hover:bg-warning-900/20 flex items-center gap-2"
                            (click)="archiveTemplate(template)"
                          >
                            <lucide-icon [img]="ArchiveIcon" class="w-4 h-4" />
                            Archivar
                          </button>
                        } @else if (template.status === "archived") {
                          <button
                            class="w-full px-4 py-2 text-left text-success-600 hover:bg-success-50 dark:hover:bg-success-900/20 flex items-center gap-2"
                            (click)="restoreTemplate(template)"
                          >
                            <lucide-icon
                              [img]="CheckCircleIcon"
                              class="w-4 h-4"
                            />
                            Restaurar
                          </button>
                        }
                        <button
                          class="w-full px-4 py-2 text-left text-error-600 hover:bg-error-50 dark:hover:bg-error-900/20 flex items-center gap-2"
                          (click)="deleteTemplate(template)"
                        >
                          <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                          Eliminar
                        </button>
                      </div>
                    }
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap gap-1 mb-4">
                @for (ch of template.channels; track ch) {
                  <span class="badge" [class]="getChannelBadgeClass(ch)">
                    <lucide-icon
                      [img]="getChannelIcon(ch)"
                      class="w-3 h-3 mr-1"
                    />
                    {{ getChannelLabel(ch) }}
                  </span>
                }
              </div>

              <div class="space-y-2 text-sm">
                <div class="flex justify-between">
                  <span class="text-navy-500 dark:text-navy-400">Asunto:</span>
                  <span
                    class="font-medium text-navy-900 dark:text-white truncate max-w-[200px]"
                    >{{ template.subject }}</span
                  >
                </div>
                <div class="flex justify-between">
                  <span class="text-navy-500 dark:text-navy-400"
                    >Variables:</span
                  >
                  <span class="font-medium text-navy-900 dark:text-white">{{
                    template.variables.length
                  }}</span>
                </div>
                <div class="flex justify-between">
                  <span class="text-navy-500 dark:text-navy-400">Versión:</span>
                  <span class="font-medium text-navy-900 dark:text-white"
                    >v{{ template.version }}</span
                  >
                </div>
                <div class="flex justify-between">
                  <span class="text-navy-500 dark:text-navy-400"
                    >Actualizada:</span
                  >
                  <span class="font-medium text-navy-900 dark:text-white">{{
                    formatDate(template.updatedAt)
                  }}</span>
                </div>
              </div>
            </div>
          </rtp-card>
        } @empty {
          <div class="col-span-full text-center py-12">
            <lucide-icon
              [img]="FileTextIcon"
              class="w-16 h-16 mx-auto mb-4 text-navy-300 dark:text-navy-600"
            />
            <h3
              class="font-display font-semibold text-lg text-navy-900 dark:text-white mb-2"
            >
              No se encontraron plantillas
            </h3>
            <p class="text-navy-500 dark:text-navy-400 mb-4">
              Intenta ajustar los filtros o crea una nueva plantilla
            </p>
            <rtp-button variant="primary" (click)="openCreateTemplateModal()">
              <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
              Crear primera plantilla
            </rtp-button>
          </div>
        }
      </div>

      <!-- Pagination -->
      @if (totalPages() > 1) {
        <div class="mt-6 flex items-center justify-center gap-2">
          <rtp-button
            variant="ghost"
            size="sm"
            (click)="prevPage()"
            [disabled]="currentPage() === 1"
          >
            <lucide-icon [img]="ChevronLeftIcon" class="w-4 h-4" />
          </rtp-button>
          <span class="text-sm text-navy-600 dark:text-navy-400 px-4">
            Página {{ currentPage() }} de {{ totalPages() }}
          </span>
          <rtp-button
            variant="ghost"
            size="sm"
            (click)="nextPage()"
            [disabled]="currentPage() === totalPages()"
          >
            <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4" />
          </rtp-button>
        </div>
      }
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
export class TemplatesComponent {
  readonly TruckIcon = Truck;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly MoreVerticalIcon = MoreVertical;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;
  readonly MailIcon = Mail;
  readonly MessageSquareIcon = MessageSquare;
  readonly BellIcon = Bell;
  readonly FileTextIcon = FileText;
  readonly CopyIcon = Copy;
  readonly EyeIcon = Eye;
  readonly DownloadIcon = Download;
  readonly FilterIcon = Filter;
  readonly ZapIcon = Zap;
  readonly GlobeIcon = Globe;
  readonly SaveIcon = Save;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly CheckCircleIcon = Save; // placeholder
  readonly ArchiveIcon = ChevronLeft; // placeholder

  searchTerm = signal("");
  statusFilter = signal<"active" | "draft" | "archived" | "">("");
  channelFilter = signal<"email" | "sms" | "push" | "whatsapp" | "in_app" | "">(
    "",
  );
  eventFilter = signal("");
  currentPage = signal(1);
  pageSize = 9;
  templateMenuOpen = signal<string | null>(null);

  templates = signal<Template[]>([
    {
      id: "TPL-001",
      name: "Mantenimiento programado",
      event: "Mantenimiento programado",
      channels: ["email", "push", "in_app"],
      subject: "Recordatorio: Mantenimiento programado para {{vehicle.plate}}",
      content:
        "<p>Estimado {{driver.name}},</p><p>Le recordamos que el vehículo {{vehicle.plate}} tiene mantenimiento programado para el {{date}}.</p>",
      variables: ["driver.name", "vehicle.plate", "date"],
      status: "active",
      createdAt: "2024-11-01T10:00:00Z",
      updatedAt: "2024-12-01T10:00:00Z",
      version: 2,
    },
    {
      id: "TPL-002",
      name: "Combustible bajo",
      event: "Alerta combustible bajo",
      channels: ["email", "sms", "push", "in_app"],
      subject: "⚠️ Alerta: Combustible bajo en {{vehicle.plate}}",
      content:
        "<p>El vehículo {{vehicle.plate}} tiene un nivel de combustible del {{fuel.level}}%.</p><p>Por favor, reposte lo antes posible.</p>",
      variables: ["vehicle.plate", "fuel.level"],
      status: "active",
      createdAt: "2024-11-15T10:00:00Z",
      updatedAt: "2024-12-10T10:00:00Z",
      version: 3,
    },
    {
      id: "TPL-003",
      name: "Nueva orden de trabajo",
      event: "Nueva orden de trabajo",
      channels: ["email", "push", "in_app"],
      subject: "Nueva orden de trabajo: {{workOrder.id}}",
      content:
        "<p>Se le ha asignado la orden de trabajo {{workOrder.id}}.</p><p>Detalles: {{workOrder.description}}</p>",
      variables: ["workOrder.id", "workOrder.description"],
      status: "active",
      createdAt: "2024-10-01T10:00:00Z",
      updatedAt: "2024-11-20T10:00:00Z",
      version: 1,
    },
    {
      id: "TPL-004",
      name: "Documento por vencer",
      event: "Documento por vencer",
      channels: ["email", "in_app"],
      subject:
        "Aviso: {{document.type}} vence en {{document.daysRemaining}} días",
      content:
        "<p>El documento {{document.type}} del vehículo {{vehicle.plate}} vence el {{document.expiryDate}}.</p>",
      variables: [
        "document.type",
        "document.daysRemaining",
        "vehicle.plate",
        "document.expiryDate",
      ],
      status: "active",
      createdAt: "2024-10-15T10:00:00Z",
      updatedAt: "2024-12-01T10:00:00Z",
      version: 2,
    },
    {
      id: "TPL-005",
      name: "Alerta de velocidad",
      event: "Alerta de velocidad",
      channels: ["push", "in_app", "whatsapp"],
      subject: "🚨 Exceso de velocidad detectado",
      content:
        "El vehículo {{vehicle.plate}} ha excedido el límite de velocidad ({{speed.actual}} km/h en zona de {{speed.limit}} km/h).",
      variables: ["vehicle.plate", "speed.actual", "speed.limit"],
      status: "draft",
      createdAt: "2024-12-01T10:00:00Z",
      updatedAt: "2024-12-10T10:00:00Z",
      version: 1,
    },
    {
      id: "TPL-006",
      name: "Geocerca violada",
      event: "Geocerca violada",
      channels: ["email", "push", "in_app", "sms"],
      subject: "🚫 Alerta: Geocerca violada por {{vehicle.plate}}",
      content:
        "El vehículo {{vehicle.plate}} ha salido de la zona permitida {{geofence.name}} a las {{timestamp}}.",
      variables: ["vehicle.plate", "geofence.name", "timestamp"],
      status: "active",
      createdAt: "2024-11-20T10:00:00Z",
      updatedAt: "2024-12-05T10:00:00Z",
      version: 2,
    },
    {
      id: "TPL-007",
      name: "Bienvenida conductor",
      event: "Nuevo conductor",
      channels: ["email", "in_app"],
      subject: "¡Bienvenido a RUTAPULSO, {{driver.name}}!",
      content:
        "<p>Estimado {{driver.name}},</p><p>Bienvenido a RUTAPULSO. Su cuenta ha sido creada con el rol {{driver.role}}.</p>",
      variables: ["driver.name", "driver.role"],
      status: "active",
      createdAt: "2024-10-01T10:00:00Z",
      updatedAt: "2024-10-01T10:00:00Z",
      version: 1,
    },
    {
      id: "TPL-008",
      name: "Reporte semanal flota",
      event: "Reporte semanal",
      channels: ["email", "in_app"],
      subject: "📊 Reporte semanal de flota - Semana {{week}}",
      content:
        "<p>Adjunto encontrará el reporte semanal de actividad de su flota correspondiente a la semana {{week}}.</p>",
      variables: ["week"],
      status: "active",
      createdAt: "2024-11-01T10:00:00Z",
      updatedAt: "2024-11-25T10:00:00Z",
      version: 1,
    },
    {
      id: "TPL-009",
      name: "Factura pendiente",
      event: "Factura pendiente",
      channels: ["email", "sms", "in_app"],
      subject: "Factura {{invoice.number}} pendiente de pago",
      content:
        "La factura {{invoice.number}} por {{invoice.amount}} {{invoice.currency}} vence el {{invoice.dueDate}}.",
      variables: [
        "invoice.number",
        "invoice.amount",
        "invoice.currency",
        "invoice.dueDate",
      ],
      status: "archived",
      createdAt: "2024-09-01T10:00:00Z",
      updatedAt: "2024-10-15T10:00:00Z",
      version: 1,
    },
    {
      id: "TPL-010",
      name: "Renovación seguro",
      event: "Seguro por vencer",
      channels: ["email", "in_app"],
      subject: "Recordatorio: Seguro de {{vehicle.plate}} vence pronto",
      content:
        "El seguro del vehículo {{vehicle.plate}} vence el {{insurance.expiryDate}}. Por favor, renuévelo a tiempo.",
      variables: ["vehicle.plate", "insurance.expiryDate"],
      status: "active",
      createdAt: "2024-11-10T10:00:00Z",
      updatedAt: "2024-12-01T10:00:00Z",
      version: 1,
    },
  ]);

  availableEvents = computed(() => {
    const events = new Set(this.templates().map((t) => t.event));
    return Array.from(events).sort();
  });

  filteredTemplates = computed(() => {
    let result = this.templates();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const channel = this.channelFilter();
    const event = this.eventFilter();

    if (term) {
      result = result.filter(
        (t) =>
          t.name.toLowerCase().includes(term) ||
          t.event.toLowerCase().includes(term) ||
          t.subject.toLowerCase().includes(term) ||
          t.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((t) => t.status === status);
    }
    if (channel) {
      result = result.filter((t) => t.channels.includes(channel));
    }
    if (event) {
      result = result.filter((t) => t.event === event);
    }

    return result.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  });

  paginatedTemplates = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredTemplates().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredTemplates().length / this.pageSize),
  );

  activeCount = computed(
    () => this.templates().filter((t) => t.status === "active").length,
  );
  draftCount = computed(
    () => this.templates().filter((t) => t.status === "draft").length,
  );

  uniqueChannels = computed(() => {
    const channels = new Set<string>();
    this.templates().forEach((t) => t.channels.forEach((c) => channels.add(c)));
    return channels.size;
  });

  filterTemplates() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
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

  getStatusBadgeClass(status: TemplateStatus): string {
    const classes: Record<TemplateStatus, string> = {
      active: "badge-success",
      draft: "badge-warning",
      archived: "badge-neutral",
    };
    return classes[status];
  }

  getStatusLabel(status: TemplateStatus): string {
    const labels: Record<TemplateStatus, string> = {
      active: "Activa",
      draft: "Borrador",
      archived: "Archivada",
    };
    return labels[status];
  }

  getChannelBadgeClass(ch: TemplateChannel): string {
    const classes: Record<TemplateChannel, string> = {
      email: "badge-info",
      sms: "badge-success",
      push: "badge-warning",
      whatsapp: "badge-success",
      in_app: "badge-info",
    };
    return classes[ch];
  }

  getChannelIcon(ch: TemplateChannel) {
    const icons: Record<TemplateChannel, any> = {
      email: this.MailIcon,
      sms: this.MessageSquareIcon,
      push: this.BellIcon,
      whatsapp: this.MessageSquareIcon,
      in_app: this.GlobeIcon,
    };
    return icons[ch];
  }

  getChannelLabel(ch: TemplateChannel): string {
    const labels: Record<TemplateChannel, string> = {
      email: "Email",
      sms: "SMS",
      push: "Push",
      whatsapp: "WhatsApp",
      in_app: "In-App",
    };
    return labels[ch];
  }

  toggleTemplateMenu(template: Template, event: MouseEvent) {
    event.stopPropagation();
    this.templateMenuOpen.set(
      this.templateMenuOpen() === template.id ? null : template.id,
    );
  }

  openCreateTemplateModal() {
    console.log("Create template modal");
  }

  viewTemplate(template: Template) {
    console.log("View template", template);
    this.templateMenuOpen.set(null);
  }

  editTemplate(template: Template) {
    console.log("Edit template", template);
    this.templateMenuOpen.set(null);
  }

  duplicateTemplate(template: Template) {
    console.log("Duplicate template", template);
    this.templateMenuOpen.set(null);
  }

  previewTemplate(template: Template) {
    console.log("Preview template", template);
    this.templateMenuOpen.set(null);
  }

  downloadTemplate(template: Template) {
    console.log("Download template", template);
    this.templateMenuOpen.set(null);
  }

  archiveTemplate(template: Template) {
    console.log("Archive template", template);
    this.templateMenuOpen.set(null);
  }

  restoreTemplate(template: Template) {
    console.log("Restore template", template);
    this.templateMenuOpen.set(null);
  }

  deleteTemplate(template: Template) {
    console.log("Delete template", template);
    this.templateMenuOpen.set(null);
  }
}
