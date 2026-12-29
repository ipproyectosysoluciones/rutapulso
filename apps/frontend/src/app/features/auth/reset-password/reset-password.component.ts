import { Component, signal, computed, inject, OnInit } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import { Router, RouterLink, ActivatedRoute } from "@angular/router";
import {
  LucideAngularModule,
  Lock,
  Loader2,
  AlertCircle,
  Truck,
  Eye,
  EyeOff,
  CheckCircle2,
  ArrowLeft,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { AuthService } from "../../../core/services/auth.service";
import { ToasterService } from "../../../shared/components/toaster/toaster.service";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";
import { CardComponent } from "../../../shared/components/ui/card/card.component";

@Component({
  selector: "rtp-reset-password",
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
            Restablecer Contraseña
          </h1>
          <p class="text-navy-600 dark:text-navy-400 mt-2">
            Introduce tu nueva contraseña
          </p>
        </div>

        <!-- Reset Password Card -->
        <rtp-card variant="elevated">
          <form
            [formGroup]="resetForm"
            (ngSubmit)="onSubmit()"
            class="space-y-5"
            novalidate
          >
            <!-- Password Field -->
            <rtp-input
              label="Nueva Contraseña"
              placeholder="••••••••"
              [type]="showPassword() ? 'text' : 'password'"
              [formControl]="resetForm.get('password')"
              [error]="passwordError()"
              [leadingIcon]="LockIcon"
              [trailingIcon]="showPassword() ? EyeOffIcon : EyeIcon"
              (trailingIconClick)="togglePassword()"
              autocomplete="new-password"
              required
            />

            <!-- Confirm Password Field -->
            <rtp-input
              label="Confirmar Contraseña"
              placeholder="••••••••"
              [type]="showConfirmPassword() ? 'text' : 'password'"
              [formControl]="resetForm.get('confirmPassword')"
              [error]="confirmPasswordError()"
              [leadingIcon]="LockIcon"
              [trailingIcon]="showConfirmPassword() ? EyeOffIcon : EyeIcon"
              (trailingIconClick)="toggleConfirmPassword()"
              autocomplete="new-password"
              required
            />

            <!-- Submit Button -->
            <rtp-button
              type="submit"
              variant="primary"
              size="lg"
              [fullWidth]="true"
              [loading]="isLoading()"
              [disabled]="resetForm.invalid || isLoading()"
            >
              <lucide-icon
                [img]="Loader2Icon"
                class="w-5 h-5"
                *ngIf="isLoading()"
              />
              <span *ngIf="!isLoading()">Restablecer contraseña</span>
              <span *ngIf="isLoading()">Restableciendo...</span>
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
            @if (success()) {
              <div
                class="p-3 rounded-lg bg-success-50 dark:bg-success-900/20 border border-success-200 dark:border-success-800 flex items-center gap-2 text-success-700 dark:text-success-400"
              >
                <lucide-icon
                  [img]="CheckCircleIcon"
                  class="w-5 h-5 flex-shrink-0"
                />
                <span class="text-sm"
                  >Contraseña restablecida correctamente. Redirigiendo al inicio
                  de sesión...</span
                >
              </div>
            }
          </form>

          <!-- Back to Login -->
          @if (!success()) {
            <p class="mt-6 text-center text-navy-600 dark:text-navy-400">
              <a
                routerLink="/auth/login"
                class="font-medium text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 flex items-center justify-center gap-1"
              >
                <lucide-icon [img]="ArrowLeftIcon" class="w-4 h-4" />
                Volver al inicio de sesión
              </a>
            </p>
          }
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
export class ResetPasswordComponent implements OnInit {
  readonly TruckIcon = Truck;
  readonly LockIcon = Lock;
  readonly Loader2Icon = Loader2;
  readonly AlertCircleIcon = AlertCircle;
  readonly EyeIcon = Eye;
  readonly EyeOffIcon = EyeOff;
  readonly CheckCircleIcon = CheckCircle2;
  readonly ArrowLeftIcon = ArrowLeft;

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private authService = inject(AuthService);
  private toaster = inject(ToasterService);

  isLoading = signal(false);
  authError = signal<string | null>(null);
  success = signal(false);
  showPassword = signal(false);
  showConfirmPassword = signal(false);

  token = "";

  resetForm: FormGroup = this.fb.group(
    {
      password: ["", [Validators.required, Validators.minLength(8)]],
      confirmPassword: ["", [Validators.required]],
    },
    { validators: this.passwordsMatch },
  );

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get("token") || "";
    if (!this.token) {
      this.authError.set("Token de restablecimiento inválido o faltante");
    }
  }

  passwordsMatch(form: FormGroup) {
    const password = form.get("password")?.value;
    const confirmPassword = form.get("confirmPassword")?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  passwordError = computed(() => {
    const control = this.resetForm.get("password");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "La contraseña es obligatoria";
      if (control.errors["minlength"]) return "Mínimo 8 caracteres";
    }
    return null;
  });

  confirmPasswordError = computed(() => {
    const control = this.resetForm.get("confirmPassword");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "Confirma tu contraseña";
    }
    if (
      this.resetForm.errors?.["passwordMismatch"] &&
      (control?.touched || control?.dirty)
    ) {
      return "Las contraseñas no coinciden";
    }
    return null;
  });

  togglePassword() {
    this.showPassword.update((v) => !v);
  }

  toggleConfirmPassword() {
    this.showConfirmPassword.update((v) => !v);
  }

  async onSubmit() {
    if (this.resetForm.invalid || !this.token) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.authError.set(null);

    try {
      const { password, confirmPassword } = this.resetForm.value;
      await this.authService
        .resetPassword({ token: this.token, password, confirmPassword })
        .toPromise();
      this.success.set(true);
      this.toaster.success("Éxito", "Contraseña restablecida correctamente");

      // Redirect to login after 3 seconds
      setTimeout(() => {
        this.router.navigate(["/auth/login"]);
      }, 3000);
    } catch (error: any) {
      this.authError.set(
        error.error?.message ||
          "Token inválido o expirado. Solicita un nuevo enlace.",
      );
      this.toaster.error("Error", this.authError()!);
    } finally {
      this.isLoading.set(false);
    }
  }
}
