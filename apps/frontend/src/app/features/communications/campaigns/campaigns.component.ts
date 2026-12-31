import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Send,
  Clock,
  Calendar,
  Filter,
  Download,
  Eye,
  Zap,
  Mail,
  MessageSquare,
  Bell,
  Users,
  BarChart2,
  RefreshCw,
  AlertTriangle,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type CampaignStatus =
  "draft" | "scheduled" | "sending" | "sent" | "paused" | "failed";
type CampaignChannel = "email" | "sms" | "push" | "whatsapp" | "in_app";

interface Campaign {
  id: string;
  name: string;
  subject: string;
  channels: CampaignChannel[];
  status: CampaignStatus;
  recipientCount: number;
  sentCount: number;
  deliveredCount: number;
  openedCount: number;
  clickedCount: number;
  createdAt: string;
  scheduledAt?: string;
  sentAt?: string;
}

@Component({
  selector: "rtp-communications-campaigns",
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
              Campañas de Comunicación
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Crea y gestiona campañas multicanal
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateCampaignModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva campaña
        </rtp-button>
      </div>

      <!-- Search and Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar campañas..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterCampaigns()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterCampaigns()"
              >
                <option value="">Todos los estados</option>
                <option value="draft">Borrador</option>
                <option value="scheduled">Programada</option>
                <option value="sending">Enviando</option>
                <option value="sent">Enviada</option>
                <option value="paused">Pausada</option>
                <option value="failed">Fallida</option>
              </select>
              <select
                class="input"
                [(ngModel)]="channelFilter"
                (ngModelChange)="filterCampaigns()"
              >
                <option value="">Todos los canales</option>
                <option value="email">Email</option>
                <option value="sms">SMS</option>
                <option value="push">Push</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="in_app">In-App</option>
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
              <lucide-icon [img]="SendIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total campañas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ campaigns().length }}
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
              class="w-12 h-12 rounded-lg bg-info-100 dark:bg-info-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="BarChartIcon" class="w-6 h-6 text-info-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total destinatarios
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ totalRecipients() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ZapIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Tasa apertura media
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ avgOpenRate() }}%
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Campaigns Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Campaña</th>
                <th>Canales</th>
                <th>Estado</th>
                <th>Destinatarios</th>
                <th>Enviados</th>
                <th>Abiertos</th>
                <th>Clics</th>
                <th>Creada</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (campaign of paginatedCampaigns(); track campaign.id) {
                <tr>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ campaign.name }}
                      </p>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        {{ campaign.subject }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <div class="flex flex-wrap gap-1">
                      @for (ch of campaign.channels; track ch) {
                        <span class="badge" [class]="getChannelBadgeClass(ch)">
                          <lucide-icon
                            [img]="getChannelIcon(ch)"
                            class="w-3 h-3 mr-1"
                          />
                          {{ getChannelLabel(ch) }}
                        </span>
                      }
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(campaign.status)"
                    >
                      <lucide-icon
                        [img]="getStatusIcon(campaign.status)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getStatusLabel(campaign.status) }}
                    </span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ campaign.recipientCount }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ campaign.sentCount }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ campaign.openedCount }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ campaign.clickedCount }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ formatDate(campaign.createdAt) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      @if (campaign.status === "draft") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="editCampaign(campaign)"
                          aria-label="Editar"
                        >
                          <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="scheduleCampaign(campaign)"
                          aria-label="Programar"
                        >
                          <lucide-icon [img]="CalendarIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="sendCampaign(campaign)"
                          aria-label="Enviar ahora"
                        >
                          <lucide-icon [img]="SendIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      @if (campaign.status === "scheduled") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="pauseCampaign(campaign)"
                          aria-label="Pausar"
                        >
                          <lucide-icon [img]="PauseIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="sendCampaign(campaign)"
                          aria-label="Enviar ahora"
                        >
                          <lucide-icon [img]="SendIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      @if (campaign.status === "sending") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="pauseCampaign(campaign)"
                          aria-label="Pausar"
                        >
                          <lucide-icon [img]="PauseIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      @if (campaign.status === "paused") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="resumeCampaign(campaign)"
                          aria-label="Reanudar"
                        >
                          <lucide-icon [img]="PlayIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewCampaignDetails(campaign)"
                        aria-label="Ver detalles"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="duplicateCampaign(campaign)"
                        aria-label="Duplicar"
                      >
                        <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (campaign.status === "failed") {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="retryCampaign(campaign)"
                          aria-label="Reintentar"
                        >
                          <lucide-icon [img]="RefreshIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteCampaign(campaign)"
                        aria-label="Eliminar"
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
                      [img]="SendIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron campañas</p>
                    @if (searchTerm() || statusFilter() || channelFilter()) {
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
                Math.min(currentPage() * pageSize(), filteredCampaigns().length)
              }}
              de {{ filteredCampaigns().length }}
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
export class CampaignsComponent {
  readonly TruckIcon = Truck;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly MoreVerticalIcon = MoreVertical;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;
  readonly SendIcon = Send;
  readonly ClockIcon = Clock;
  readonly CalendarIcon = Calendar;
  readonly FilterIcon = Filter;
  readonly DownloadIcon = Download;
  readonly EyeIcon = Eye;
  readonly ZapIcon = Zap;
  readonly MailIcon = Mail;
  readonly MessageSquareIcon = MessageSquare;
  readonly BellIcon = Bell;
  readonly UsersIcon = Users;
  readonly BarChartIcon = BarChart2;
  readonly RefreshIcon = RefreshCw;
  readonly PlayIcon = Zap; // placeholder
  readonly PauseIcon = Clock; // placeholder
  readonly CopyIcon = Edit; // placeholder
  readonly CheckCircleIcon = Send; // placeholder
  readonly AlertTriangleIcon = AlertTriangle;

