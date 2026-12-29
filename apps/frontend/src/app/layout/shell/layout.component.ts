import {
  Component,
  signal,
  computed,
  effect,
  inject,
  PLATFORM_ID,
} from "@angular/core";
import { isPlatformBrowser } from "@angular/common";
import { RouterOutlet, RouterLink, RouterLinkActive } from "@angular/router";
import {
  LucideAngularModule,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Bell,
  User,
  LogOut,
  Sun,
  Moon,
  LayoutDashboard,
  Truck,
  Wrench,
  Activity,
  Fuel,
  CircleDot,
  Package,
  Users,
  Wallet,
  MessageSquare,
  Zap,
  Settings,
  Shield,
  Building2,
  FileText,
  Calendar,
  MapPin,
  AlertTriangle,
  BarChart3,
  Search,
  HelpCircle,
} from "lucide-angular";
import { AuthService } from "../../core/services/auth.service";

interface NavItem {
  label: string;
  icon: any;
  route: string;
  roles?: string[];
  children?: NavItem[];
  badge?: string | number;
  badgeColor?: "success" | "warning" | "error" | "info";
}

@Component({
  selector: "rtp-layout",
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule],
  template: `
    <div
      class="min-h-screen bg-navy-50 dark:bg-navy-950 transition-colors duration-normal"
    >
      <!-- Sidebar -->
      <aside
        #sidebar
        class="fixed inset-y-0 left-0 z-40 bg-navy-950 text-white transition-all duration-normal"
        [class.w-72]="!sidebarCollapsed()"
        [class.w-18]="sidebarCollapsed()"
        [class.lg:w-72]="!sidebarCollapsed()"
        [class.lg:w-18]="sidebarCollapsed()"
        role="navigation"
        aria-label="Navegación principal"
      >
        <!-- Logo -->
        <div
          class="flex items-center justify-between h-16 px-4 border-b border-navy-800"
        >
          <a
            routerLink="/dashboard"
            class="flex items-center gap-3"
            aria-label="RUTAPULSO - Inicio"
          >
            <div
              class="w-10 h-10 rounded-lg bg-amber-500 flex items-center justify-center flex-shrink-0"
            >
              <lucide-icon [img]="TruckIcon" class="w-6 h-6 text-navy-950" />
            </div>
            @if (!sidebarCollapsed()) {
              <span class="font-display font-bold text-lg text-white"
                >RUTAPULSO</span
              >
            }
          </a>
          <button
            type="button"
            class="lg:hidden p-2 rounded-md text-navy-300 hover:text-white hover:bg-navy-800 transition-colors"
            (click)="toggleSidebar()"
            aria-label="Toggle sidebar"
            aria-expanded="!sidebarCollapsed()"
          >
            <lucide-icon
              [img]="sidebarCollapsed() ? ChevronRightIcon : ChevronLeftIcon"
              class="w-5 h-5"
            />
          </button>
        </div>

        <!-- Navigation -->
        <nav
          class="flex-1 overflow-y-auto py-4 px-2"
          aria-label="Menú principal"
        >
          <ul class="space-y-1" role="list">
            @for (item of navigationItems(); track item.route) {
              @if (item.children && item.children.length > 0) {
                <!-- Parent item with children -->
                <li>
                  <button
                    type="button"
                    class="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-navy-300 hover:text-white hover:bg-navy-800 transition-colors group"
                    (click)="toggleSubmenu(item.route)"
                    [attr.aria-expanded]="isSubmenuOpen(item.route)"
                    aria-controls="submenu-{{ item.route }}"
                  >
                    <lucide-icon
                      [img]="item.icon"
                      class="w-5 h-5 flex-shrink-0"
                    />
                    @if (!sidebarCollapsed()) {
                      <span class="font-medium text-sm truncate">{{
                        item.label
                      }}</span>
                      <lucide-icon
                        [img]="
                          isSubmenuOpen(item.route)
                            ? ChevronDownIcon
                            : ChevronRightIcon
                        "
                        class="w-4 h-4 ml-auto text-navy-400 transition-transform duration-fast"
                      />
                    }
                    @if (item.badge && !sidebarCollapsed()) {
                      <span
                        class="ml-auto px-2 py-0.5 text-xs font-medium rounded-full"
                        [ngClass]="{
                          'bg-success-100 text-success-700':
                            item.badgeColor === 'success',
                          'bg-warning-100 text-warning-700':
                            item.badgeColor === 'warning',
                          'bg-error-100 text-error-700':
                            item.badgeColor === 'error',
                          'bg-info-100 text-info-700':
                            item.badgeColor === 'info',
                        }"
                      >
                        {{ item.badge }}
                      </span>
                    }
                  </button>
                  @if (!sidebarCollapsed() && isSubmenuOpen(item.route)) {
                    <ul
                      id="submenu-{{ item.route }}"
                      class="mt-1 ml-10 space-y-1 animate-in"
                      role="list"
                    >
                      @for (child of item.children; track child.route) {
                        <li>
                          <a
                            [routerLink]="child.route"
                            routerLinkActive="bg-navy-800 text-white"
                            class="flex items-center gap-3 px-3 py-2 rounded-lg text-navy-300 hover:text-white hover:bg-navy-800 transition-colors text-sm"
                          >
                            <lucide-icon
                              [img]="child.icon"
                              class="w-4 h-4 flex-shrink-0"
                            />
                            <span class="truncate">{{ child.label }}</span>
                            @if (child.badge) {
                              <span
                                class="ml-auto px-2 py-0.5 text-xs font-medium rounded-full"
                                [ngClass]="{
                                  'bg-success-100 text-success-700':
                                    child.badgeColor === 'success',
                                  'bg-warning-100 text-warning-700':
                                    child.badgeColor === 'warning',
                                  'bg-error-100 text-error-700':
                                    child.badgeColor === 'error',
                                  'bg-info-100 text-info-700':
                                    child.badgeColor === 'info',
                                }"
                              >
                                {{ child.badge }}
                              </span>
                            }
                          </a>
                        </li>
                      }
                    </ul>
                  }
                </li>
              } @else {
                <!-- Simple nav item -->
                <li>
                  <a
                    [routerLink]="item.route"
                    routerLinkActive="bg-navy-800 text-white"
                    class="flex items-center gap-3 px-3 py-2.5 rounded-lg text-navy-300 hover:text-white hover:bg-navy-800 transition-colors group"
                    [attr.aria-label]="item.label"
                  >
                    <lucide-icon
                      [img]="item.icon"
                      class="w-5 h-5 flex-shrink-0"
                    />
                    @if (!sidebarCollapsed()) {
                      <span class="font-medium text-sm truncate">{{
                        item.label
                      }}</span>
                    }
                    @if (item.badge && !sidebarCollapsed()) {
                      <span
                        class="ml-auto px-2 py-0.5 text-xs font-medium rounded-full"
                        [ngClass]="{
                          'bg-success-100 text-success-700':
                            item.badgeColor === 'success',
                          'bg-warning-100 text-warning-700':
                            item.badgeColor === 'warning',
                          'bg-error-100 text-error-700':
                            item.badgeColor === 'error',
                          'bg-info-100 text-info-700':
                            item.badgeColor === 'info',
                        }"
                      >
                        {{ item.badge }}
                      </span>
                    }
                  </a>
                </li>
              }
            }
          </ul>
        </nav>

        <!-- Footer / User info -->
        @if (!sidebarCollapsed()) {
          <div class="p-4 border-t border-navy-800">
            <div class="flex items-center gap-3 px-3 py-2">
              <div
                class="w-8 h-8 rounded-full bg-navy-800 flex items-center justify-center flex-shrink-0"
              >
                <lucide-icon [img]="UserIcon" class="w-4 h-4 text-navy-300" />
              </div>
              <div class="flex-1 min-w-0">
                <p class="text-sm font-medium text-white truncate">
                  {{ currentUserName() }}
                </p>
                <p class="text-xs text-navy-400 truncate">
                  {{ currentUserRole() }}
                </p>
              </div>
            </div>
          </div>
        }
      </aside>

      <!-- Mobile sidebar overlay -->
      @if (isMobile() && sidebarOpen()) {
        <div
          class="fixed inset-0 z-30 bg-navy-950/50 lg:hidden"
          (click)="closeSidebar()"
          aria-hidden="true"
        ></div>
      }

      <!-- Main Content -->
      <div
        class="lg:pl-72 transition-all duration-normal"
        [class.lg:pl-18]="sidebarCollapsed()"
      >
        <!-- Top Bar -->
        <header
          class="sticky top-0 z-20 h-16 bg-white dark:bg-navy-900 border-b border-navy-200 dark:border-navy-800"
        >
          <div class="flex items-center justify-between h-full px-4 lg:px-6">
            <!-- Mobile menu button -->
            <button
              type="button"
              class="lg:hidden p-2 rounded-lg text-navy-600 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-800 transition-colors"
              (click)="openSidebar()"
              aria-label="Abrir menú"
            >
              <lucide-icon [img]="MenuIcon" class="w-6 h-6" />
            </button>

            <!-- Page title / Search -->
            <div class="flex-1 lg:flex-none max-w-md mx-auto lg:mx-0">
              @if (!sidebarCollapsed()) {
                <div class="relative">
                  <lucide-icon
                    [img]="SearchIcon"
                    class="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-navy-400"
                  />
                  <input
                    type="search"
                    placeholder="Buscar vehículos, órdenes, conductores..."
                    class="w-full pl-10 pr-4 py-2 bg-navy-50 dark:bg-navy-800 border border-navy-200 dark:border-navy-700 rounded-lg text-sm text-navy-900 dark:text-white placeholder-navy-400 focus:outline-none focus:ring-2 focus:ring-info-500 focus:border-transparent transition-all"
                    aria-label="Búsqueda global"
                  />
                </div>
              }
            </div>

            <!-- Right side actions -->
            <div class="flex items-center gap-2">
              <!-- Notifications -->
              <button
                type="button"
                class="relative p-2 rounded-lg text-navy-600 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-800 transition-colors"
                aria-label="Notificaciones"
              >
                <lucide-icon [img]="BellIcon" class="w-5 h-5" />
                <span
                  class="absolute top-1 right-1 w-2 h-2 bg-error-500 rounded-full"
                  aria-hidden="true"
                ></span>
              </button>

              <!-- Theme toggle -->
              <button
                type="button"
                class="p-2 rounded-lg text-navy-600 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-800 transition-colors"
                (click)="toggleTheme()"
                [attr.aria-label]="
                  isDarkMode()
                    ? 'Cambiar a modo claro'
                    : 'Cambiar a modo oscuro'
                "
              >
                <lucide-icon
                  [img]="isDarkMode() ? SunIcon : MoonIcon"
                  class="w-5 h-5"
                />
              </button>

              <!-- User menu -->
              <div class="relative">
                <button
                  type="button"
                  class="flex items-center gap-2 p-1.5 rounded-lg text-navy-600 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-800 transition-colors"
                  (click)="toggleUserMenu()"
                  aria-expanded="userMenuOpen()"
                  aria-haspopup="true"
                >
                  <div
                    class="w-8 h-8 rounded-full bg-navy-100 dark:bg-navy-800 flex items-center justify-center"
                  >
                    <lucide-icon
                      [img]="UserIcon"
                      class="w-4 h-4 text-navy-600 dark:text-navy-300"
                    />
                  </div>
                  @if (!sidebarCollapsed()) {
                    <span class="hidden sm:block text-sm font-medium">{{
                      currentUserName()
                    }}</span>
                  }
                  <lucide-icon
                    [img]="ChevronDownIcon"
                    class="w-4 h-4 hidden sm:block"
                  />
                </button>

                @if (userMenuOpen()) {
                  <div
                    class="absolute right-0 mt-2 w-48 bg-white dark:bg-navy-800 rounded-lg shadow-lg border border-navy-200 dark:border-navy-700 py-1 animate-in z-50"
                  >
                    <a
                      routerLink="/profile"
                      class="flex items-center gap-2 px-4 py-2 text-sm text-navy-700 dark:text-navy-300 hover:bg-navy-50 dark:hover:bg-navy-700"
                    >
                      <lucide-icon [img]="UserIcon" class="w-4 h-4" />
                      Mi Perfil
                    </a>
                    <a
                      routerLink="/settings"
                      class="flex items-center gap-2 px-4 py-2 text-sm text-navy-700 dark:text-navy-300 hover:bg-navy-50 dark:hover:bg-navy-700"
                    >
                      <lucide-icon [img]="SettingsIcon" class="w-4 h-4" />
                      Configuración
                    </a>
                    <hr class="my-1 border-navy-200 dark:border-navy-700" />
                    <button
                      type="button"
                      (click)="logout()"
                      class="w-full flex items-center gap-2 px-4 py-2 text-sm text-error-600 dark:text-error-400 hover:bg-error-50 dark:hover:bg-error-900/20"
                    >
                      <lucide-icon [img]="LogOutIcon" class="w-4 h-4" />
                      Cerrar Sesión
                    </button>
                  </div>
                }
              </div>
            </div>
          </div>
        </header>

        <!-- Main Content Area -->
        <main class="p-4 lg:p-6" id="main-content" role="main">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        min-height: 100vh;
      }

      /* Custom scrollbar for sidebar */
      aside::-webkit-scrollbar {
        width: 6px;
      }

      aside::-webkit-scrollbar-track {
        background: transparent;
      }

      aside::-webkit-scrollbar-thumb {
        background: var(--color-navy-700);
        border-radius: 3px;
      }

      aside::-webkit-scrollbar-thumb:hover {
        background: var(--color-navy-600);
      }

      /* Submenu animation */
      @keyframes animate-in {
        from {
          opacity: 0;
          transform: translateY(-4px);
        }
        to {
          opacity: 1;
          transform: translateY(0);
        }
      }

      .animate-in {
        animation: animate-in 200ms ease-out;
      }
    `,
  ],
})
export class LayoutComponent {
  // Icons
  readonly TruckIcon = Truck;
  readonly MenuIcon = Menu;
  readonly XIcon = X;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly ChevronDownIcon = ChevronRight; // Using ChevronRight rotated via CSS
  readonly BellIcon = Bell;
  readonly UserIcon = User;
  readonly LogOutIcon = LogOut;
  readonly SunIcon = Sun;
  readonly MoonIcon = Moon;
  readonly LayoutDashboardIcon = LayoutDashboard;
  readonly SearchIcon = Search;

