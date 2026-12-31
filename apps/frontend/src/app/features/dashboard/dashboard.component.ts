import { Component, signal, computed, inject, OnInit } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Users,
  Fuel,
  Wrench,
  DollarSign,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  Package,
  MapPin,
  Clock,
  Calendar,
  BarChart2,
  Gauge,
  Target,
  Flag,
  Zap,
  Building2,
  Shield,
  CreditCard,
  RefreshCw,
  ChevronRight,
  FileText,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { CardComponent } from "../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../shared/components/ui/button/button.component";

interface DashboardMetric {
  id: string;
  label: string;
  value: string | number;
  change?: number;
  changeLabel?: string;
  icon: any;
  color: "amber" | "green" | "blue" | "red" | "purple";
  trend?: "up" | "down" | "neutral";
}

interface RecentActivity {
  id: string;
  type: "vehicle" | "driver" | "maintenance" | "fuel" | "alert" | "document";
  title: string;
  description: string;
  timestamp: string;
  icon: any;
  color: "amber" | "green" | "blue" | "red" | "purple";
}

interface UpcomingEvent {
  id: string;
  title: string;
  type: "maintenance" | "inspection" | "insurance" | "license" | "training";
  date: string;
  vehicle?: string;
  driver?: string;
  priority: "high" | "medium" | "low";
}