  searchTerm = signal("");
  statusFilter = signal<
    "draft" | "scheduled" | "sending" | "sent" | "paused" | "failed" | ""
  >("");
  channelFilter = signal<"email" | "sms" | "push" | "whatsapp" | "in_app" | "">(
    "",
  );
  currentPage = signal(1);
  pageSize = 20;

  campaigns = signal<Campaign[]>([
    {
      id: "CMP-001",
      name: "Bienvenida nuevos conductores",
      subject: "¡Bienvenido a RUTAPULSO!",
      channels: ["email", "push", "in_app"],
      status: "sent",
      recipientCount: 45,
      sentCount: 45,
      deliveredCount: 44,
      openedCount: 38,
      clickedCount: 12,
      createdAt: "2024-12-01T10:00:00Z",
      sentAt: "2024-12-01T10:05:00Z",
    },
    {
      id: "CMP-002",
      name: "Mantenimiento preventivo Q1",
      subject: "Programa tu mantenimiento preventivo",
      channels: ["email", "sms", "in_app"],
      status: "scheduled",
      recipientCount: 120,
      sentCount: 0,
      deliveredCount: 0,
      openedCount: 0,
      clickedCount: 0,
      createdAt: "2024-12-10T09:00:00Z",
      scheduledAt: "2025-01-15T08:00:00Z",
    },
    {
      id: "CMP-003",
      name: "Alerta combustible bajo - Flota Madrid",
      subject: "⚠️ Combustible bajo detectado",
      channels: ["push", "in_app", "whatsapp"],
      status: "sending",
      recipientCount: 8,
      sentCount: 5,
      deliveredCount: 5,
      openedCount: 4,
      clickedCount: 1,
      createdAt: "2024-12-15T10:15:00Z",
      sentAt: "2024-12-15T10:15:00Z",
    },
    {
      id: "CMP-004",
      name: "Nueva función: Rutas optimizadas",
      subject: "Ahorra combustible con rutas IA",
      channels: ["email", "in_app"],
      status: "draft",
      recipientCount: 250,
      sentCount: 0,
      deliveredCount: 0,
      openedCount: 0,
      clickedCount: 0,
      createdAt: "2024-12-14T14:30:00Z",
    },
    {
      id: "CMP-005",
      name: "Recordatorio: Renovación seguros",
      subject: "Tus seguros vencen en 30 días",
      channels: ["email", "sms", "push", "in_app"],
      status: "sent",
      recipientCount: 65,
      sentCount: 65,
      deliveredCount: 63,
      openedCount: 42,
      clickedCount: 18,
      createdAt: "2024-11-20T11:00:00Z",
      sentAt: "2024-11-20T11:05:00Z",
    },
    {
      id: "CMP-006",
      name: "Encuesta satisfacción Q4",
      subject: "Tu opinión nos importa",
      channels: ["email", "in_app"],
      status: "sent",
      recipientCount: 180,
      sentCount: 180,
      deliveredCount: 175,
      openedCount: 89,
      clickedCount: 34,
      createdAt: "2024-12-05T09:30:00Z",
      sentAt: "2024-12-05T09:35:00Z",
    },
    {
      id: "CMP-007",
      name: "Promoción: Neumáticos invierno",
      subject: "Prepárate para el invierno -20%",
      channels: ["email", "sms", "whatsapp"],
      status: "failed",
      recipientCount: 40,
      sentCount: 12,
      deliveredCount: 10,
      openedCount: 3,
      clickedCount: 1,
      createdAt: "2024-11-15T16:00:00Z",
      sentAt: "2024-11-15T16:05:00Z",
    },
    {
      id: "CMP-008",
      name: "Actualización app v2.4.0",
      subject: "Novedades en la app móvil",
      channels: ["push", "in_app"],
      status: "sent",
      recipientCount: 320,
      sentCount: 320,
      deliveredCount: 315,
      openedCount: 156,
      clickedCount: 67,
      createdAt: "2024-12-12T12:00:00Z",
      sentAt: "2024-12-12T12:05:00Z",
    },
  ]);