  // Navigation items with role-based access
  readonly navigationItems = signal<NavItem[]>([
    {
      label: "Dashboard",
      icon: LayoutDashboard,
      route: "/dashboard",
      roles: [],
    },
    {
      label: "Flota",
      icon: Truck,
      route: "/fleet",
      children: [
        { label: "Vehículos", icon: Truck, route: "/fleet/vehicles" },
        { label: "Conductores", icon: User, route: "/fleet/drivers" },
        { label: "Asignaciones", icon: Calendar, route: "/fleet/assignments" },
        {
          label: "Documentos",
          icon: FileText,
          route: "/fleet/documents",
          badge: 3,
          badgeColor: "warning",
        },
      ],
      roles: ["FLEET_MANAGER", "OPERATIONS", "ADMIN", "SUPER_ADMIN"],
    },
    {
      label: "Mantenimiento",
      icon: Wrench,
      route: "/maintenance",
      children: [
        { label: "Planes", icon: FileText, route: "/maintenance/plans" },
        {
          label: "Órdenes",
          icon: Wrench,
          route: "/maintenance/orders",
          badge: 5,
          badgeColor: "error",
        },
        { label: "Calendario", icon: Calendar, route: "/maintenance/calendar" },
        { label: "Talleres", icon: Building2, route: "/maintenance/workshops" },
        {
          label: "Alertas",
          icon: AlertTriangle,
          route: "/maintenance/alerts",
          badge: 2,
          badgeColor: "warning",
        },
      ],
      roles: [
        "MAINTENANCE_MANAGER",
        "OPERATIONS",
        "MECHANIC",
        "ADMIN",
        "SUPER_ADMIN",
      ],
    },
    {
      label: "Telemetría",
      icon: Activity,
      route: "/telemetry",
      children: [
        { label: "Mapa en Vivo", icon: MapPin, route: "/telemetry/live" },
        { label: "Historial", icon: Activity, route: "/telemetry/history" },
        { label: "Alertas", icon: AlertTriangle, route: "/telemetry/alerts" },
        { label: "Geocercas", icon: MapPin, route: "/telemetry/geofences" },
        { label: "Dispositivos", icon: Shield, route: "/telemetry/devices" },
      ],
      roles: ["OPERATIONS", "FLEET_MANAGER", "ADMIN", "SUPER_ADMIN"],
    },
    {
      label: "Combustible",
      icon: Fuel,
      route: "/fuel",
      children: [
        { label: "Tanqueos", icon: Fuel, route: "/fuel/transactions" },
        { label: "Rendimiento", icon: BarChart3, route: "/fuel/efficiency" },
        { label: "Tarjetas", icon: Shield, route: "/fuel/cards" },
        { label: "Estaciones", icon: MapPin, route: "/fuel/stations" },
      ],
      roles: [
        "FLEET_MANAGER",
        "OPERATIONS",
        "ACCOUNTANT",
        "ADMIN",
        "SUPER_ADMIN",
      ],
    },
    {
      label: "Neumáticos",
      icon: CircleDot,
      route: "/tires",
      children: [
        { label: "Inventario", icon: Package, route: "/tires/inventory" },
        {
          label: "Presión",
          icon: CircleDot,
          route: "/tires/pressure",
          badge: 4,
          badgeColor: "warning",
        },
        { label: "Rotación", icon: Calendar, route: "/tires/rotation" },
        { label: "Vida Útil", icon: BarChart3, route: "/tires/lifecycle" },
      ],
      roles: [
        "FLEET_MANAGER",
        "OPERATIONS",
        "MECHANIC",
        "ADMIN",
        "SUPER_ADMIN",
      ],
    },
    {
      label: "Inventario",
      icon: Package,
      route: "/inventory",
      children: [
        { label: "Catálogo", icon: Package, route: "/inventory/parts" },
        { label: "Almacenes", icon: Building2, route: "/inventory/warehouses" },
        { label: "Compras", icon: FileText, route: "/inventory/purchases" },
        { label: "Movimientos", icon: Activity, route: "/inventory/movements" },
      ],
      roles: ["INVENTORY_MANAGER", "MECHANIC", "ADMIN", "SUPER_ADMIN"],
    },
    {
      label: "CRM",
      icon: Users,
      route: "/crm",
      children: [
        { label: "Clientes", icon: Users, route: "/crm/customers" },
        { label: "Talleres", icon: Building2, route: "/crm/workshops" },
        { label: "Cotizaciones", icon: FileText, route: "/crm/quotes" },
        { label: "Facturación", icon: FileText, route: "/crm/invoices" },
        { label: "Contratos", icon: Shield, route: "/crm/contracts" },
      ],
      roles: ["CRM_MANAGER", "SALES", "ACCOUNTANT", "ADMIN", "SUPER_ADMIN"],
    },
    {
      label: "Finanzas",
      icon: Wallet,
      route: "/finance",
      children: [
        {
          label: "Cuentas por Pagar",
          icon: FileText,
          route: "/finance/payables",
        },
        {
          label: "Cuentas por Cobrar",
          icon: FileText,
          route: "/finance/receivables",
        },
        { label: "Presupuestos", icon: BarChart3, route: "/finance/budget" },
        { label: "Flujo de Caja", icon: Activity, route: "/finance/cashflow" },
        {
          label: "Conciliación",
          icon: Shield,
          route: "/finance/reconciliation",
        },
      ],
      roles: ["ACCOUNTANT", "FINANCE_MANAGER", "ADMIN", "SUPER_ADMIN"],
    },
    {
      label: "Comunicaciones",
      icon: MessageSquare,
      route: "/communications",
      children: [
        {
          label: "Bandeja Unificada",
          icon: MessageSquare,
          route: "/communications/inbox",
          badge: 7,
          badgeColor: "info",
        },
        {
          label: "Plantillas",
          icon: FileText,
          route: "/communications/templates",
        },
        {
          label: "Campañas",
          icon: BarChart3,
          route: "/communications/campaigns",
        },
        {
          label: "Configuración",
          icon: Settings,
          route: "/communications/settings",
        },
      ],
      roles: ["COMMUNICATIONS_MANAGER", "OPERATIONS", "ADMIN", "SUPER_ADMIN"],
    },
    {
      label: "Automatización",
      icon: Zap,
      route: "/automation",
      children: [
        { label: "Workflows", icon: Zap, route: "/automation/workflows" },
        {
          label: "Ejecuciones",
          icon: Activity,
          route: "/automation/executions",
        },
        { label: "Constructor", icon: Settings, route: "/automation/builder" },
      ],
      roles: ["AUTOMATION_MANAGER", "OPERATIONS", "ADMIN", "SUPER_ADMIN"],
    },
    {
      label: "Administración",
      icon: Settings,
      route: "/admin",
      children: [
        { label: "Tenants", icon: Building2, route: "/admin/tenants" },
        { label: "Usuarios", icon: Users, route: "/admin/users" },
        { label: "Roles", icon: Shield, route: "/admin/roles" },
        { label: "Auditoría", icon: FileText, route: "/admin/audit" },
        { label: "Configuración", icon: Settings, route: "/admin/settings" },
      ],
      roles: ["SUPER_ADMIN", "ADMIN"],
    },
  ]);

