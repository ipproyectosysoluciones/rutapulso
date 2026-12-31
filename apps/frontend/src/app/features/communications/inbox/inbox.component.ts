import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Search,
  Filter,
  Mail,
  MessageSquare,
  Bell,
  MessageCircle,
  Check,
  X,
  Archive,
  Flag,
  Star,
  MoreVertical,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type MessageStatus = "unread" | "read" | "archived" | "flagged";
type MessageChannel = "email" | "sms" | "push" | "whatsapp" | "in_app";

interface Message {
  id: string;
  subject: string;
  from: string;
  to: string;
  channel: MessageChannel;
  status: MessageStatus;
  preview: string;
  timestamp: string;
  hasAttachments: boolean;
  isStarred: boolean;
  selected: boolean;
}

@Component({
  selector: "rtp-communications-inbox",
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
              Bandeja de Entrada
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona tus comunicaciones recibidas
            </p>
          </div>
        </div>
        <div class="flex gap-2">
          <rtp-button variant="secondary" (click)="refreshInbox()">
            <lucide-icon [img]="RefreshIcon" class="w-4 h-4" />
            Actualizar
          </rtp-button>
        </div>
      </div>

      <!-- Stats Bar -->
      <div class="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="MailIcon" class="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Total</p>
              <p
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ messages().length }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="MessageCircleIcon"
                class="w-5 h-5 text-blue-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">No leídos</p>
              <p
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ unreadCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="StarIcon" class="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Destacados</p>
              <p
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ starredCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ArchiveIcon" class="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Archivados</p>
              <p
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ archivedCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-3">
            <div
              class="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="FlagIcon" class="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Marcados</p>
              <p
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ flaggedCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Toolbar -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-4">
          <div
            class="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between"
          >
            <div class="flex flex-wrap gap-2">
              <rtp-input
                placeholder="Buscar mensajes..."
                [leadingIcon]="SearchIcon"
                [(ngModel)]="searchTerm"
                (ngModelChange)="filterMessages()"
                class="w-64"
              />
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterMessages()"
              >
                <option value="">Todos</option>
                <option value="unread">No leídos</option>
                <option value="read">Leídos</option>
                <option value="archived">Archivados</option>
                <option value="flagged">Marcados</option>
              </select>
              <select
                class="input"
                [(ngModel)]="channelFilter"
                (ngModelChange)="filterMessages()"
              >
                <option value="">Todos los canales</option>
                <option value="email">Email</option>
                <option value="sms">SMS</option>
                <option value="push">Push</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="in_app">In-App</option>
              </select>
            </div>
            <div class="flex gap-2">
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="markAllAsRead()"
                [disabled]="unreadCount() === 0"
              >
                <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                Marcar todo como leído
              </rtp-button>
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="archiveSelected()"
                [disabled]="selectedMessages().length === 0"
              >
                <lucide-icon [img]="ArchiveIcon" class="w-4 h-4" />
                Archivar
              </rtp-button>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Messages List -->
      <rtp-card variant="outlined">
        <div class="overflow-hidden">
          <table class="table">
            <thead>
              <tr>
                <th class="w-12">
                  <input
                    type="checkbox"
                    [(ngModel)]="selectAll"
                    (change)="toggleSelectAll()"
                    class="w-4 h-4 rounded border-navy-300 text-amber-500 focus:ring-amber-500"
                  />
                </th>
                <th>Estado</th>
                <th>Remitente</th>
                <th>Asunto</th>
                <th>Canal</th>
                <th>Vista previa</th>
                <th>Fecha</th>
                <th class="w-24">Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (message of paginatedMessages(); track message.id) {
                <tr
                  [class.bg-amber-50]="message.isStarred"
                  [class.opacity-50]="message.status === 'read'"
                >
                  <td>
                    <input
                      type="checkbox"
                      [(ngModel)]="message.selected"
                      (change)="updateSelection()"
                      class="w-4 h-4 rounded border-navy-300 text-amber-500 focus:ring-amber-500"
                    />
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      @if (message.status === "unread") {
                        <div
                          class="w-2 h-2 rounded-full bg-amber-500"
                          title="No leído"
                        ></div>
                      } @else if (message.status === "flagged") {
                        <lucide-icon
                          [img]="FlagIcon"
                          class="w-4 h-4 text-red-500"
                          title="Marcado"
                        ></lucide-icon>
                      } @else if (message.status === "archived") {
                        <lucide-icon
                          [img]="ArchiveIcon"
                          class="w-4 h-4 text-green-500"
                          title="Archivado"
                        ></lucide-icon>
                      }
                      @if (message.isStarred) {
                        <lucide-icon
                          [img]="StarIcon"
                          class="w-4 h-4 text-amber-500"
                          title="Destacado"
                        ></lucide-icon>
                      }
                    </div>
                  </td>
                  <td class="font-medium text-navy-900 dark:text-white">
                    {{ message.from }}
                  </td>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ message.subject }}
                    </p>
                    @if (message.hasAttachments) {
                      <lucide-icon
                        [img]="PaperclipIcon"
                        class="w-4 h-4 text-navy-400 inline ml-1"
                        title="Tiene adjuntos"
                      ></lucide-icon>
                    }
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getChannelBadgeClass(message.channel)"
                    >
                      <lucide-icon
                        [img]="getChannelIcon(message.channel)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getChannelLabel(message.channel) }}
                    </span>
                  </td>
                  <td
                    class="text-navy-600 dark:text-navy-400 max-w-xs truncate"
                  >
                    {{ message.preview }}
                  </td>
                  <td
                    class="text-navy-600 dark:text-navy-400 whitespace-nowrap"
                  >
                    {{ formatDateTime(message.timestamp) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="toggleStar(message)"
                        [attr.aria-label]="
                          message.isStarred
                            ? 'Quitar estrella'
                            : 'Marcar como destacado'
                        "
                      >
                        <lucide-icon
                          [img]="message.isStarred ? StarIcon : StarIcon"
                          class="w-4 h-4"
                          [class.text-amber-500]="message.isStarred"
                          [class.text-navy-400]="!message.isStarred"
                        />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="toggleFlag(message)"
                        [attr.aria-label]="
                          message.status === 'flagged' ? 'Desmarcar' : 'Marcar'
                        "
                      >
                        <lucide-icon
                          [img]="FlagIcon"
                          class="w-4 h-4"
                          [class.text-red-500]="message.status === 'flagged'"
                          [class.text-navy-400]="message.status !== 'flagged'"
                        />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="archiveMessage(message)"
                        [attr.aria-label]="
                          message.status === 'archived'
                            ? 'Desarchivar'
                            : 'Archivar'
                        "
                      >
                        <lucide-icon
                          [img]="ArchiveIcon"
                          class="w-4 h-4"
                          [class.text-green-500]="message.status === 'archived'"
                          [class.text-navy-400]="message.status !== 'archived'"
                        />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="viewMessage(message)"
                        aria-label="Ver mensaje"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm text-error-600 hover:text-error-700"
                        (click)="deleteMessage(message)"
                        aria-label="Eliminar"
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
                      [img]="MailIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron mensajes</p>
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
                Math.min(currentPage() * pageSize(), filteredMessages().length)
              }}
              de {{ filteredMessages().length }}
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
export class InboxComponent {
  readonly TruckIcon = Truck;
  readonly SearchIcon = Search;
  readonly FilterIcon = Filter;
  readonly MailIcon = Mail;
  readonly MessageSquareIcon = MessageSquare;
  readonly BellIcon = Bell;
  readonly MessageCircleIcon = MessageCircle;
  readonly CheckIcon = Check;
  readonly XIcon = X;
  readonly ArchiveIcon = Archive;
  readonly FlagIcon = Flag;
  readonly StarIcon = Star;
  readonly MoreVerticalIcon = MoreVertical;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly PaperclipIcon = MoreVertical; // placeholder
  readonly Trash2Icon = X; // placeholder

