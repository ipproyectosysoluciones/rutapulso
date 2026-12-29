import { Component, signal, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Settings,
  Bell,
  Mail,
  MessageSquare,
  Phone,
  Globe,
  Shield,
  Save,
  Truck as TruckIcon,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type CommChannel = "email" | "sms" | "push" | "whatsapp" | "in_app";

interface ChannelConfig {
  id: CommChannel;
  name: string;
  icon: any;
  enabled: boolean;
  description: string;
  config: Record<string, any>;
}

@Component({
  selector: "rtp-communications-settings",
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
    <div class="container mx-auto px-4 py-8 max-w-4xl">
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
              Configuración de Comunicaciones
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona canales y plantillas de notificaciones
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="saveAllSettings()">
          <lucide-icon [img]="SaveIcon" class="w-4 h-4" />
          Guardar todo
        </rtp-button>
      </div>

      <!-- Channels Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        @for (channel of channels(); track channel.id) {
          <rtp-card variant="outlined" [class.opacity-50]="!channel.enabled">
            <div class="p-6">
              <div class="flex items-center justify-between mb-4">
                <div class="flex items-center gap-3">
                  <div
                    class="w-12 h-12 rounded-lg flex items-center justify-center"
                    [class]="getChannelColor(channel.id)"
                  >
                    <lucide-icon
                      [img]="channel.icon"
                      class="w-6 h-6 text-white"
                    />
                  </div>
                  <div>
                    <h3
                      class="font-display font-semibold text-navy-900 dark:text-white"
                    >
                      {{ channel.name }}
                    </h3>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ channel.description }}
                    </p>
                  </div>
                </div>
                <label class="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    [(ngModel)]="channel.enabled"
                    class="sr-only peer"
                  />
                  <div
                    class="w-11 h-6 bg-navy-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-amber-300 dark:peer-focus:ring-amber-800 rounded-full peer dark:bg-navy-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-navy-600 peer-checked:bg-amber-500"
                  ></div>
                </label>
              </div>

              <div class="space-y-3" [class.hidden]="!channel.enabled">
                @if (channel.id === "email") {
                  <rtp-input
                    label="Proveedor SMTP"
                    [(ngModel)]="channel.config.provider"
                    placeholder="sendgrid, mailgun, ses, smtp"
                  />
                  <div class="grid grid-cols-2 gap-3">
                    <rtp-input
                      label="Host"
                      [(ngModel)]="channel.config.host"
                      placeholder="smtp.sendgrid.net"
                    />
                    <rtp-input
                      label="Puerto"
                      type="number"
                      [(ngModel)]="channel.config.port"
                      placeholder="587"
                    />
                  </div>
                  <div class="grid grid-cols-2 gap-3">
                    <rtp-input
                      label="Usuario"
                      [(ngModel)]="channel.config.username"
                      placeholder="apikey"
                    />
                    <rtp-input
                      label="Contraseña"
                      type="password"
                      [(ngModel)]="channel.config.password"
                      placeholder="••••••••"
                    />
                  </div>
                  <rtp-input
                    label="Email remitente"
                    [(ngModel)]="channel.config.fromEmail"
                    placeholder="noreply@empresa.com"
                  />
                  <rtp-input
                    label="Nombre remitente"
                    [(ngModel)]="channel.config.fromName"
                    placeholder="RUTAPULSO"
                  />
                }

                @if (channel.id === "sms") {
                  <rtp-input
                    label="Proveedor SMS"
                    [(ngModel)]="channel.config.provider"
                    placeholder="twilio, plivo, nexmo"
                  />
                  <rtp-input
                    label="Account SID"
                    [(ngModel)]="channel.config.accountSid"
                    placeholder="ACxxxxxxxx"
                  />
                  <rtp-input
                    label="Auth Token"
                    type="password"
                    [(ngModel)]="channel.config.authToken"
                    placeholder="••••••••"
                  />
                  <rtp-input
                    label="Número remitente"
                    [(ngModel)]="channel.config.fromNumber"
                    placeholder="+34 600 000 000"
                  />
                }

                @if (channel.id === "push") {
                  <rtp-input
                    label="VAPID Public Key"
                    [(ngModel)]="channel.config.vapidPublicKey"
                    placeholder="Bxxxxxxxx"
                  />
                  <rtp-input
                    label="VAPID Private Key"
                    type="password"
                    [(ngModel)]="channel.config.vapidPrivateKey"
                    placeholder="••••••••"
                  />
                  <rtp-input
                    label="VAPID Subject"
                    [(ngModel)]="channel.config.vapidSubject"
                    placeholder="mailto:admin@empresa.com"
                  />
                }

                @if (channel.id === "whatsapp") {
                  <rtp-input
                    label="Proveedor"
                    [(ngModel)]="channel.config.provider"
                    placeholder="twilio, 360dialog, gupshup"
                  />
                  <rtp-input
                    label="Access Token"
                    type="password"
                    [(ngModel)]="channel.config.accessToken"
                    placeholder="••••••••"
                  />
                  <rtp-input
                    label="Phone Number ID"
                    [(ngModel)]="channel.config.phoneNumberId"
                    placeholder="123456789"
                  />
                  <rtp-input
                    label="Business Account ID"
                    [(ngModel)]="channel.config.businessAccountId"
                    placeholder="123456789"
                  />
                }

                @if (channel.id === "in_app") {
                  <div
                    class="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg"
                  >
                    <p class="text-sm text-amber-800 dark:text-amber-200">
                      <lucide-icon
                        [img]="BellIcon"
                        class="w-4 h-4 inline mr-1"
                      />
                      Las notificaciones in-app están siempre activas y no
                      requieren configuración externa.
                    </p>
                  </div>
                }
              </div>
            </div>
          </rtp-card>
        }
      </div>

      <!-- Templates Section -->
      <rtp-card variant="outlined">
        <div class="p-6">
          <div class="flex items-center justify-between mb-6">
            <h2
              class="font-display font-semibold text-lg text-navy-950 dark:text-white"
            >
              Plantillas de Notificación
            </h2>
            <rtp-button variant="secondary" size="sm"
              >Gestionar plantillas</rtp-button
            >
          </div>
          <p class="text-navy-600 dark:text-navy-400 mb-4">
            Configura las plantillas para cada tipo de evento y canal.
          </p>
          <div class="overflow-x-auto">
            <table class="table">
              <thead>
                <tr>
                  <th>Evento</th>
                  <th>Canales</th>
                  <th>Plantilla</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (template of templates(); track template.id) {
                  <tr>
                    <td class="font-medium text-navy-900 dark:text-white">
                      {{ template.event }}
                    </td>
                    <td>
                      <div class="flex flex-wrap gap-1">
                        @for (ch of template.channels; track ch) {
                          <span class="badge badge-info badge-sm">{{
                            ch
                          }}</span>
                        }
                      </div>
                    </td>
                    <td class="text-navy-600 dark:text-navy-400">
                      {{ template.templateName }}
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class.badge-success]="template.active"
                        [class.badge-neutral]="!template.active"
                      >
                        {{ template.active ? "Activa" : "Inactiva" }}
                      </span>
                    </td>
                    <td>
                      <rtp-button variant="ghost" size="sm">Editar</rtp-button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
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
      .badge-sm {
        font-size: 0.625rem;
        padding: 0.125rem 0.5rem;
      }
    `,
  ],
})
export class CommunicationsSettingsComponent {
  readonly TruckIcon = TruckIcon;
  readonly SettingsIcon = Settings;
  readonly BellIcon = Bell;
  readonly MailIcon = Mail;
  readonly MessageSquareIcon = MessageSquare;
  readonly PhoneIcon = Phone;
  readonly GlobeIcon = Globe;
  readonly ShieldIcon = Shield;
  readonly SaveIcon = Save;

  channels = signal<ChannelConfig[]>([
    {
      id: "email",
      name: "Email",
      icon: Mail,
      enabled: true,
      description: "Notificaciones por correo electrónico",
      config: {
        provider: "sendgrid",
        host: "smtp.sendgrid.net",
        port: 587,
        username: "apikey",
        password: "",
        fromEmail: "noreply@rutapulso.com",
        fromName: "RUTAPULSO",
      },
    },
    {
      id: "sms",
      name: "SMS",
      icon: MessageSquare,
      enabled: false,
      description: "Mensajes de texto",
      config: {
        provider: "twilio",
        accountSid: "",
        authToken: "",
        fromNumber: "",
      },
    },
    {
      id: "push",
      name: "Push",
      icon: Bell,
      enabled: true,
      description: "Notificaciones push del navegador",
      config: {
        vapidPublicKey: "",
        vapidPrivateKey: "",
        vapidSubject: "mailto:admin@rutapulso.com",
      },
    },
    {
      id: "whatsapp",
      name: "WhatsApp",
      icon: MessageSquare,
      enabled: false,
      description: "Mensajes por WhatsApp Business",
      config: {
        provider: "twilio",
        accessToken: "",
        phoneNumberId: "",
        businessAccountId: "",
      },
    },
    {
      id: "in_app",
      name: "In-App",
      icon: Bell,
      enabled: true,
      description: "Notificaciones dentro de la aplicación",
      config: {},
    },
  ]);

  templates = signal([
    {
      id: "1",
      event: "Mantenimiento programado",
      channels: ["email", "push", "in_app"],
      templateName: "maintenance_scheduled",
      active: true,
    },
    {
      id: "2",
      event: "Combustible bajo",
      channels: ["email", "sms", "push", "in_app"],
      templateName: "fuel_low",
      active: true,
    },
    {
      id: "3",
      event: "Nueva orden de trabajo",
      channels: ["email", "push", "in_app"],
      templateName: "work_order_created",
      active: true,
    },
    {
      id: "4",
      event: "Documento por vencer",
      channels: ["email", "in_app"],
      templateName: "document_expiring",
      active: true,
    },
    {
      id: "5",
      event: "Alerta de velocidad",
      channels: ["push", "in_app", "whatsapp"],
      templateName: "speed_alert",
      active: false,
    },
    {
      id: "6",
      event: "Geocerca violada",
      channels: ["email", "push", "in_app", "sms"],
      templateName: "geofence_breach",
      active: true,
    },
  ]);

  getChannelColor(id: CommChannel): string {
    const colors: Record<CommChannel, string> = {
      email: "bg-blue-500",
      sms: "bg-green-500",
      push: "bg-amber-500",
      whatsapp: "bg-green-600",
      in_app: "bg-purple-500",
    };
    return colors[id];
  }

  saveAllSettings() {
    console.log("Save all settings", this.channels());
  }
}