  // State
  sidebarCollapsed = signal(false);
  sidebarOpen = signal(false);
  userMenuOpen = signal(false);
  isDarkMode = signal(false);
  isMobile = signal(false);
  openSubmenus = signal<Set<string>>(new Set());

  // Injected services
  private authService = inject(AuthService);
  private platformId = inject(PLATFORM_ID);

  // Computed
  currentUserName = computed(
    () => this.authService.currentUser()?.name || "Usuario",
  );
  currentUserRole = computed(
    () => this.authService.currentUser()?.role || "ROL",
  );

  constructor() {
    // Initialize theme from localStorage
    if (isPlatformBrowser(this.platformId)) {
      const savedTheme = localStorage.getItem("theme");
      const prefersDark = window.matchMedia(
        "(prefers-color-scheme: dark)",
      ).matches;
      this.isDarkMode.set(
        savedTheme === "dark" || (!savedTheme && prefersDark),
      );
      this.applyTheme();

      // Listen for system theme changes
      window
        .matchMedia("(prefers-color-scheme: dark)")
        .addEventListener("change", (e) => {
          if (!localStorage.getItem("theme")) {
            this.isDarkMode.set(e.matches);
            this.applyTheme();
          }
        });

      // Check mobile
      this.checkMobile();
      window.addEventListener("resize", () => this.checkMobile());
    }
  }