  searchTerm = signal("");
  statusFilter = signal<"unread" | "read" | "archived" | "flagged" | "">("");
  channelFilter = signal<"email" | "sms" | "push" | "whatsapp" | "in_app" | "">(
    "",
  );
  selectAll = false;
  currentPage = signal(1);
  pageSize = 20;

  messages = signal<Message[]>([
    {
      id: "MSG-001",
      subject: "Nueva orden de trabajo WO-2024-001",
      from: "sistema@rutapulso.com",
      to: "mecanico@taller.com",
      channel: "email",
      status: "unread",
      preview:
        "Se ha creado una nueva orden de trabajo para el vehículo ABC-1234...",
      timestamp: "2024-12-15T10:30:00Z",
      hasAttachments: true,
      isStarred: false,
      selected: false,
    },
    {
      id: "MSG-002",
      subject: "Alerta: Combustible bajo en vehículo FLT-005",
      from: "alertas@rutapulso.com",
      to: "gestor@flota.com",
      channel: "push",
      status: "unread",
      preview: "El vehículo FLT-005 tiene un nivel de combustible del 12%...",
      timestamp: "2024-12-15T10:15:00Z",
      hasAttachments: false,
      isStarred: true,
      selected: false,
    },
    {
      id: "MSG-003",
      subject: "Recordatorio: Mantenimiento programado mañana",
      from: "mantenimiento@rutapulso.com",
      to: "mecanico@taller.com",
      channel: "email",
      status: "read",
      preview:
        "Le recordamos que el vehículo XYZ-789 tiene mantenimiento programado...",
      timestamp: "2024-12-15T09:00:00Z",
      hasAttachments: false,
      isStarred: false,
      selected: false,
    },
    {
      id: "MSG-004",
      subject: "Nuevo conductor asignado a ruta R-001",
      from: "operaciones@rutapulso.com",
      to: "conductor@flota.com",
      channel: "in_app",
      status: "read",
      preview: "Se le ha asignado a la ruta R-001 para el turno de mañana...",
      timestamp: "2024-12-15T08:30:00Z",
      hasAttachments: false,
      isStarred: false,
      selected: false,
    },
    {
      id: "MSG-005",
      subject: "Factura #INV-2024-045 lista para revisión",
      from: "finanzas@rutapulso.com",
      to: "admin@empresa.com",
      channel: "email",
      status: "flagged",
      preview:
        "La factura INV-2024-045 por 2,450.00 EUR está pendiente de aprobación...",
      timestamp: "2024-12-14T16:45:00Z",
      hasAttachments: true,
      isStarred: false,
      selected: false,
    },
    {
      id: "MSG-006",
      subject: "Bienvenido a RUTAPULSO",
      from: "noreply@rutapulso.com",
      to: "nuevo@usuario.com",
      channel: "email",
      status: "archived",
      preview:
        "Gracias por registrarse en RUTAPULSO. Aquí tiene su guía de inicio...",
      timestamp: "2024-12-10T12:00:00Z",
      hasAttachments: false,
      isStarred: false,
      selected: false,
    },
    {
      id: "MSG-007",
      subject: "Actualización de ruta por tráfico",
      from: "navegacion@rutapulso.com",
      to: "conductor@flota.com",
      channel: "push",
      status: "unread",
      preview:
        "Se ha recalculado su ruta debido a congestionamiento en la A-2...",
      timestamp: "2024-12-15T07:45:00Z",
      hasAttachments: false,
      isStarred: false,
      selected: false,
    },
    {
      id: "MSG-008",
      subject: "Confirmación de cita: Revisión ITV",
      from: "itv@rutapulso.com",
      to: "gestor@flota.com",
      channel: "sms",
      status: "read",
      preview:
        "Su cita para la ITV del vehículo ABC-1234 está confirmada para el 20/12...",
      timestamp: "2024-12-14T14:20:00Z",
      hasAttachments: false,
      isStarred: false,
      selected: false,
    },
    {
      id: "MSG-009",
      subject: "Reporte semanal de flota - Semana 50",
      from: "reportes@rutapulso.com",
      to: "admin@empresa.com",
      channel: "email",
      status: "read",
      preview:
        "Adjunto encontrará el reporte semanal de actividad de su flota...",
      timestamp: "2024-12-13T18:00:00Z",
      hasAttachments: true,
      isStarred: false,
      selected: false,
    },
    {
      id: "MSG-010",
      subject: "Promoción: 20% descuento en neumáticos",
      from: "comercial@proveedor.com",
      to: "compras@empresa.com",
      channel: "email",
      status: "unread",
      preview: "Oferta especial en neumáticos de invierno hasta el 31/12...",
      timestamp: "2024-12-12T11:30:00Z",
      hasAttachments: false,
      isStarred: false,
      selected: false,
    },
  ]);

