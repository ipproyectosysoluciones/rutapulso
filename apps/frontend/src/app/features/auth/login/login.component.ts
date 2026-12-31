import {
  Component,
  signal,
  computed,
  effect,
  inject,
  PLATFORM_ID,
} from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import { Router, RouterLink } from "@angular/router";
import { firstValueFrom } from "rxjs";
import { environment } from "../../../../environments/environment";
import {
  LucideAngularModule,
  Truck,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  Mail,
  Lock,
  Smartphone,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { AuthService } from "../../../core/services/auth.service";
import { ToasterService } from "../../../shared/components/toaster/toaster.service";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";
import { CardComponent } from "../../../shared/components/ui/card/card.component";

@Component({
  selector: "rtp-login",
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
            Iniciar Sesión
          </h1>
          <p class="text-navy-600 dark:text-navy-400 mt-2">
            Accede a tu panel de gestión de flotas
          </p>
        </div>

        <!-- Login Card -->
        <rtp-card variant="elevated">
          <form
            [formGroup]="loginForm"
            (ngSubmit)="onSubmit()"
            class="space-y-5"
            novalidate
          >
            <!-- Email Field -->
            <rtp-input
              label="Correo Electrónico"
              placeholder="tu@empresa.com"
              type="email"
              [formControl]="loginForm.get('email')"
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
              [formControl]="loginForm.get('password')"
              [error]="passwordError()"
              [leadingIcon]="LockIcon"
              [trailingIcon]="showPassword() ? EyeOffIcon : EyeIcon"
              (trailingIconClick)="togglePassword()"
              autocomplete="current-password"
              required
            />

            <!-- Remember Me & Forgot Password -->
            <div class="flex items-center justify-between">
              <label class="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  formControlName="rememberMe"
                  class="w-4 h-4 rounded border-navy-300 text-amber-500 focus:ring-amber-500"
                />
                <span class="text-sm text-navy-700 dark:text-navy-300"
                  >Recordarme</span
                >
              </label>
              <a
                routerLink="/auth/forgot-password"
                class="text-sm text-info-600 dark:text-info-400 hover:text-info-700 dark:hover:text-info-300"
              >
                ¿Olvidaste tu contraseña?
              </a>
            </div>

            <!-- Submit Button -->
            <rtp-button
              type="submit"
              variant="primary"
              size="lg"
              [fullWidth]="true"
              [loading]="isLoading()"
              [disabled]="loginForm.invalid || isLoading()"
            >
              <lucide-icon
                [img]="Loader2Icon"
                class="w-5 h-5"
                *ngIf="isLoading()"
              />
              <span *ngIf="!isLoading()">Iniciar Sesión</span>
              <span *ngIf="isLoading()">Autenticando...</span>
            </rtp-button>

            <!-- Error Message -->
            <div
              *ngIf="authError()"
              class="p-3 rounded-lg bg-error-50 dark:bg-error-900/20 border border-error-200 dark:border-error-800 flex items-center gap-2 text-error-700 dark:text-error-400"
            >
              <lucide-icon
                [img]="AlertCircleIcon"
                class="w-5 h-5 flex-shrink-0"
              />
              <span class="text-sm">{{ authError() }}</span>
            </div>

            <!-- Divider -->
            <div class="relative my-6">
              <div class="absolute inset-0 flex items-center">
                <div
                  class="w-full border-t border-navy-200 dark:border-navy-700"
                ></div>
              </div>
              <div class="relative flex justify-center text-sm">
                <span
                  class="px-4 bg-white dark:bg-navy-800 text-navy-500 dark:text-navy-400"
                  >O continúa con</span
                >
              </div>
            </div>

            <!-- Social Login Buttons -->
            <div class="grid grid-cols-2 gap-3">
              <button
                type="button"
                class="btn btn-secondary btn-md w-full"
                (click)="loginWithGoogle()"
                [disabled]="isLoading()"
              >
                <svg class="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="currentColor"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                  />
                  <path
                    fill="currentColor"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                  />
                </svg>
                Google
              </button>
              <button
                type="button"
                class="btn btn-secondary btn-md w-full"
                (click)="loginWithMicrosoft()"
                [disabled]="isLoading()"
              >
                <svg class="w-5 h-5" viewBox="0 0 24 24">
                  <path
                    fill="currentColor"
                    d="M12.545,2.764c1.826-1.825,4.778-1.825,6.604,0c1.826,1.826,1.826,4.778,0,6.604l-6.604,6.604c-1.826,1.826-4.778,1.826-6.604,0c-1.826-1.826-1.826-4.778,0-6.604L12.545,2.764zM20.062,5.85c-.849-.85-2.165-.992-3.357-.495L6.815,18.964c-.849.849-.992,2.166-.495,3.357s2.166.992,3.357.495l9.89-9.89C21.055,8.015,20.912,6.7,20.062,5.85zM5.562,15.955l8.924-8.924c.849-.849,2.165-.992,3.357-.495c1.192.497,1.335,1.818.486,3.357l-8.924,8.924c-.849.849-2.165.992-3.357.495C3.396,17.774,3.254,16.453,5.562,15.955z"
                  />
                </svg>
                Microsoft
              </button>
            </div>
          </form>
        </rtp-card>

        <!-- Register Link -->
        <p class="mt-6 text-center text-navy-600 dark:text-navy-400">
          ¿No tienes cuenta?
          <a
            routerLink="/auth/register"
            class="font-medium text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300"
          >
            Regístrate
          </a>
        </p>

        <!-- Demo Credentials (Development only) -->
        <details *ngIf="isDevelopment()" class="mt-6">
          <summary
            class="cursor-pointer text-sm text-navy-500 dark:text-navy-400 hover:text-navy-700 dark:hover:text-navy-200"
          >
            Credenciales de prueba (desarrollo)
          </summary>
          <div
            class="mt-3 p-3 bg-navy-50 dark:bg-navy-900 rounded-lg text-sm font-mono text-navy-700 dark:text-navy-300 space-y-1"
          >
            <div>admin&#64;rutapulso.com / admin123</div>
            <div>demo&#64;rutapulso.com / demo123</div>
            <div>mechanic&#64;rutapulso.com / demo123</div>
          </div>
        </details>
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
export class LoginComponent {
  // Icons
  readonly TruckIcon = Truck;
  readonly MailIcon = Mail;
  readonly LockIcon = Lock;
  readonly EyeIcon = Eye;
  readonly EyeOffIcon = EyeOff;
  readonly Loader2Icon = Loader2;
  readonly AlertCircleIcon = AlertCircle;
  readonly SmartphoneIcon = Smartphone;

  // Services
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private authService = inject(AuthService);
  private toaster = inject(ToasterService);
  private platformId = inject(PLATFORM_ID);

  // State
  showPassword = signal(false);
  isLoading = signal(false);
  authError = signal<string | null>(null);
  isDevelopment = signal(false);

  // Form
  loginForm: FormGroup = this.fb.group({
    email: ["", [Validators.required, Validators.email]],
    password: ["", [Validators.required, Validators.minLength(6)]],
    rememberMe: [false],
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      this.isDevelopment.set(
        !window.location.hostname.includes("rutapulso.com"),
      );
    }
  }

  // Computed error messages
  emailError = computed(() => {
    const control = this.loginForm.get("email");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "El correo es obligatorio";
      if (control.errors["email"]) return "Formato de correo inválido";
    }
    return null;
  });

  passwordError = computed(() => {
    const control = this.loginForm.get("password");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "La contraseña es obligatoria";
      if (control.errors["minlength"]) return "Mínimo 6 caracteres";
    }
    return null;
  });

  togglePassword() {
    this.showPassword.update((v) => !v);
  }

  async onSubmit() {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.isLoading.set(true);
    this.authError.set(null);

    try {
      const { email, password, rememberMe } = this.loginForm.value;
      await firstValueFrom(
        this.authService.login({ email, password, rememberMe }),
      );
      this.toaster.success("Bienvenido", "Has iniciado sesión correctamente");
    } catch (error: any) {
      this.authError.set(
        error.error?.message ||
          "Credenciales inválidas. Verifica tu correo y contraseña.",
      );
      this.toaster.error("Error de autenticación", this.authError()!);
    } finally {
      this.isLoading.set(false);
    }
  }

  loginWithGoogle() {
    // Redirect to Google OAuth
    window.location.href = `${environment.apiUrl}/auth/google`;
  }

  loginWithMicrosoft() {
    // Redirect to Microsoft OAuth
    window.location.href = `${environment.apiUrl}/auth/microsoft`;
  }
}
