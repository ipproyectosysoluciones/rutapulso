import { Component, signal, computed, inject } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";
import {
  LucideAngularModule,
  Truck,
  Loader2,
  AlertCircle,
  Mail,
  Lock,
  User,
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
  selector: "rtp-register",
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
            Crear Cuenta
          </h1>
          <p class="text-navy-600 dark:text-navy-400 mt-2">
            Regístrate para gestionar tu flota
          </p>
        </div>

        <!-- Register Card -->
        <rtp-card variant="elevated">
          <form
            [formGroup]="registerForm"
            (ngSubmit)="onSubmit()"
            class="space-y-5"
            novalidate
          >
            <!-- First Name -->
            <rtp-input
              label="Nombre"
              placeholder="Juan"
              [formControl]="registerForm.get('firstName')"
              [error]="firstNameError()"
              [leadingIcon]="UserIcon"
              autocomplete="given-name"
              required
            />

            <!-- Last Name -->
            <rtp-input
              label="Apellidos"
              placeholder="Pérez García"
              [formControl]="registerForm.get('lastName')"
              [error]="lastNameError()"
              [leadingIcon]="UserIcon"
              autocomplete="family-name"
              required
            />

            <!-- Email Field -->
            <rtp-input
              label="Correo Electrónico"
              placeholder="tu@empresa.com"
              type="email"
              [formControl]="registerForm.get('email')"
              [error]="emailError()"
              [leadingIcon]="MailIcon"
              autocomplete="email"
              required
            />

            <!-- Password Field -->
            <rtp-input
              label="Contraseña"
              placeholder="••••••••"
              [type]="showPassword() ? 'text' : 'password'"
              [formControl]="registerForm.get('password')"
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
              [formControl]="registerForm.get('confirmPassword')"
              [error]="confirmPasswordError()"
              [leadingIcon]="LockIcon"
              [trailingIcon]="showConfirmPassword() ? EyeOffIcon : EyeIcon"
              (trailingIconClick)="toggleConfirmPassword()"
              autocomplete="new-password"
              required
            />

            <!-- Terms & Conditions -->
            <div class="flex items-start gap-2">
              <input
                type="checkbox"
                formControlName="acceptTerms"
                id="acceptTerms"
                class="mt-1 w-4 h-4 rounded border-navy-300 text-amber-500 focus:ring-amber-500"
                required
              />
              <label
                for="acceptTerms"
                class="text-sm text-navy-600 dark:text-navy-400"
              >
                Acepto los
                <a
                  routerLink="/legal/terms"
                  class="text-amber-600 dark:text-amber-400 hover:underline"
                  >Términos y Condiciones</a
                >
                y la
                <a
                  routerLink="/legal/privacy"
                  class="text-amber-600 dark:text-amber-400 hover:underline"
                  >Política de Privacidad</a
                >
              </label>
            </div>

            <!-- Submit Button -->
            <rtp-button
              type="submit"
              variant="primary"
              size="lg"
              [fullWidth]="true"
              [loading]="isLoading()"
              [disabled]="registerForm.invalid || isLoading()"
            >
              <lucide-icon
                [img]="Loader2Icon"
                class="w-5 h-5"
                *ngIf="isLoading()"
              />
              <span *ngIf="!isLoading()">Crear cuenta</span>
              <span *ngIf="isLoading()">Creando...</span>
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

          <!-- Login Link -->
          <p class="mt-6 text-center text-navy-600 dark:text-navy-400">
            ¿Ya tienes cuenta?&nbsp;
            <a
              routerLink="/auth/login"
              class="font-medium text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300"
            >
              Iniciar sesión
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
export class RegisterComponent {
  readonly TruckIcon = Truck;
  readonly MailIcon = Mail;
  readonly LockIcon = Lock;
  readonly UserIcon = User;
  readonly EyeIcon = Eye;
  readonly EyeOffIcon = EyeOff;
  readonly Loader2Icon = Loader2;
  readonly AlertCircleIcon = AlertCircle;
  readonly CheckCircleIcon = CheckCircle2;
  readonly ArrowLeftIcon = ArrowLeft;

  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toaster = inject(ToasterService);

  isLoading = signal(false);
  authError = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  showPassword = signal(false);
  showConfirmPassword = signal(false);

  registerForm: FormGroup = this.fb.group(
    {
      firstName: ["", [Validators.required, Validators.minLength(2)]],
      lastName: ["", [Validators.required, Validators.minLength(2)]],
      email: ["", [Validators.required, Validators.email]],
      password: ["", [Validators.required, Validators.minLength(8)]],
      confirmPassword: ["", [Validators.required]],
      acceptTerms: [false, [Validators.requiredTrue]],
    },
    { validators: this.passwordsMatch },
  );

  passwordsMatch(form: FormGroup) {
    const password = form.get("password")?.value;
    const confirmPassword = form.get("confirmPassword")?.value;
    return password === confirmPassword ? null : { passwordMismatch: true };
  }

  firstNameError = computed(() => {
    const control = this.registerForm.get("firstName");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "El nombre es obligatorio";
      if (control.errors["minlength"]) return "Mínimo 2 caracteres";
    }
    return null;
  });

  lastNameError = computed(() => {
    const control = this.registerForm.get("lastName");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "Los apellidos son obligatorios";
      if (control.errors["minlength"]) return "Mínimo 2 caracteres";
    }
    return null;
  });

  emailError = computed(() => {
    const control = this.registerForm.get("email");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "El correo es obligatorio";
      if (control.errors["email"]) return "Formato de correo inválido";
    }
    return null;
  });

  passwordError = computed(() => {
    const control = this.registerForm.get("password");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "La contraseña es obligatoria";
      if (control.errors["minlength"]) return "Mínimo 8 caracteres";
    }
    return null;
  });

  confirmPasswordError = computed(() => {
    const control = this.registerForm.get("confirmPassword");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "Confirma tu contraseña";
    }
    if (
      this.registerForm.errors?.["passwordMismatch"] &&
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
    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.authError.set(null);
    this.successMessage.set(null);

    try {
      const { firstName, lastName, email, password, acceptTerms } =
        this.registerForm.value;
      await firstValueFrom(
        this.authService.register({
          firstName,
          lastName,
          email,
          password,
          acceptTerms,
        }),
      );
      this.successMessage.set(
        "Cuenta creada correctamente. Redirigiendo al inicio de sesión...",
      );
      this.toaster.success("¡Bienvenido!", "Tu cuenta ha sido creada");

      setTimeout(() => {
        this.router.navigate(["/auth/login"]);
      }, 2000);
    } catch (error: any) {
      this.authError.set(
        error.error?.message || "Error al crear la cuenta. Inténtalo de nuevo.",
      );
      this.toaster.error("Error de registro", this.authError()!);
    } finally {
      this.isLoading.set(false);
    }
  }
}