  private checkMobile() {
    if (isPlatformBrowser(this.platformId)) {
      this.isMobile.set(window.innerWidth < 1024);
      if (!this.isMobile()) {
        this.sidebarOpen.set(false);
      }
    }
  }

  private applyTheme() {
    if (isPlatformBrowser(this.platformId)) {
      document.documentElement.setAttribute(
        "data-theme",
        this.isDarkMode() ? "dark" : "light",
      );
    }
  }

  toggleSidebar() {
    this.sidebarCollapsed.update((v) => !v);
    if (this.sidebarCollapsed()) {
      this.openSubmenus.set(new Set());
    }
  }

  openSidebar() {
    this.sidebarOpen.set(true);
    document.body.style.overflow = "hidden";
  }

  closeSidebar() {
    this.sidebarOpen.set(false);
    document.body.style.overflow = "";
  }

  toggleSubmenu(route: string) {
    this.openSubmenus.update((set) => {
      const newSet = new Set(set);
      if (newSet.has(route)) {
        newSet.delete(route);
      } else {
        newSet.add(route);
      }
      return newSet;
    });
  }

  isSubmenuOpen(route: string): boolean {
    return this.openSubmenus().has(route);
  }

  toggleTheme() {
    this.isDarkMode.update((v) => !v);
    if (isPlatformBrowser(this.platformId)) {
      localStorage.setItem("theme", this.isDarkMode() ? "dark" : "light");
      this.applyTheme();
    }
  }

  toggleUserMenu() {
    this.userMenuOpen.update((v) => !v);
  }

  logout() {
    this.authService.logout();
    this.userMenuOpen.set(false);
  }
}
