import { Component, inject, OnInit, signal } from "@angular/core";
import { ActivatedRoute, Router } from "@angular/router";
import { AuthService } from "../../../core/services/auth.service";
import {
  LucideAngularModule,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Truck,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";

@Component({
  selector: "rtp-auth-callback",
  standalone: true,
  imports: [CommonModule, LucideAngularModule, CardComponent, ButtonComponent],
  template: `
    <div
      class="min-h-screen flex items-center justify-center bg-navy-50 dark:bg-navy-950 px-4"
    >
      <div class="w-full max-w-md text-center">
        <!-- Logo -->
        <div class="mb-8">
          <a
            routerLink="/"
            class="inline-flex items-center justify-center gap-3 mb-6"
          >
            <div
              class="w-14 h-14 rounded-xl bg-amber-500 flex items-center justify-center"
            >
              <lucide-icon [img]="TruckIcon" class="w-8 h-8 text-navy-950" />
            </div>
            <span
              class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >RUTAPULSO</span
            >
          </a>
        </div>

        <!-- Status Card -->
        <rtp-card variant="elevated">
          <div class="space-y-6">
            <!-- Loading State -->
            @if (status() === "loading") {
              <div class="py-12">
                <lucide-icon
                  [img]="Loader2Icon"
                  class="w-12 h-12 mx-auto text-amber-500 animate-spin"
                />
                <h2
                  class="mt-4 font-display font-semibold text-navy-900 dark:text-white"
                >
                  Autenticando...
                </h2>
                <p class="text-navy-600 dark:text-navy-400 mt-2">
                  Redirigiendo a tu panel de control
                </p>
              </div>
            }

            <!-- Success State -->
            @if (status() === "success") {
              <div class="py-12">
                <lucide-icon
                  [img]="CheckCircle2Icon"
                  class="w-12 h-12 mx-auto text-success-500"
                />
                <h2
                  class="mt-4 font-display font-semibold text-navy-900 dark:text-white"
                >
                  ¡Autenticación Exitosa!
                </h2>
                <p class="text-navy-600 dark:text-navy-400 mt-2">
                  Redirigiendo al dashboard...
                </p>
              </div>
            }

            <!-- Error State -->
            @if (status() === "error") {
              <div class="py-12">
                <lucide-icon
                  [img]="AlertCircleIcon"
                  class="w-12 h-12 mx-auto text-error-500"
                />
                <h2
                  class="mt-4 font-display font-semibold text-navy-900 dark:text-white"
                >
                  Error de Autenticación
                </h2>
                <p class="text-navy-600 dark:text-navy-400 mt-2">
                  {{ errorMessage() }}
                </p>
                <div class="mt-6 flex gap-3 justify-center">
                  <rtp-button variant="primary" (clicked)="retry()"
                    >Reintentar</rtp-button
                  >
                  <rtp-button variant="secondary" routerLink="/auth/login"
                    >Ir al Login</rtp-button
                  >
                </div>
              </div>
            }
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
export class CallbackComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private authService = inject(AuthService);

  readonly TruckIcon = Truck;
  readonly Loader2Icon = Loader2;
  readonly CheckCircle2Icon = CheckCircle2;
  readonly AlertCircleIcon = AlertCircle;

  status = signal<"loading" | "success" | "error">("loading");
  errorMessage = signal("");

  ngOnInit() {
    this.handleCallback();
  }

  private async handleCallback() {
    // Get tokens from URL fragment (implicit flow) or query params (auth code flow)
    const fragment = this.parseFragment();
    const queryParams = this.route.snapshot.queryParams;

    try {
      if (fragment["access_token"] || queryParams["code"]) {
        // Exchange code for tokens or use fragment tokens
        if (queryParams["code"]) {
          await this.exchangeCodeForTokens(queryParams["code"]);
        } else if (fragment["access_token"]) {
          this.processTokens(fragment);
        }
        this.status.set("success");
        setTimeout(() => this.router.navigate(["/dashboard"]), 1500);
      } else if (queryParams["error"]) {
        throw new Error(
          queryParams["error_description"] || queryParams["error"],
        );
      } else {
        // Try to get session from Keycloak
        await this.checkExistingSession();
      }
    } catch (error: any) {
      this.status.set("error");
      this.errorMessage.set(
        error.message || "Error desconocido durante la autenticación",
      );
    }
  }

  private parseFragment(): Record<string, string> {
    if (typeof window === "undefined") return {};
    const fragment = window.location.hash.substring(1);
    const params = new URLSearchParams(fragment);
    const result: Record<string, string> = {};
    params.forEach((value, key) => (result[key] = value));
    return result;
  }

  private async exchangeCodeForTokens(code: string) {
    // This would call the backend to exchange the auth code for tokens
    // For now, we'll simulate success
    console.log("Exchanging code for tokens:", code);
  }

  private processTokens(tokens: Record<string, string>) {
    // Process tokens from fragment
    console.log("Processing tokens:", tokens);
  }

  private async checkExistingSession() {
    // Check if user has valid session
    // For now, redirect to login
    this.status.set("error");
    this.errorMessage.set(
      "No se encontró una sesión válida. Por favor, inicia sesión nuevamente.",
    );
  }

  retry() {
    this.status.set("loading");
    this.errorMessage.set("");
    this.handleCallback();
  }
}
