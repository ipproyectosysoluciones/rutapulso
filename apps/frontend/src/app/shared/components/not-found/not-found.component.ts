import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";
import {
  LucideAngularModule,
  Home,
  Search,
  HelpCircle,
  RotateCcw,
} from "lucide-angular";

@Component({
  selector: "rtp-not-found",
  standalone: true,
  imports: [RouterLink, LucideAngularModule],
  template: `
    <div class="min-h-[60vh] flex items-center justify-center px-4">
      <div class="text-center max-w-md">
        <!-- Error code -->
        <div class="mb-6">
          <span
            class="font-display font-bold text-9xl lg:text-[12rem] text-navy-100 dark:text-navy-900"
            >404</span
          >
        </div>

        <!-- Icon -->
        <div class="mb-6">
          <lucide-icon
            [img]="SearchIcon"
            class="w-16 h-16 mx-auto text-navy-300 dark:text-navy-600"
          />
        </div>

        <!-- Title -->
        <h1
          class="text-2xl lg:text-3xl font-display font-bold text-navy-900 dark:text-white mb-3"
        >
          Página No Encontrada
        </h1>

        <!-- Description -->
        <p class="text-navy-600 dark:text-navy-300 mb-8 text-lg">
          Lo sentimos, la página que buscas no existe o ha sido movida. Verifica
          la URL o navega desde el menú principal.
        </p>

        <!-- Actions -->
        <div
          class="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <a
            routerLink="/dashboard"
            class="btn btn-primary btn-lg w-full sm:w-auto"
          >
            <lucide-icon [img]="HomeIcon" class="w-5 h-5" />
            Ir al Dashboard
          </a>
          <a
            routerLink="/fleet/vehicles"
            class="btn btn-secondary btn-lg w-full sm:w-auto"
          >
            <lucide-icon [img]="RotateCcwIcon" class="w-5 h-5" />
            Volver a Flota
          </a>
        </div>

        <!-- Help links -->
        <div class="mt-10 pt-6 border-t border-navy-200 dark:border-navy-800">
          <p class="text-sm text-navy-500 dark:text-navy-400 mb-3">
            ¿Necesitas ayuda?
          </p>
          <div class="flex flex-wrap items-center justify-center gap-4 text-sm">
            <a
              href="https://docs.rutapulso.com"
              target="_blank"
              rel="noopener noreferrer"
              class="flex items-center gap-1 text-info-600 dark:text-info-400 hover:text-info-700 dark:hover:text-info-300 transition-colors"
            >
              <lucide-icon [img]="HelpCircleIcon" class="w-4 h-4" />
              Documentación
            </a>
            <a
              href="mailto:soporte@rutapulso.com"
              class="flex items-center gap-1 text-info-600 dark:text-info-400 hover:text-info-700 dark:hover:text-info-300 transition-colors"
            >
              <lucide-icon [img]="HelpCircleIcon" class="w-4 h-4" />
              Contactar Soporte
            </a>
          </div>
        </div>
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
export class NotFoundComponent {
  readonly HomeIcon = Home;
  readonly SearchIcon = Search;
  readonly HelpCircleIcon = HelpCircle;
  readonly RotateCcwIcon = RotateCcw;
}
