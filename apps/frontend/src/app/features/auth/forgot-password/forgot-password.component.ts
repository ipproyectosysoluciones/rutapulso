import { Component, signal, computed, inject } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import {
  LucideAngularModule,
  Mail,
  Loader2,
  AlertCircle,
  Truck,
  ArrowLeft,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { AuthService } from "../../../core/services/auth.service";
import { ToasterService } from "../../../shared/components/toaster/toaster.service";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";
import { CardComponent } from "../../../shared/components/ui/card/card.component";

@Component({
  selector: "rtp-forgot-password",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    RouterLink,
    LucideAngularModule,
    ButtonComponent,
    InputComponent,
    CardComponent,
  ],
  template: `
    <div
      class="min-h-screen flex items-center justify-center bg-navy-50 dark:bg-navy-950 px-4 py-12"
    >
      <div class="w-full max-w-md">
        <!-- Logo -->
        <div class="text-center mb-10">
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
          <h1
            class="font-display font-bold text-2xl text-navy-950 dark:text-white"
          >
            Recuperar Contraseña
          </h1>
          <p class="text-navy-600 dark:text-navy-400 mt-2">
            Te enviaremos un enlace para restablecer tu contraseña
          </p>
        </div>

        <!-- Forgot Password Card -->
        <rtp-card variant="elevated">
          <form
            [formGroup]="forgotForm"
            (ngSubmit)="onSubmit()"
            class="space-y-5"
            novalidate
          >
            <!-- Email Field -->
            <rtp-input
              label="Correo Electrónico"
              placeholder="tu@empresa.com"
              type="email"
              [formControl]="forgotForm.get('email')"
              [error]="emailError()"
              [leadingIcon]="MailIcon"
              autocomplete="email"
              required
            />

            <!-- Submit Button -->
            <rtp-button
              type="submit"
              variant="primary"
              size="lg"
              [fullWidth]="true"
              [loading]="isLoading()"
              [disabled]="forgotForm.invalid || isLoading()"
            >
              <lucide-icon
                [img]="Loader2Icon"
                class="w-5 h-5"
                *ngIf="isLoading()"
              />
              <span *ngIf="!isLoading()">Enviar enlace de recuperación</span>
              <span *ngIf="isLoading()">Enviando...</span>
            </rtp-button>

            <!-- Error Message -->
            @if (authError()) {
              <div
                class="p-3 rounded-lg bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 flex items-center gap-2 text-error-700 dark:text-error-400"
              >
                <lucide-icon
                  [img]="AlertCircleIcon"
                  class="w-5 h-5 flex-shrink-0"
                />
                <span class="text-sm">{{ authError() }}</span>
              </div>
            }

            <!-- Success Message -->
            @if (successMessage()) {
              <div
                class="p-3 rounded-lg bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-800 flex items-center gap-2 text-success-700 dark:text-success-400"
              >
                <lucide-icon
                  [img]="CheckCircleIcon"
                  class="w-5 h-5 flex-shrink-0"
                />
                <span class="text-sm">{{ successMessage() }}</span>
              </div>
            }
          </form>

          <!-- Back to Login -->
          <p class="mt-6 text-center text-navy-600 dark:text-navy-400">
            <a
              routerLink="/auth/login"
              class="font-medium text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 flex items-center justify-center gap-1"
            >
              <lucide-icon [img]="ArrowLeftIcon" class="w-4 h-4" />
              Volver al inicio de sesión
            </a>
          </p>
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
export class ForgotPasswordComponent {
  readonly TruckIcon = Truck;
  readonly MailIcon = Mail;
  readonly Loader2Icon = Loader2;
  readonly AlertCircleIcon = AlertCircle;
  readonly ArrowLeftIcon = ArrowLeft;
  readonly CheckCircleIcon = Loader2; // placeholder

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toaster = inject(ToasterService);

  isLoading = signal(false);
  authError = signal<string | null>(null);
  successMessage = signal<string | null>(null);

  forgotForm: FormGroup = this.fb.group({
    email: ["", [Validators.required, Validators.email]],
  });

  emailError = computed(() => {
    const control = this.forgotForm.get("email");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "El correo es obligatorio";
      if (control.errors["email"]) return "Formato de correo inválido";
    }
    return null;
  });

  async onSubmit() {
    if (this.forgotForm.invalid) {
      this.forgotForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.authError.set(null);
    this.successMessage.set(null);

    try {
      const { email } = this.forgotForm.value;
      await this.authService.forgotPassword(email).toPromise();
      this.successMessage.set(
        "Si el correo existe, recibirás un enlace de recuperación en unos minutos.",
      );
      this.toaster.success("Correo enviado", "Revisa tu bandeja de entrada");
    } catch (error: any) {
      // Don't reveal if email exists or not for security
      this.successMessage.set(
        "Si el correo existe, recibirás un enlace de recuperación en unos minutos.",
      );
      this.toaster.success("Correo enviado", "Revisa tu bandeja de entrada");
    } finally {
      this.isLoading.set(false);
    }
  }
}
