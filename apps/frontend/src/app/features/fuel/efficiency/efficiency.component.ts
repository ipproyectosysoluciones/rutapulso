import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Plus,
  Search,
  Filter,
  Calendar,
  Download,
  Eye,
  Edit,
  Trash2,
  FileText,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Truck as TruckIcon,
  BarChart2,
  TrendingUp,
  TrendingDown,
  Target,
  Flag,
  Zap,
  DollarSign,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

interface FuelEfficiencyRecord {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  vehicleModel: string;
  period: string;
  periodStart: string;
  periodEnd: string;
  totalDistance: number;
  totalFuel: number;
  efficiency: number;
  unit: "km/l" | "mpg" | "l/100km";
  averageConsumption: number;
  co2Emissions: number;
  costPerKm: number;
  trend: "improving" | "stable" | "worsening";
  notes: string;
  createdAt: string;
  updatedAt: string;
}

interface FleetEfficiencySummary {
  totalVehicles: number;
  averageEfficiency: number;
  totalDistance: number;
  totalFuel: number;
  totalCost: number;
  co2Emissions: number;
  costPerKm: number;
  bestVehicle: { id: string; plate: string; efficiency: number };
  worstVehicle: { id: string; plate: string; efficiency: number };
}

@Component({
  selector: "rtp-fuel-efficiency",
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    LucideAngularModule,
    CardComponent,
    ButtonComponent,
    InputComponent,
  ],
  template: `
    <div class="container mx-auto px-4 py-8 max-w-7xl">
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
              Eficiencia de Combustible
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Análisis de consumo y rendimiento de la flota
            </p>
          </div>
        </div>
        <div class="flex gap-2">
          <rtp-button variant="secondary" (click)="generateReport()">
            <lucide-icon [img]="DownloadIcon" class="w-4 h-4" />
            Exportar reporte
          </rtp-button>
          <rtp-button variant="primary" (click)="openCreateRecordModal()">
            <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
            Nuevo registro
          </rtp-button>
        </div>
      </div>

      <!-- Fleet Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="TruckIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Vehículos analizados
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ summary().totalVehicles }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="TrendingUpIcon"
                class="w-6 h-6 text-green-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Eficiencia media
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ summary().averageEfficiency.toFixed(1) }} km/L
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="DollarSignIcon"
                class="w-6 h-6 text-blue-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Coste por km
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(summary().costPerKm) }}/km
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="FlagIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                CO₂ emitido
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatNumber(summary().co2Emissions) }} kg
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Best/Worst Performers -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4 mb-4">
            <div
              class="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="TrendingUpIcon"
                class="w-5 h-5 text-green-600"
              />
            </div>
            <div>
              <h3
                class="font-display font-semibold text-lg text-navy-950 dark:text-white"
              >
                Mejor rendimiento
              </h3>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Vehículo más eficiente
              </p>
            </div>
          </div>
          <div
            class="flex items-center justify-between p-4 bg-green-50 dark:bg-green-900/20 rounded-lg"
          >
            <div>
              <p
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ summary().bestVehicle.plate }}
              </p>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                {{ summary().bestVehicle.efficiency.toFixed(1) }} km/L
              </p>
            </div>
            <lucide-icon
              [img]="TrendingUpIcon"
              class="w-8 h-8 text-green-600"
            />
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4 mb-4">
            <div
              class="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="TrendingDownIcon"
                class="w-5 h-5 text-red-600"
              />
            </div>
            <div>
              <h3
                class="font-display font-semibold text-lg text-navy-950 dark:text-white"
              >
                Peor rendimiento
              </h3>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Vehículo menos eficiente
              </p>
            </div>
          </div>
          <div
            class="flex items-center justify-between p-4 bg-red-50 dark:bg-red-900/20 rounded-lg"
          >
            <div>
              <p
                class="font-display font-bold text-xl text-navy-950 dark:text-white"
              >
                {{ summary().worstVehicle.plate }}
              </p>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                {{ summary().worstVehicle.efficiency.toFixed(1) }} km/L
              </p>
            </div>
            <lucide-icon
              [img]="TrendingDownIcon"
              class="w-8 h-8 text-red-600"
            />
          </div>
        </rtp-card>
      </div>

      <!-- Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar vehículo..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterRecords()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="vehicleFilter"
                (ngModelChange)="filterRecords()"
              >
                <option value="">Todos los vehículos</option>
                @for (v of vehicles(); track v.id) {
                  <option [value]="v.id">{{ v.plate }} - {{ v.model }}</option>
                }
              </select>
              <select
                class="input"
                [(ngModel)]="periodFilter"
                (ngModelChange)="filterRecords()"
              >
                <option value="">Todos los períodos</option>
                <option value="daily">Diario</option>
                <option value="weekly">Semanal</option>
                <option value="monthly">Mensual</option>
                <option value="quarterly">Trimestral</option>
                <option value="yearly">Anual</option>
              </select>
              <div class="flex gap-2">
                <rtp-input
                  placeholder="Desde"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateFrom"
                  (ngModelChange)="filterRecords()"
                />
                <rtp-input
                  placeholder="Hasta"
                  type="date"
                  [leadingIcon]="CalendarIcon"
                  [(ngModel)]="dateTo"
                  (ngModelChange)="filterRecords()"
                />
              </div>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Efficiency Records Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Vehículo</th>
                <th>Período</th>
                <th>Distancia (km)</th>
                <th>Combustible (L)</th>
                <th>Eficiencia (km/L)</th>
                <th>Consumo (L/100km)</th>
                <th>CO₂ (kg)</th>
                <th>Coste/km</th>
                <th>Tendencia</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (record of paginatedRecords(); track record.id) {
                <tr>
                  <td>
                    <div class="flex items-center gap-3">
                      <div
                        class="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                      >
                        <lucide-icon
                          [img]="TruckIcon"
                          class="w-5 h-5 text-amber-600"
                        />
                      </div>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ record.vehiclePlate }}
                        </p>
                        <p class="text-sm text-navy-500 dark:text-navy-400">
                          {{ record.vehicleModel }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="whitespace-nowrap">{{ record.period }}</td>
                  <td class="font-mono">
                    {{ formatNumber(record.totalDistance) }}
                  </td>
                  <td class="font-mono">
                    {{ formatNumber(record.totalFuel) }} L
                  </td>
                  <td
                    class="font-mono font-bold"
                    [class.text-green-600]="record.efficiency >= 3"
                    [class.text-red-600]="record.efficiency < 2"
                  >
                    {{ record.efficiency.toFixed(1) }}
                  </td>
                  <td class="font-mono">
                    {{ record.averageConsumption.toFixed(1) }}
                  </td>
                  <td class="font-mono">
                    {{ formatNumber(record.co2Emissions) }} kg
                  </td>
                  <td class="font-mono">
                    {{ formatCurrency(record.costPerKm) }}/km
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTrendBadgeClass(record.trend)"
                    >
                      <lucide-icon
                        [img]="getTrendIcon(record.trend)"
                        class="w-3 h-3 mr-1"
                      />
                      {{ getTrendLabel(record.trend) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewRecord(record)"
                        aria-label="Ver detalle"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editRecord(record)"
                        aria-label="Editar registro"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteRecord(record)"
                        aria-label="Eliminar registro"
                      >
                        <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                      </rtp-button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="10"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="BarChartIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron registros de eficiencia</p>
                    @if (searchTerm() || vehicleFilter() || periodFilter()) {
                      <p class="text-sm mt-1">Intenta ajustar los filtros</p>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        @if (totalPages() > 1) {
          <div
            class="p-4 border-t border-navy-200 dark:border-navy-700 flex items-center justify-between"
          >
            <p class="text-sm text-navy-600 dark:text-navy-400">
              Mostrando {{ (currentPage() - 1) * pageSize + 1 }} -
              {{ Math.min(currentPage() * pageSize, filteredRecords().length) }}
              de {{ filteredRecords().length }}
            </p>
            <div class="flex gap-2">
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="prevPage()"
                [disabled]="currentPage() === 1"
              >
                <lucide-icon [img]="ChevronLeftIcon" class="w-4 h-4" />
              </rtp-button>
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="nextPage()"
                [disabled]="currentPage() === totalPages()"
              >
                <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4" />
              </rtp-button>
            </div>
          </div>
        }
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
export class EfficiencyComponent {
  readonly TruckIcon = Truck;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly FilterIcon = Filter;
  readonly CalendarIcon = Calendar;
  readonly DownloadIcon = Download;
  readonly EyeIcon = Eye;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;
  readonly FileTextIcon = FileText;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly BarChartIcon = BarChart2;
  readonly TrendingUpIcon = TrendingUp;
  readonly TrendingDownIcon = TrendingDown;
  readonly TargetIcon = Target;
  readonly FlagIcon = Flag;
  readonly ZapIcon = Zap;
  readonly DollarSignIcon = DollarSign;

  searchTerm = signal("");
  vehicleFilter = signal("");
  periodFilter = signal<
    "daily" | "weekly" | "monthly" | "quarterly" | "yearly" | ""
  >("");
  dateFrom = signal("");
  dateTo = signal("");
  currentPage = signal(1);
  pageSize = 20;

  vehicles = signal([
    {
      id: "VEH-001",
      plate: "ABC-1234",
      model: "IVECO Stralis",
      brand: "IVECO",
    },
    { id: "VEH-002", plate: "XYZ-789", model: "MAN TGX", brand: "MAN" },
    { id: "VEH-003", plate: "FLT-005", model: "Scania R450", brand: "Scania" },
    { id: "VEH-004", plate: "TRK-222", model: "Volvo FH", brand: "Volvo" },
    { id: "VEH-005", plate: "LOG-001", model: "DAF XF", brand: "DAF" },
  ]);

  efficiencyRecords = signal([
    {
      id: "EFF-001",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      vehicleModel: "IVECO Stralis",
      period: "Diciembre 2024",
      periodStart: "2024-12-01",
      periodEnd: "2024-12-15",
      totalDistance: 2450,
      totalFuel: 680,
      efficiency: 3.6,
      unit: "km/l",
      averageConsumption: 27.8,
      co2Emissions: 1820,
      costPerKm: 0.98,
      trend: "improving",
      notes: "Mejora tras mantenimiento",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "EFF-002",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      vehicleModel: "MAN TGX",
      period: "Diciembre 2024",
      periodStart: "2024-12-01",
      periodEnd: "2024-12-15",
      totalDistance: 1890,
      totalFuel: 520,
      efficiency: 3.63,
      unit: "km/l",
      averageConsumption: 27.5,
      co2Emissions: 1395,
      costPerKm: 0.95,
      trend: "stable",
      notes: "Rendimiento estable",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "EFF-003",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      vehicleModel: "Scania R450",
      period: "Diciembre 2024",
      periodStart: "2024-12-01",
      periodEnd: "2024-12-15",
      totalDistance: 3200,
      totalFuel: 1100,
      efficiency: 2.91,
      unit: "km/l",
      averageConsumption: 34.4,
      co2Emissions: 2950,
      costPerKm: 1.12,
      trend: "worsening",
      notes: "Revisar filtro aire",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "EFF-004",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      vehicleModel: "Volvo FH",
      period: "Diciembre 2024",
      periodStart: "2024-12-01",
      periodEnd: "2024-12-15",
      totalDistance: 2100,
      totalFuel: 580,
      efficiency: 3.62,
      unit: "km/l",
      averageConsumption: 27.6,
      co2Emissions: 1555,
      costPerKm: 0.97,
      trend: "improving",
      notes: "Nuevo filtro combustible",
      createdAt: "2024-12-15",
      updatedAt: "2024-12-15",
    },
  ]);

  filteredRecords = computed(() => {
    let result = this.efficiencyRecords();
    const term = this.searchTerm().toLowerCase();
    const vehicle = this.vehicleFilter();
    const period = this.periodFilter();
    const from = this.dateFrom() ? new Date(this.dateFrom()) : null;
    const to = this.dateTo() ? new Date(this.dateTo()) : null;

    if (term) {
      result = result.filter(
        (r: any) =>
          r.vehiclePlate.toLowerCase().includes(term) ||
          r.vehicleModel.toLowerCase().includes(term) ||
          r.id.toLowerCase().includes(term),
      );
    }
    if (vehicle) {
      result = result.filter((r: any) => r.vehicleId === vehicle);
    }
    if (period) {
      result = result.filter((r: any) => r.period === period);
    }
    if (from) {
      result = result.filter((r: any) => new Date(r.periodStart) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((r: any) => new Date(r.periodEnd) <= toEnd);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.periodEnd).getTime() - new Date(a.periodEnd).getTime(),
    );
  });

  paginatedRecords = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredRecords().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredRecords().length / this.pageSize),
  );

  summary = computed(() => {
    const records = this.efficiencyRecords();
    if (records.length === 0)
      return {
        totalVehicles: 0,
        averageEfficiency: 0,
        totalDistance: 0,
        totalFuel: 0,
        totalCost: 0,
        co2Emissions: 0,
        costPerKm: 0,
        bestVehicle: { id: "", plate: "", efficiency: 0 },
        worstVehicle: { id: "", plate: "", efficiency: 0 },
      };

    const totalDistance = records.reduce(
      (sum: number, r: any) => sum + r.totalDistance,
      0,
    );
    const totalFuel = records.reduce(
      (sum: number, r: any) => sum + r.totalFuel,
      0,
    );
    const totalCost = records.reduce(
      (sum: number, r: any) => sum + r.totalDistance * r.costPerKm,
      0,
    );
    const averageCostPerKm = totalDistance > 0 ? totalCost / totalDistance : 0;
    const co2Emissions = records.reduce(
      (sum: number, r: any) => sum + r.co2Emissions,
      0,
    );
    const averageEfficiency = totalFuel > 0 ? totalDistance / totalFuel : 0;

    const best = records.reduce((best: any, r: any) =>
      r.efficiency > best.efficiency ? r : best,
    );
    const worst = records.reduce((worst: any, r: any) =>
      r.efficiency < worst.efficiency ? r : worst,
    );

    return {
      totalVehicles: records.length,
      averageEfficiency,
      totalDistance,
      totalFuel,
      totalCost,
      co2Emissions,
      costPerKm: averageCostPerKm || 0,
      bestVehicle: {
        id: best.id,
        plate: best.vehiclePlate,
        efficiency: best.efficiency,
      },
      worstVehicle: {
        id: worst.id,
        plate: worst.vehiclePlate,
        efficiency: worst.efficiency,
      },
    };
  });

  filterRecords() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateRecordModal() {
    console.log("Create record modal");
  }

  generateReport() {
    console.log("Generate report");
  }

  viewRecord(record: any) {
    console.log("View record", record);
  }

  editRecord(record: any) {
    console.log("Edit record", record);
  }

  deleteRecord(record: any) {
    console.log("Delete record", record);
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

  formatNumber(num: number): string {
    return new Intl.NumberFormat("es-ES").format(num);
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
    }).format(amount);
  }

  getTrendBadgeClass(trend: string): string {
    const classes: Record<string, string> = {
      improving: "badge-success",
      stable: "badge-info",
      worsening: "badge-error",
    };
    return classes[trend] || "badge-neutral";
  }

  getTrendIcon(trend: string) {
    const icons: Record<string, any> = {
      improving: this.TrendingUpIcon,
      stable: this.TargetIcon,
      worsening: this.TrendingDownIcon,
    };
    return icons[trend] || this.TargetIcon;
  }

  getTrendLabel(trend: string): string {
    const labels: Record<string, string> = {
      improving: "Mejorando",
      stable: "Estable",
      worsening: "Empeorando",
    };
    return labels[trend] || trend;
  }
}