@Component({
  selector: "rtp-dashboard",
  standalone: true,
  imports: [CommonModule, LucideAngularModule, CardComponent, ButtonComponent],
  template: `
    <div class="container mx-auto px-4 py-8 max-w-7xl">
      <div class="flex items-center justify-between mb-8">
        <div>
          <h1
            class="font-display font-bold text-2xl text-navy-950 dark:text-white"
          >
            Dashboard
          </h1>
          <p class="text-navy-600 dark:text-navy-400">
            Resumen general de la flota
          </p>
        </div>
        <rtp-button variant="secondary" (click)="refreshDashboard()">
          <lucide-icon [img]="RefreshIcon" class="w-4 h-4" />
          Actualizar
        </rtp-button>
      </div>

      <!-- Key Metrics -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        @for (metric of metrics(); track metric.id) {
          <rtp-card variant="outlined" class="p-6">
            <div class="flex items-start justify-between">
              <div>
                <p class="text-sm text-navy-500 dark:text-navy-400">
                  {{ metric.label }}
                </p>
                <p
                  class="font-display font-bold text-3xl text-navy-950 dark:text-white mt-1"
                >
                  {{ metric.value }}
                </p>
                @if (metric.change !== undefined) {
                  <div class="flex items-center gap-1 mt-2">
                    <lucide-icon
                      [img]="
                        metric.trend === 'up'
                          ? TrendingUpIcon
                          : metric.trend === 'down'
                            ? TrendingDownIcon
                            : TargetIcon
                      "
                      class="w-4 h-4"
                      [class.text-green-600]="metric.trend === 'up'"
                      [class.text-red-600]="metric.trend === 'down'"
                      [class.text-navy-400]="metric.trend === 'neutral'"
                    />
                    <span
                      class="text-sm"
                      [class.text-green-600]="metric.trend === 'up'"
                      [class.text-red-600]="metric.trend === 'down'"
                      [class.text-navy-400]="metric.trend === 'neutral'"
                    >
                      {{ metric.change > 0 ? "+" : "" }}{{ metric.change }}%
                      {{ metric.changeLabel }}
                    </span>
                  </div>
                }
              </div>
              <div
                class="w-14 h-14 rounded-xl flex items-center justify-center"
                [class]="
                  'bg-' +
                  metric.color +
                  '-100 dark:bg-' +
                  metric.color +
                  '-900/30'
                "
              >
                <lucide-icon
                  [img]="metric.icon"
                  class="w-7 h-7"
                  [class]="'text-' + metric.color + '-600'"
                />
              </div>
            </div>
          </rtp-card>
        }
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <!-- Fleet Status Overview -->
        <rtp-card variant="outlined" class="lg:col-span-2">
          <div class="p-6">
            <h2
              class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-6"
            >
              Estado de la Flota
            </h2>
            <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div
                class="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg"
              >
                <p class="font-display font-bold text-3xl text-green-600">
                  {{ fleetStatus().active }}
                </p>
                <p class="text-sm text-navy-500 dark:text-navy-400">Activos</p>
              </div>
              <div
                class="text-center p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg"
              >
                <p class="font-display font-bold text-3xl text-amber-600">
                  {{ fleetStatus().maintenance }}
                </p>
                <p class="text-sm text-navy-500 dark:text-navy-400">
                  En Mantenimiento
                </p>
              </div>
              <div
                class="text-center p-4 bg-red-50 dark:bg-red-900/20 rounded-lg"
              >
                <p class="font-display font-bold text-3xl text-red-600">
                  {{ fleetStatus().alerts }}
                </p>
                <p class="text-sm text-navy-500 dark:text-navy-400">
                  Alertas Activas
                </p>
              </div>
              <div
                class="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg"
              >
                <p class="font-display font-bold text-3xl text-blue-600">
                  {{ fleetStatus().efficiency }}
                </p>
                <p class="text-sm text-navy-500 dark:text-navy-400">
                  Eficiencia Media (km/L)
                </p>
              </div>
            </div>

            <div
              class="mt-6 pt-6 border-t border-navy-200 dark:border-navy-700"
            >
              <h3
                class="font-display font-medium text-base text-navy-950 dark:text-white mb-4"
              >
                Vehículos por Tipo
              </h3>
              <div class="flex flex-wrap gap-4">
                @for (item of vehiclesByType(); track item.type) {
                  <div
                    class="flex items-center gap-2 px-3 py-2 bg-navy-50 dark:bg-navy-800 rounded-lg"
                  >
                    <lucide-icon
                      [img]="getVehicleTypeIcon(item.type)"
                      class="w-4 h-4 text-amber-600"
                    />
                    <span
                      class="text-sm font-medium text-navy-900 dark:text-white"
                      >{{ item.label }}: {{ item.count }}</span
                    >
                  </div>
                }
              </div>
            </div>
          </div>
        </rtp-card>

        <!-- Quick Actions -->
        <rtp-card variant="outlined">
          <div class="p-6">
            <h2
              class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-6"
            >
              Acciones Rápidas
            </h2>
            <div class="space-y-3">
              <rtp-button
                variant="outline"
                class="w-full justify-start gap-3"
                (click)="navigateTo('vehicles')"
              >
                <lucide-icon [img]="TruckIcon" class="w-5 h-5 text-amber-600" />
                <span>Gestionar Vehículos</span>
              </rtp-button>
              <rtp-button
                variant="outline"
                class="w-full justify-start gap-3"
                (click)="navigateTo('drivers')"
              >
                <lucide-icon [img]="UsersIcon" class="w-5 h-5 text-blue-600" />
                <span>Gestionar Conductores</span>
              </rtp-button>
              <rtp-button
                variant="outline"
                class="w-full justify-start gap-3"
                (click)="navigateTo('maintenance')"
              >
                <lucide-icon
                  [img]="WrenchIcon"
                  class="w-5 h-5 text-green-600"
                />
                <span>Órdenes de Mantenimiento</span>
              </rtp-button>
              <rtp-button
                variant="outline"
                class="w-full justify-start gap-3"
                (click)="navigateTo('fuel')"
              >
                <lucide-icon [img]="FuelIcon" class="w-5 h-5 text-amber-600" />
                <span>Registrar Tanqueo</span>
              </rtp-button>
              <rtp-button
                variant="outline"
                class="w-full justify-start gap-3"
                (click)="navigateTo('documents')"
              >
                <lucide-icon
                  [img]="FileTextIcon"
                  class="w-5 h-5 text-purple-600"
                />
                <span>Documentación</span>
              </rtp-button>
              <rtp-button
                variant="outline"
                class="w-full justify-start gap-3"
                (click)="navigateTo('alerts')"
              >
                <lucide-icon
                  [img]="AlertTriangleIcon"
                  class="w-5 h-5 text-red-600"
                />
                <span>Ver Alertas</span>
              </rtp-button>
            </div>
          </div>
        </rtp-card>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Recent Activity -->
        <rtp-card variant="outlined">
          <div class="p-6">
            <div class="flex items-center justify-between mb-6">
              <h2
                class="font-display font-semibold text-lg text-navy-950 dark:text-white"
              >
                Actividad Reciente
              </h2>
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="navigateTo('activity')"
              >
                Ver todo
                <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4" />
              </rtp-button>
            </div>
            <div class="space-y-4">
              @for (activity of recentActivity(); track activity.id) {
                <div
                  class="flex items-start gap-4 p-4 bg-navy-50 dark:bg-navy-800 rounded-lg"
                >
                  <div
                    class="w-10 h-10 rounded-lg flex items-center justify-center"
                    [class]="
                      'bg-' +
                      activity.color +
                      '-100 dark:bg-' +
                      activity.color +
                      '-900/30'
                    "
                  >
                    <lucide-icon
                      [img]="activity.icon"
                      class="w-5 h-5"
                      [class]="'text-' + activity.color + '-600'"
                    />
                  </div>
                  <div class="flex-1 min-w-0">
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ activity.title }}
                    </p>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ activity.description }}
                    </p>
                    <p class="text-xs text-navy-400 dark:text-navy-500 mt-1">
                      {{ formatRelativeTime(activity.timestamp) }}
                    </p>
                  </div>
                </div>
              } @empty {
                <div class="text-center py-8 text-navy-500 dark:text-navy-400">
                  <lucide-icon
                    [img]="ClockIcon"
                    class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                  />
                  <p>No hay actividad reciente</p>
                </div>
              }
            </div>
          </div>
        </rtp-card>

        <!-- Upcoming Events -->
        <rtp-card variant="outlined">
          <div class="p-6">
            <div class="flex items-center justify-between mb-6">
              <h2
                class="font-display font-semibold text-lg text-navy-950 dark:text-white"
              >
                Próximos Vencimientos
              </h2>
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="navigateTo('calendar')"
              >
                Ver calendario
                <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4" />
              </rtp-button>
            </div>
            <div class="space-y-4">
              @for (event of upcomingEvents(); track event.id) {
                <div
                  class="flex items-center justify-between p-4 bg-navy-50 dark:bg-navy-800 rounded-lg"
                >
                  <div class="flex items-center gap-4">
                    <div
                      class="w-10 h-10 rounded-lg flex items-center justify-center"
                      [class]="getEventPriorityBg(event.priority)"
                    >
                      <lucide-icon
                        [img]="getEventTypeIcon(event.type)"
                        class="w-5 h-5"
                        [class]="getEventPriorityText(event.priority)"
                      />
                    </div>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ event.title }}
                      </p>
                      <p class="text-sm text-navy-500 dark:text-navy-400">
                        @if (event.vehicle) {
                          <span>{{ event.vehicle }}</span>
                        }
                        @if (event.driver) {
                          <span class="mx-1">•</span>
                          <span>{{ event.driver }}</span>
                        }
                      </p>
                    </div>
                  </div>
                  <div class="text-right">
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ formatDate(event.date) }}
                    </p>
                    <span
                      class="badge"
                      [class]="getEventPriorityBadge(event.priority)"
                      >{{ getEventPriorityLabel(event.priority) }}</span
                    >
                  </div>
                </div>
              } @empty {
                <div class="text-center py-8 text-navy-500 dark:text-navy-400">
                  <lucide-icon
                    [img]="CalendarIcon"
                    class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                  />
                  <p>No hay eventos próximos</p>
                </div>
              }
            </div>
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
export class DashboardComponent implements OnInit {
  readonly TruckIcon = Truck;
  readonly UsersIcon = Users;
  readonly FuelIcon = Fuel;
  readonly WrenchIcon = Wrench;
  readonly DollarSignIcon = DollarSign;
  readonly TrendingUpIcon = TrendingUp;
  readonly TrendingDownIcon = TrendingDown;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly PackageIcon = Package;
  readonly MapPinIcon = MapPin;
  readonly ClockIcon = Clock;
  readonly CalendarIcon = Calendar;
  readonly BarChartIcon = BarChart2;
  readonly GaugeIcon = Gauge;
  readonly TargetIcon = Target;
  readonly FlagIcon = Flag;
  readonly ZapIcon = Zap;
  readonly Building2Icon = Building2;
  readonly ShieldIcon = Shield;
  readonly CreditCardIcon = CreditCard;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronRightIcon = ChevronRight;
  readonly FileTextIcon = FileText;

  ngOnInit() {
    // Initialize dashboard data
  }

  metrics = signal<DashboardMetric[]>([
    {
      id: "total-vehicles",
      label: "Total Vehículos",
      value: 42,
      change: 5,
      changeLabel: "vs mes anterior",
      icon: Truck,
      color: "amber",
      trend: "up",
    },
    {
      id: "active-drivers",
      label: "Conductores Activos",
      value: 38,
      change: 2,
      changeLabel: "vs mes anterior",
      icon: Users,
      color: "green",
      trend: "up",
    },
    {
      id: "fuel-efficiency",
      label: "Eficiencia Combustible",
      value: "3.2 km/L",
      change: -0.1,
      changeLabel: "vs mes anterior",
      icon: Fuel,
      color: "blue",
      trend: "down",
    },
    {
      id: "pending-maintenance",
      label: "Mantenimientos Pendientes",
      value: 7,
      change: -3,
      changeLabel: "vs mes anterior",
      icon: Wrench,
      color: "red",
      trend: "up",
    },
    {
      id: "monthly-cost",
      label: "Coste Mensual",
      value: "€45,230",
      change: 2.5,
      changeLabel: "vs mes anterior",
      icon: DollarSign,
      color: "purple",
      trend: "down",
    },
    {
      id: "co2-emissions",
      label: "Emisiones CO₂",
      value: "12.5 t",
      change: -1.2,
      changeLabel: "vs mes anterior",
      icon: TrendingDown,
      color: "green",
      trend: "up",
    },
    {
      id: "alerts-active",
      label: "Alertas Activas",
      value: 12,
      change: 4,
      changeLabel: "vs ayer",
      icon: AlertTriangle,
      color: "red",
      trend: "down",
    },
    {
      id: "documents-valid",
      label: "Documentos Válidos",
      value: "94%",
      change: 1,
      changeLabel: "vs mes anterior",
      icon: CheckCircle,
      color: "green",
      trend: "up",
    },
  ]);

  fleetStatus = signal({
    active: 35,
    maintenance: 5,
    alerts: 12,
    efficiency: 3.2,
  });

  vehiclesByType = signal([
    { type: "truck", label: "Camiones", count: 28 },
    { type: "van", label: "Furgonetas", count: 8 },
    { type: "bus", label: "Autobuses", count: 4 },
    { type: "car", label: "Turismos", count: 2 },
  ]);

  recentActivity = signal<RecentActivity[]>([
    {
      id: "ACT-001",
      type: "vehicle",
      title: "Nuevo vehículo registrado",
      description: "IVECO Stralis 460 - ABC-1234",
      timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      icon: Truck,
      color: "amber",
    },
    {
      id: "ACT-002",
      type: "maintenance",
      title: "Mantenimiento completado",
      description: "Cambio de aceite y filtros - VEH-001",
      timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
      icon: Wrench,
      color: "green",
    },
    {
      id: "ACT-003",
      type: "fuel",
      title: "Tanqueo registrado",
      description: "680L Diésel - €0.98/L - VEH-001",
      timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      icon: Fuel,
      color: "blue",
    },
    {
      id: "ACT-004",
      type: "alert",
      title: "Alerta de velocidad",
      description: "VEH-003 excedió límite en A-2",
      timestamp: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      icon: AlertTriangle,
      color: "red",
    },
    {
      id: "ACT-005",
      type: "driver",
      title: "Nuevo conductor asignado",
      description: "Ana Martín asignada a VEH-004",
      timestamp: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      icon: Users,
      color: "purple",
    },
    {
      id: "ACT-006",
      type: "document",
      title: "Documento renovado",
      description: "Seguro VEH-002 renovado hasta 2025",
      timestamp: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      icon: FileText,
      color: "blue",
    },
  ]);

  upcomingEvents = signal<UpcomingEvent[]>([
    {
      id: "EVT-001",
      title: "ITV Vehículo ABC-1234",
      type: "inspection",
      date: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      vehicle: "ABC-1234",
      priority: "high",
    },
    {
      id: "EVT-002",
      title: "Seguro VEH-002 vence",
      type: "insurance",
      date: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000).toISOString(),
      vehicle: "XYZ-789",
      priority: "high",
    },
    {
      id: "EVT-003",
      title: "Mantenimiento preventivo 10k km",
      type: "maintenance",
      date: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString(),
      vehicle: "TRK-222",
      priority: "medium",
    },
    {
      id: "EVT-004",
      title: "Licencia conductor DRV-003",
      type: "license",
      date: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
      driver: "Carlos López",
      priority: "high",
    },
    {
      id: "EVT-005",
      title: "Formación ADR María García",
      type: "training",
      date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      driver: "María García",
      priority: "medium",
    },
  ]);

  refreshDashboard() {
    console.log("Refresh dashboard");
  }

  navigateTo(route: string) {
    console.log("Navigate to", route);
  }

  formatDate(dateStr: string): string {
    try {
      return new Date(dateStr).toLocaleDateString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
    } catch {
      return dateStr;
    }
  }

  formatRelativeTime(dateStr: string): string {
    try {
      const date = new Date(dateStr);
      const now = new Date();
      const diffMs = now.getTime() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffMins < 1) return "Hace un momento";
      if (diffMins < 60) return `Hace ${diffMins} min`;
      if (diffHours < 24) return `Hace ${diffHours} h`;
      if (diffDays < 7) return `Hace ${diffDays} d`;
      return this.formatDate(dateStr);
    } catch {
      return dateStr;
    }
  }

  getVehicleTypeIcon(type: string) {
    const icons: Record<string, any> = {
      truck: this.TruckIcon,
      van: this.PackageIcon,
      bus: this.UsersIcon,
      car: this.CreditCardIcon,
    };
    return icons[type] || this.TruckIcon;
  }

  getEventTypeIcon(type: string) {
    const icons: Record<string, any> = {
      maintenance: this.WrenchIcon,
      inspection: this.CalendarIcon,
      insurance: this.ShieldIcon,
      license: this.CreditCardIcon,
      training: this.UsersIcon,
    };
    return icons[type] || this.CalendarIcon;
  }

  getEventPriorityBg(priority: string): string {
    const classes: Record<string, string> = {
      high: "bg-red-100 dark:bg-red-900/30",
      medium: "bg-amber-100 dark:bg-amber-900/30",
      low: "bg-green-100 dark:bg-green-900/30",
    };
    return classes[priority] || "bg-blue-100 dark:bg-blue-900/30";
  }

  getEventPriorityText(priority: string): string {
    const classes: Record<string, string> = {
      high: "text-red-600",
      medium: "text-amber-600",
      low: "text-green-600",
    };
    return classes[priority] || "text-blue-600";
  }

  getEventPriorityBadge(priority: string): string {
    const classes: Record<string, string> = {
      high: "badge-error",
      medium: "badge-warning",
      low: "badge-success",
    };
    return classes[priority] || "badge-info";
  }

  getEventPriorityLabel(priority: string): string {
    const labels: Record<string, string> = {
      high: "Urgente",
      medium: "Media",
      low: "Baja",
    };
    return labels[priority] || priority;
  }
}
