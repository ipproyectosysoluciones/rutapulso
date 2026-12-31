import { Component, inject, OnInit } from "@angular/core";
import {
  LucideAngularModule,
  User,
  Truck,
  Settings,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Clock,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { AuthService } from "../../core/services/auth.service";
import { CardComponent } from "../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../shared/components/ui/button/button.component";

@Component({
  selector: "rtp-profile",
  standalone: true,
  imports: [CommonModule, LucideAngularModule, CardComponent, ButtonComponent],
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
              Mi Perfil
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Información de tu cuenta y preferencias
            </p>
          </div>
        </div>
        <a routerLink="/settings" class="btn btn-secondary">
          <lucide-icon [img]="SettingsIcon" class="w-4 h-4" />
          Configuración completa
        </a>
      </div>

      <!-- Profile Header Card -->
      <rtp-card variant="elevated" class="mb-6">
        <div class="p-6">
          <div class="flex items-center gap-6">
            <div
              class="w-24 h-24 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center flex-shrink-0"
            >
              <lucide-icon
                [img]="UserIcon"
                class="w-12 h-12 text-amber-600 dark:text-amber-400"
              />
            </div>
            <div class="flex-1">
              <h2
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ user()?.firstName }} {{ user()?.lastName }}
              </h2>
              <p class="text-navy-600 dark:text-navy-400">
                {{ user()?.email }}
              </p>
              <div class="mt-2 flex flex-wrap gap-2">
                <span class="badge badge-success badge-dot">{{
                  roleLabel()
                }}</span>
                <span class="badge badge-neutral">{{ tenantLabel() }}</span>
              </div>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Profile Details -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <rtp-card variant="outlined">
          <div class="p-6">
            <h3
              class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-4 flex items-center gap-2"
            >
              <lucide-icon [img]="MailIcon" class="w-5 h-5 text-amber-500" />
              Contacto
            </h3>
            <dl class="space-y-3">
              <div class="flex justify-between">
                <dt class="text-navy-500 dark:text-navy-400">Correo</dt>
                <dd class="font-medium text-navy-900 dark:text-white">
                  {{ user()?.email }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-navy-500 dark:text-navy-400">Teléfono</dt>
                <dd class="font-medium text-navy-900 dark:text-white">
                  {{ user()?.phone || "No especificado" }}
                </dd>
              </div>
            </dl>
          </div>
        </rtp-card>

        <rtp-card variant="outlined">
          <div class="p-6">
            <h3
              class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-4 flex items-center gap-2"
            >
              <lucide-icon [img]="UserIcon" class="w-5 h-5 text-amber-500" />
              Información Personal
            </h3>
            <dl class="space-y-3">
              <div class="flex justify-between">
                <dt class="text-navy-500 dark:text-navy-400">Nombre</dt>
                <dd class="font-medium text-navy-900 dark:text-white">
                  {{ user()?.firstName }} {{ user()?.lastName }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-navy-500 dark:text-navy-400">Rol</dt>
                <dd class="font-medium text-navy-900 dark:text-white">
                  {{ roleLabel() }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-navy-500 dark:text-navy-400">Tenant</dt>
                <dd class="font-medium text-navy-900 dark:text-white">
                  {{ tenantLabel() }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-navy-500 dark:text-navy-400">Último acceso</dt>
                <dd class="font-medium text-navy-900 dark:text-white">
                  {{ formatDate(user()?.lastLoginAt) }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-navy-500 dark:text-navy-400">Cuenta creada</dt>
                <dd class="font-medium text-navy-900 dark:text-white">
                  {{ formatDate(user()?.createdAt) }}
                </dd>
              </div>
            </dl>
          </div>
        </rtp-card>

        <rtp-card variant="outlined">
          <div class="p-6">
            <h3
              class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-4 flex items-center gap-2"
            >
              <lucide-icon [img]="ShieldIcon" class="w-5 h-5 text-amber-500" />
              Permisos
            </h3>
            <div class="flex flex-wrap gap-2">
              @for (perm of permissions(); track perm) {
                <span class="badge badge-info">{{ perm }}</span>
              } @empty {
                <span class="text-navy-500 dark:text-navy-400 text-sm"
                  >Sin permisos asignados</span
                >
              }
            </div>
          </div>
        </rtp-card>

        <rtp-card variant="outlined">
          <div class="p-6">
            <h3
              class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-4 flex items-center gap-2"
            >
              <lucide-icon [img]="GlobeIcon" class="w-5 h-5 text-amber-500" />
              Preferencias
            </h3>
            <dl class="space-y-3">
              <div class="flex justify-between">
                <dt class="text-navy-500 dark:text-navy-400">Idioma</dt>
                <dd class="font-medium text-navy-900 dark:text-white">
                  {{ user()?.locale || "es" }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-navy-500 dark:text-navy-400">Zona horaria</dt>
                <dd class="font-medium text-navy-900 dark:text-white">
                  {{ user()?.timezone || "Europe/Madrid" }}
                </dd>
              </div>
            </dl>
          </div>
        </rtp-card>
      </div>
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
export class ProfileComponent implements OnInit {
  readonly TruckIcon = Truck;
  readonly UserIcon = User;
  readonly SettingsIcon = Settings;
  readonly MailIcon = Mail;
  readonly PhoneIcon = Phone;
  readonly CalendarIcon = Calendar;
  readonly MapPinIcon = MapPin;
  readonly ClockIcon = Clock;
  readonly ShieldIcon = Settings; // placeholder
  readonly GlobeIcon = Settings; // placeholder

  private authService = inject(AuthService);

  user = this.authService.currentUser;
  permissions = this.authService.permissions;

  ngOnInit() {}

  roleLabel(): string {
    const role = this.user()?.role;
    const labels: Record<string, string> = {
      SUPER_ADMIN: "Super Administrador",
      ADMIN: "Administrador",
      FLEET_MANAGER: "Gestor de Flota",
      OPERATIONS: "Operaciones",
      MAINTENANCE_MANAGER: "Gestor de Mantenimiento",
      MECHANIC: "Mecánico",
      DRIVER: "Conductor",
      CRM_MANAGER: "Gestor CRM",
      SALES: "Ventas",
      ACCOUNTANT: "Contador",
      FINANCE_MANAGER: "Gestor Financiero",
      INVENTORY_MANAGER: "Gestor de Inventario",
      COMMUNICATIONS_MANAGER: "Gestor de Comunicaciones",
      AUTOMATION_MANAGER: "Gestor de Automatización",
      VIEWER: "Visualizador",
    };
    return labels[role || ""] || role || "Desconocido";
  }

  tenantLabel(): string {
    return this.user()?.tenantId || "default";
  }

  formatDate(dateStr?: string): string {
    if (!dateStr) return "Nunca";
    try {
      return new Date(dateStr).toLocaleDateString("es-ES", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  }
}
