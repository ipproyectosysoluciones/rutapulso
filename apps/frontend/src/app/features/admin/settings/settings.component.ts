import { Component, inject } from "@angular/core";
import { LucideAngularModule, Settings, Truck } from "lucide-angular";
import { CommonModule } from "@angular/common";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";

@Component({
  selector: "rtp-admin-settings",
  exportAs: "rtpAdminSettings",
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
              Configuración de Administración
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona la configuración global de la plataforma
            </p>
          </div>
        </div>
      </div>

      <rtp-card variant="outlined">
        <div class="p-6">
          <div class="flex items-center gap-3 mb-6">
            <lucide-icon [img]="SettingsIcon" class="w-6 h-6 text-amber-500" />
            <h2
              class="font-display font-semibold text-lg text-navy-950 dark:text-white"
            >
              Próximamente
            </h2>
          </div>
          <p class="text-navy-600 dark:text-navy-400">
            Esta sección estará disponible próximamente. Aquí podrás configurar:
          </p>
          <ul
            class="mt-4 space-y-2 text-navy-600 dark:text-navy-400 list-disc list-inside"
          >
            <li>Configuración de la organización y tenant</li>
            <li>Roles y permisos personalizados</li>
            <li>Integraciones externas (APIs, webhooks)</li>
            <li>Configuración de notificaciones globales</li>
            <li>Políticas de seguridad y compliance</li>
            <li>Configuración de facturación y suscripción</li>
          </ul>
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
export class SettingsComponent {
  readonly TruckIcon = Truck;
  readonly SettingsIcon = Settings;
}