  filteredMessages = computed(() => {
    let result = this.messages();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const channel = this.channelFilter();

    if (term) {
      result = result.filter(
        (m) =>
          m.subject.toLowerCase().includes(term) ||
          m.from.toLowerCase().includes(term) ||
          m.preview.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((m) => m.status === status);
    }
    if (channel) {
      result = result.filter((m) => m.channel === channel);
    }

    return result.sort(
      (a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
    );
  });

  paginatedMessages = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredMessages().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredMessages().length / this.pageSize),
  );

  unreadCount = computed(
    () => this.messages().filter((m) => m.status === "unread").length,
  );
  starredCount = computed(
    () => this.messages().filter((m) => m.isStarred).length,
  );
  archivedCount = computed(
    () => this.messages().filter((m) => m.status === "archived").length,
  );
  flaggedCount = computed(
    () => this.messages().filter((m) => m.status === "flagged").length,
  );

  selectedMessages = computed(() => this.messages().filter((m) => m.selected));

  filterMessages() {
    this.currentPage.set(1);
    this.selectAll = false;
  }

  toggleSelectAll() {
    this.filteredMessages().forEach((m) => (m.selected = this.selectAll));
  }

  updateSelection() {
    this.selectAll = this.filteredMessages().every((m) => m.selected);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  refreshInbox() {
    console.log("Refresh inbox");
  }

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

  getChannelBadgeClass(ch: MessageChannel): string {
    const classes: Record<MessageChannel, string> = {
      email: "badge-info",
      sms: "badge-success",
      push: "badge-warning",
      whatsapp: "badge-success",
      in_app: "badge-info",
    };
    return classes[ch];
  }

  getChannelIcon(ch: MessageChannel) {
    const icons: Record<MessageChannel, any> = {
      email: this.MailIcon,
      sms: this.MessageSquareIcon,
      push: this.BellIcon,
      whatsapp: this.MessageSquareIcon,
      in_app: this.MessageCircleIcon,
    };
    return icons[ch];
  }

  getChannelLabel(ch: MessageChannel): string {
    const labels: Record<MessageChannel, string> = {
      email: "Email",
      sms: "SMS",
      push: "Push",
      whatsapp: "WhatsApp",
      in_app: "In-App",
    };
    return labels[ch];
  }

  markAllAsRead() {
    this.messages.update((msgs) =>
      msgs.map((m) => ({ ...m, status: "read" as MessageStatus })),
    );
  }

  archiveSelected() {
    this.selectedMessages().forEach((m) => {
      this.messages.update((msgs) =>
        msgs.map((msg) =>
          msg.id === m.id
            ? { ...msg, status: "archived" as MessageStatus }
            : msg,
        ),
      );
    });
  }

  toggleStar(message: Message) {
    this.messages.update((msgs) =>
      msgs.map((m) =>
        m.id === message.id ? { ...m, isStarred: !m.isStarred } : m,
      ),
    );
  }

  toggleFlag(message: Message) {
    this.messages.update((msgs) =>
      msgs.map((m) =>
        m.id === message.id
          ? { ...m, status: m.status === "flagged" ? "read" : "flagged" }
          : m,
      ),
    );
  }

  archiveMessage(message: Message) {
    this.messages.update((msgs) =>
      msgs.map((m) =>
        m.id === message.id
          ? { ...m, status: m.status === "archived" ? "read" : "archived" }
          : m,
      ),
    );
  }

  viewMessage(message: Message) {
    console.log("View message", message);
    if (message.status === "unread") {
      this.messages.update((msgs) =>
        msgs.map((m) =>
          m.id === message.id ? { ...m, status: "read" as MessageStatus } : m,
        ),
      );
    }
  }

  deleteMessage(message: Message) {
    console.log("Delete message", message);
  }
}