  filteredCampaigns = computed(() => {
    let result = this.campaigns();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const channel = this.channelFilter();

    if (term) {
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(term) ||
          c.subject.toLowerCase().includes(term) ||
          c.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((c) => c.status === status);
    }
    if (channel) {
      result = result.filter((c) => c.channels.includes(channel));
    }

    return result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  });

  paginatedCampaigns = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredCampaigns().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredCampaigns().length / this.pageSize),
  );

  sentCount = computed(
    () => this.campaigns().filter((c) => c.status === "sent").length,
  );
  totalRecipients = computed(() =>
    this.campaigns().reduce((sum, c) => sum + c.recipientCount, 0),
  );
  avgOpenRate = computed(() => {
    const sent = this.campaigns().filter((c) => c.sentCount > 0);
    if (sent.length === 0) return 0;
    const totalRate = sent.reduce(
      (sum, c) => sum + (c.openedCount / c.sentCount) * 100,
      0,
    );
    return Math.round(totalRate / sent.length);
  });

  filterCampaigns() {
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

  getChannelBadgeClass(ch: CampaignChannel): string {
    const classes: Record<CampaignChannel, string> = {
      email: "badge-info",
      sms: "badge-success",
      push: "badge-warning",
      whatsapp: "badge-success",
      in_app: "badge-info",
    };
    return classes[ch];
  }

  getChannelIcon(ch: CampaignChannel) {
    const icons: Record<CampaignChannel, any> = {
      email: this.MailIcon,
      sms: this.MessageSquareIcon,
      push: this.BellIcon,
      whatsapp: this.MessageSquareIcon,
      in_app: this.BellIcon,
    };
    return icons[ch];
  }

  getChannelLabel(ch: CampaignChannel): string {
    const labels: Record<CampaignChannel, string> = {
      email: "Email",
      sms: "SMS",
      push: "Push",
      whatsapp: "WhatsApp",
      in_app: "In-App",
    };
    return labels[ch];
  }

  getStatusBadgeClass(status: CampaignStatus): string {
    const classes: Record<CampaignStatus, string> = {
      draft: "badge-neutral",
      scheduled: "badge-info",
      sending: "badge-warning",
      sent: "badge-success",
      paused: "badge-warning",
      failed: "badge-error",
    };
    return classes[status];
  }

  getStatusIcon(status: CampaignStatus) {
    const icons: Record<CampaignStatus, any> = {
      draft: this.EditIcon,
      scheduled: this.CalendarIcon,
      sending: this.SendIcon,
      sent: this.CheckCircleIcon,
      paused: this.PauseIcon,
      failed: this.AlertTriangleIcon,
    };
    return icons[status] || this.SendIcon;
  }

  getStatusLabel(status: CampaignStatus): string {
    const labels: Record<CampaignStatus, string> = {
      draft: "Borrador",
      scheduled: "Programada",
      sending: "Enviando",
      sent: "Enviada",
      paused: "Pausada",
      failed: "Fallida",
    };
    return labels[status];
  }

  openCreateCampaignModal() {
    console.log("Create campaign modal");
  }

  editCampaign(campaign: Campaign) {
    console.log("Edit campaign", campaign);
  }

  scheduleCampaign(campaign: Campaign) {
    console.log("Schedule campaign", campaign);
  }

  sendCampaign(campaign: Campaign) {
    console.log("Send campaign", campaign);
  }

  pauseCampaign(campaign: Campaign) {
    console.log("Pause campaign", campaign);
  }

  resumeCampaign(campaign: Campaign) {
    console.log("Resume campaign", campaign);
  }

  viewCampaignDetails(campaign: Campaign) {
    console.log("View campaign details", campaign);
  }

  duplicateCampaign(campaign: Campaign) {
    console.log("Duplicate campaign", campaign);
  }

  retryCampaign(campaign: Campaign) {
    console.log("Retry campaign", campaign);
  }

  deleteCampaign(campaign: Campaign) {
    console.log("Delete campaign", campaign);
  }
}
