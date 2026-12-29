import { Component, signal, computed, inject, OnInit } from "@angular/core";
import {
  FormBuilder,
  FormGroup,
  Validators,
  ReactiveFormsModule,
} from "@angular/forms";
import { firstValueFrom } from "rxjs";
import {
  LucideAngularModule,
  User,
  Settings,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Truck,
  Bell,
  Shield,
  Palette,
  Globe,
  Key,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { AuthService } from "../../core/services/auth.service";
import { ToasterService } from "../../shared/components/toaster/toaster.service";
import { ButtonComponent } from "../../shared/components/ui/button/button.component";
import { InputComponent } from "../../shared/components/ui/input/input.component";
import { CardComponent } from "../../shared/components/ui/card/card.component";

type SettingsTab =
  "profile" | "notifications" | "security" | "appearance" | "preferences";

@Component({
  selector: "rtp-settings",
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    LucideAngularModule,
    ButtonComponent,
    InputComponent,
    CardComponent,
  ],
  template: `
    <div class="min-h-screen bg-navy-50 dark:bg-navy-950">
      <!-- Header -->
      <header
        class="bg-white dark:bg-navy-900 border-b border-navy-200 dark:border-navy-700"
      >
        <div class="container mx-auto px-4 py-6">
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-4">
              <a routerLink="/dashboard" class="flex items-center gap-3">
                <div
                  class="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center"
                >
                  <lucide-icon
                    [img]="TruckIcon"
                    class="w-6 h-6 text-navy-950"
                  />
                </div>
                <span
                  class="font-display font-bold text-xl text-navy-950 dark:text-white"
                  >RUTAPULSO</span
                >
              </a>
              <h1
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                Configuración
              </h1>
            </div>
            <a routerLink="/dashboard" class="btn btn-ghost btn-sm">
              <lucide-icon [img]="ArrowLeftIcon" class="w-4 h-4" />
              Volver
            </a>
          </div>
        </div>
      </header>

      <!-- Content -->
      <main class="container mx-auto px-4 py-8">
        <div class="flex gap-8">
          <!-- Sidebar -->
          <aside class="w-64 flex-shrink-0 hidden lg:block">
            <nav class="space-y-1">
              @for (tab of tabs; track tab.id) {
                <button
                  type="button"
                  class="w-full text-left px-4 py-3 rounded-lg transition-all duration-fast flex items-center gap-3
                    {{
                    activeTab() === tab.id
                      ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300'
                      : 'text-navy-600 dark:text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800'
                  }}"
                  (click)="setActiveTab(tab.id)"
                >
                  <lucide-icon [img]="tab.icon" class="w-5 h-5" />
                  <span class="font-medium">{{ tab.label }}</span>
                </button>
              }
            </nav>
          </aside>

          <!-- Tab Content -->
          <div class="flex-1 max-w-3xl">
            <!-- Profile Tab -->
            @if (activeTab() === "profile") {
              <rtp-card variant="outlined">
                <div class="p-6">
                  <div class="flex items-center gap-4 mb-6">
                    <div
                      class="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                    >
                      <lucide-icon
                        [img]="UserIcon"
                        class="w-8 h-8 text-amber-600 dark:text-amber-400"
                      />
                    </div>
                    <div>
                      <h2
                        class="font-display font-bold text-lg text-navy-950 dark:text-white"
                      >
                        Perfil
                      </h2>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        Información personal y de contacto
                      </p>
                    </div>
                  </div>

                  <form
                    [formGroup]="profileForm"
                    (ngSubmit)="saveProfile()"
                    class="space-y-4"
                  >
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <rtp-input
                        label="Nombre"
                        placeholder="Juan"
                        [formControl]="profileForm.get('firstName')"
                        [error]="firstNameError()"
                        [leadingIcon]="UserIcon"
                      />
                      <rtp-input
                        label="Apellidos"
                        placeholder="Pérez García"
                        [formControl]="profileForm.get('lastName')"
                        [error]="lastNameError()"
                        [leadingIcon]="UserIcon"
                      />
                    </div>
                    <rtp-input
                      label="Correo Electrónico"
                      placeholder="juan@empresa.com"
                      type="email"
                      [formControl]="profileForm.get('email')"
                      [error]="emailError()"
                      [leadingIcon]="MailIcon"
                      [disabled]="true"
                    />
                    <rtp-input
                      label="Teléfono"
                      placeholder="+34 600 000 000"
                      type="tel"
                      [formControl]="profileForm.get('phone')"
                      [leadingIcon]="PhoneIcon"
                    />
                    <rtp-input
                      label="Empresa"
                      placeholder="Mi Empresa S.L."
                      [formControl]="profileForm.get('company')"
                      [leadingIcon]="BuildingIcon"
                    />

                    <div class="flex justify-end gap-3 pt-4">
                      <rtp-button
                        type="button"
                        variant="secondary"
                        (click)="resetProfile()"
                        >Cancelar</rtp-button
                      >
                      <rtp-button
                        type="submit"
                        variant="primary"
                        [loading]="isSavingProfile()"
                        [disabled]="profileForm.invalid || profileForm.pristine"
                      >
                        <lucide-icon
                          [img]="Loader2Icon"
                          class="w-4 h-4"
                          *ngIf="isSavingProfile()"
                        />
                        <span *ngIf="!isSavingProfile()">Guardar cambios</span>
                        <span *ngIf="isSavingProfile()">Guardando...</span>
                      </rtp-button>
                    </div>
                  </form>
                </div>
              </rtp-card>
            }

            <!-- Notifications Tab -->
            @if (activeTab() === "notifications") {
              <rtp-card variant="outlined">
                <div class="p-6">
                  <div class="mb-6">
                    <h2
                      class="font-display font-bold text-lg text-navy-950 dark:text-white"
                    >
                      Notificaciones
                    </h2>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      Configura cómo quieres recibir avisos
                    </p>
                  </div>

                  <div class="space-y-4">
                    @for (item of notificationSettings; track item.key) {
                      <div
                        class="flex items-center justify-between p-4 bg-navy-50 dark:bg-navy-800/50 rounded-lg"
                      >
                        <div class="flex items-center gap-3">
                          <lucide-icon
                            [img]="BellIcon"
                            class="w-5 h-5 text-navy-500"
                          />
                          <div>
                            <p
                              class="font-medium text-navy-900 dark:text-white"
                            >
                              {{ item.label }}
                            </p>
                            <p class="text-sm text-navy-500 dark:text-navy-400">
                              {{ item.description }}
                            </p>
                          </div>
                        </div>
                        <label
                          class="relative inline-flex items-center cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            [checked]="item.value()"
                            (change)="item.value.set(!item.value())"
                            class="sr-only peer"
                          />
                          <div
                            class="w-11 h-6 bg-navy-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-amber-300 dark:peer-focus:ring-amber-800 rounded-full peer dark:bg-navy-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-navy-600 peer-checked:bg-amber-500"
                          ></div>
                        </label>
                      </div>
                    }
                  </div>
                </div>
              </rtp-card>
            }

            <!-- Security Tab -->
            @if (activeTab() === "security") {
              <rtp-card variant="outlined">
                <div class="p-6">
                  <div class="mb-6">
                    <h2
                      class="font-display font-bold text-lg text-navy-950 dark:text-white"
                    >
                      Seguridad
                    </h2>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      Gestiona tu contraseña y autenticación
                    </p>
                  </div>

                  <div class="space-y-6">
                    <div class="p-4 bg-navy-50 dark:bg-navy-800/50 rounded-lg">
                      <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3">
                          <lucide-icon
                            [img]="KeyIcon"
                            class="w-5 h-5 text-navy-500"
                          />
                          <div>
                            <p
                              class="font-medium text-navy-900 dark:text-white"
                            >
                              Cambiar contraseña
                            </p>
                            <p class="text-sm text-navy-500 dark:text-navy-400">
                              Actualiza tu contraseña regularmente
                            </p>
                          </div>
                        </div>
                        <rtp-button
                          variant="secondary"
                          size="sm"
                          (click)="openChangePassword()"
                          >Cambiar</rtp-button
                        >
                      </div>
                    </div>

                    <div class="p-4 bg-navy-50 dark:bg-navy-800/50 rounded-lg">
                      <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3">
                          <lucide-icon
                            [img]="ShieldIcon"
                            class="w-5 h-5 text-navy-500"
                          />
                          <div>
                            <p
                              class="font-medium text-navy-900 dark:text-white"
                            >
                              Autenticación de dos factores
                            </p>
                            <p class="text-sm text-navy-500 dark:text-navy-400">
                              Añade una capa extra de seguridad
                            </p>
                          </div>
                        </div>
                        <rtp-button
                          variant="secondary"
                          size="sm"
                          [disabled]="true"
                          >Próximamente</rtp-button
                        >
                      </div>
                    </div>

                    <div class="p-4 bg-navy-50 dark:bg-navy-800/50 rounded-lg">
                      <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3">
                          <lucide-icon
                            [img]="ActivityIcon"
                            class="w-5 h-5 text-navy-500"
                          />
                          <div>
                            <p
                              class="font-medium text-navy-900 dark:text-white"
                            >
                              Sesiones activas
                            </p>
                            <p class="text-sm text-navy-500 dark:text-navy-400">
                              Gestiona dónde has iniciado sesión
                            </p>
                          </div>
                        </div>
                        <rtp-button
                          variant="secondary"
                          size="sm"
                          [disabled]="true"
                          >Próximamente</rtp-button
                        >
                      </div>
                    </div>
                  </div>
                </div>
              </rtp-card>
            }

            <!-- Appearance Tab -->
            @if (activeTab() === "appearance") {
              <rtp-card variant="outlined">
                <div class="p-6">
                  <div class="mb-6">
                    <h2
                      class="font-display font-bold text-lg text-navy-950 dark:text-white"
                    >
                      Apariencia
                    </h2>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      Personaliza cómo se ve la aplicación
                    </p>
                  </div>

                  <div class="space-y-4">
                    <div class="p-4 bg-navy-50 dark:bg-navy-800/50 rounded-lg">
                      <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3">
                          <lucide-icon
                            [img]="PaletteIcon"
                            class="w-5 h-5 text-navy-500"
                          />
                          <div>
                            <p
                              class="font-medium text-navy-900 dark:text-white"
                            >
                              Tema
                            </p>
                            <p class="text-sm text-navy-500 dark:text-navy-400">
                              Claro, oscuro o sistema
                            </p>
                          </div>
                        </div>
                        <select
                          [(ngModel)]="theme"
                          (ngModelChange)="onThemeChange($event)"
                          class="input input-sm w-auto"
                        >
                          <option value="system">Sistema</option>
                          <option value="light">Claro</option>
                          <option value="dark">Oscuro</option>
                        </select>
                      </div>
                    </div>

                    <div class="p-4 bg-navy-50 dark:bg-navy-800/50 rounded-lg">
                      <div class="flex items-center justify-between">
                        <div class="flex items-center gap-3">
                          <lucide-icon
                            [img]="MonitorIcon"
                            class="w-5 h-5 text-navy-500"
                          />
                          <div>
                            <p
                              class="font-medium text-navy-900 dark:text-white"
                            >
                              Densidad de la interfaz
                            </p>
                            <p class="text-sm text-navy-500 dark:text-navy-400">
                              Compacta, normal o cómoda
                            </p>
                          </div>
                        </div>
                        <select
                          [(ngModel)]="density"
                          class="input input-sm w-auto"
                        >
                          <option value="compact">Compacta</option>
                          <option value="normal">Normal</option>
                          <option value="comfortable">Cómoda</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>
              </rtp-card>
            }

            <!-- Preferences Tab -->
            @if (activeTab() === "preferences") {
              <rtp-card variant="outlined">
                <div class="p-6">
                  <div class="mb-6">
                    <h2
                      class="font-display font-bold text-lg text-navy-950 dark:text-white"
                    >
                      Preferencias
                    </h2>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      Configuración regional y de idioma
                    </p>
                  </div>

                  <form [formGroup]="preferencesForm" class="space-y-4">
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <rtp-input
                        label="Idioma"
                        [formControl]="preferencesForm.get('language')"
                        [leadingIcon]="GlobeIcon"
                      >
                        <select
                          [formControl]="preferencesForm.get('language')"
                          class="input"
                        >
                          <option value="es">Español</option>
                          <option value="en">English</option>
                          <option value="pt">Português</option>
                        </select>
                      </rtp-input>
                      <rtp-input
                        label="Zona Horaria"
                        [formControl]="preferencesForm.get('timezone')"
                        [leadingIcon]="ClockIcon"
                      >
                        <select
                          [formControl]="preferencesForm.get('timezone')"
                          class="input"
                        >
                          <option value="Europe/Madrid">Madrid (UTC+1)</option>
                          <option value="Europe/Lisbon">Lisboa (UTC+0)</option>
                          <option value="America/Mexico_City">
                            Ciudad de México (UTC-6)
                          </option>
                          <option value="America/Bogota">Bogotá (UTC-5)</option>
                          <option value="America/Lima">Lima (UTC-5)</option>
                          <option value="America/Santiago">
                            Santiago (UTC-4)
                          </option>
                          <option value="America/Argentina/Buenos_Aires">
                            Buenos Aires (UTC-3)
                          </option>
                        </select>
                      </rtp-input>
                    </div>

                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <rtp-input
                        label="Formato de Fecha"
                        [formControl]="preferencesForm.get('dateFormat')"
                        [leadingIcon]="CalendarIcon"
                      >
                        <select
                          [formControl]="preferencesForm.get('dateFormat')"
                          class="input"
                        >
                          <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                          <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                          <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                        </select>
                      </rtp-input>
                      <rtp-input
                        label="Moneda"
                        [formControl]="preferencesForm.get('currency')"
                        [leadingIcon]="CurrencyIcon"
                      >
                        <select
                          [formControl]="preferencesForm.get('currency')"
                          class="input"
                        >
                          <option value="EUR">EUR (€)</option>
                          <option value="USD">USD ($)</option>
                          <option value="MXN">MXN ($)</option>
                          <option value="COP">COP ($)</option>
                          <option value="PEN">PEN (S/)</option>
                          <option value="CLP">CLP ($)</option>
                          <option value="ARS">ARS ($)</option>
                        </select>
                      </rtp-input>
                    </div>

                    <div class="flex justify-end pt-4">
                      <rtp-button
                        type="submit"
                        variant="primary"
                        [loading]="isSavingPreferences()"
                        [disabled]="
                          preferencesForm.invalid || preferencesForm.pristine
                        "
                      >
                        <lucide-icon
                          [img]="Loader2Icon"
                          class="w-4 h-4"
                          *ngIf="isSavingPreferences()"
                        />
                        <span *ngIf="!isSavingPreferences()"
                          >Guardar preferencias</span
                        >
                        <span *ngIf="isSavingPreferences()">Guardando...</span>
                      </rtp-button>
                    </div>
                  </form>
                </div>
              </rtp-card>
            }
          </div>
        </div>
      </main>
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
export class SettingsComponent implements OnInit {
  // Icons
  readonly TruckIcon = Truck;
  readonly UserIcon = User;
  readonly SettingsIcon = Settings;
  readonly Loader2Icon = Loader2;
  readonly AlertCircleIcon = AlertCircle;
  readonly CheckCircleIcon = CheckCircle2;
  readonly BellIcon = Bell;
  readonly ShieldIcon = Shield;
  readonly PaletteIcon = Palette;
  readonly GlobeIcon = Globe;
  readonly KeyIcon = Key;
  readonly ArrowLeftIcon = Settings; // placeholder
  readonly MailIcon = Settings; // placeholder
  readonly PhoneIcon = Settings; // placeholder
  readonly BuildingIcon = Settings; // placeholder
  readonly ActivityIcon = Settings; // placeholder
  readonly MonitorIcon = Settings; // placeholder
  readonly ClockIcon = Settings; // placeholder
  readonly CalendarIcon = Settings; // placeholder
  readonly CurrencyIcon = Settings; // placeholder

  private fb = inject(FormBuilder);
  private authService = inject<AuthService>(AuthService);
  private toaster = inject<ToasterService>(ToasterService);

  activeTab = signal<SettingsTab>("profile");
  isSavingProfile = signal(false);
  isSavingPreferences = signal(false);
  theme = signal<"system" | "light" | "dark">("system");
  density = signal<"compact" | "normal" | "comfortable">("normal");

  tabs = [
    { id: "profile" as SettingsTab, label: "Perfil", icon: User },
    { id: "notifications" as SettingsTab, label: "Notificaciones", icon: Bell },
    { id: "security" as SettingsTab, label: "Seguridad", icon: Shield },
    { id: "appearance" as SettingsTab, label: "Apariencia", icon: Palette },
    { id: "preferences" as SettingsTab, label: "Preferencias", icon: Globe },
  ];

  notificationSettings = [
    {
      key: "email",
      label: "Correo electrónico",
      description: "Recibir notificaciones por email",
      value: signal(true),
    },
    {
      key: "push",
      label: "Notificaciones push",
      description: "Recibir notificaciones en el navegador",
      value: signal(false),
    },
    {
      key: "maintenance",
      label: "Alertas de mantenimiento",
      description: "Avisos de mantenimientos programados",
      value: signal(true),
    },
    {
      key: "fuel",
      label: "Alertas de combustible",
      description: "Nivel bajo de combustible",
      value: signal(true),
    },
    {
      key: "telemetry",
      label: "Alertas de telemetría",
      description: "Exceso de velocidad, geocercas, etc.",
      value: signal(true),
    },
    {
      key: "reports",
      label: "Reportes semanales",
      description: "Resumen semanal de la flota",
      value: signal(false),
    },
  ];

  profileForm: FormGroup = this.fb.group({
    firstName: ["", [Validators.required, Validators.minLength(2)]],
    lastName: ["", [Validators.required, Validators.minLength(2)]],
    email: [
      { value: "", disabled: true },
      [Validators.required, Validators.email],
    ],
    phone: [""],
    company: [""],
  });

  preferencesForm: FormGroup = this.fb.group({
    language: ["es", [Validators.required]],
    timezone: ["Europe/Madrid", [Validators.required]],
    dateFormat: ["DD/MM/YYYY", [Validators.required]],
    currency: ["EUR", [Validators.required]],
  });

  ngOnInit() {
    const user = this.authService.currentUser();
    if (user) {
      this.profileForm.patchValue({
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone || "",
        company: "", // not in user model yet
      });
    }
  }

  setActiveTab(tab: SettingsTab) {
    this.activeTab.set(tab);
  }

  firstNameError = computed(() => {
    const control = this.profileForm.get("firstName");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "El nombre es obligatorio";
      if (control.errors["minlength"]) return "Mínimo 2 caracteres";
    }
    return null;
  });

  lastNameError = computed(() => {
    const control = this.profileForm.get("lastName");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "Los apellidos son obligatorios";
      if (control.errors["minlength"]) return "Mínimo 2 caracteres";
    }
    return null;
  });

  emailError = computed(() => {
    const control = this.profileForm.get("email");
    if (control?.errors && (control.touched || control.dirty)) {
      if (control.errors["required"]) return "El correo es obligatorio";
      if (control.errors["email"]) return "Formato de correo inválido";
    }
    return null;
  });

  async saveProfile() {
    if (this.profileForm.invalid || this.profileForm.pristine) return;

    this.isSavingProfile.set(true);
    try {
      const { firstName, lastName, phone } = this.profileForm.getRawValue();
      await firstValueFrom(
        this.authService.updateProfile({ firstName, lastName, phone }),
      );
      this.toaster.success("Éxito", "Perfil actualizado correctamente");
      this.profileForm.markAsPristine();
    } catch (error: any) {
      this.toaster.error("Error", "No se pudo actualizar el perfil");
    } finally {
      this.isSavingProfile.set(false);
    }
  }

  resetProfile() {
    this.ngOnInit();
  }

  onThemeChange(event: Event) {
    const value = (event.target as HTMLSelectElement).value as
      "system" | "light" | "dark";
    this.theme.set(value);
    document.documentElement.setAttribute("data-theme", value);
    localStorage.setItem("theme", value);
  }

  async savePreferences() {
    if (this.preferencesForm.invalid || this.preferencesForm.pristine) return;

    this.isSavingPreferences.set(true);
    try {
      // Preferences would be saved to backend
      this.toaster.success("Éxito", "Preferencias guardadas");
      this.preferencesForm.markAsPristine();
    } catch (error) {
      this.toaster.error("Error", "No se pudieron guardar las preferencias");
    } finally {
      this.isSavingPreferences.set(false);
    }
  }

  openChangePassword() {
    // Navigate to change password or open modal
    this.toaster.info(
      "Próximamente",
      "Función de cambio de contraseña en desarrollo",
    );
  }
}
