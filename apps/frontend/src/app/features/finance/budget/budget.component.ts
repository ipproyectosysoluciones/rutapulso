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
  DollarSign,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  PieChart,
  BarChart2,
  TrendingUp,
  TrendingDown,
  Target,
  Flag,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type BudgetPeriod = "monthly" | "quarterly" | "yearly";
type BudgetStatus = "draft" | "active" | "closed" | "exceeded";
type BudgetCategory =
  | "fuel"
  | "maintenance"
  | "tires"
  | "insurance"
  | "taxes"
  | "salaries"
  | "rent"
  | "utilities"
  | "services"
  | "marketing"
  | "training"
  | "other";

interface Budget {
  id: string;
  name: string;
  period: BudgetPeriod;
  year: number;
  quarter?: number;
  month?: number;
  category: BudgetCategory;
  allocatedAmount: number;
  spentAmount: number;
  committedAmount: number;
  status: BudgetStatus;
  description: string;
  createdAt: string;
  updatedAt: string;
}

interface BudgetLine {
  id: string;
  budgetId: string;
  description: string;
  plannedAmount: number;
  actualAmount: number;
  variance: number;
  variancePercent: number;
}

@Component({
  selector: "rtp-finance-budget",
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
              Presupuestos
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Planifica y controla el gasto por categorías
            </p>
          </div>
        </div>
        <div class="flex gap-2">
          <rtp-button variant="primary" (click)="openCreateBudgetModal()">
            <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
            Nuevo presupuesto
          </rtp-button>
          <rtp-button variant="secondary" (click)="generateReport()">
            <lucide-icon [img]="DownloadIcon" class="w-4 h-4" />
            Exportar
          </rtp-button>
        </div>
      </div>

      <!-- Period Selector -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-4">
          <div class="flex flex-wrap items-center gap-4">
            <div class="flex items-center gap-2">
              <label
                class="text-sm font-medium text-navy-700 dark:text-navy-300"
                >Período:</label
              >
              <select
                [(ngModel)]="selectedPeriod"
                (ngModelChange)="onPeriodChange()"
                class="input w-auto"
              >
                <option value="monthly">Mensual</option>
                <option value="quarterly">Trimestral</option>
                <option value="yearly">Anual</option>
              </select>
            </div>
            <div
              class="flex items-center gap-2"
              *ngIf="selectedPeriod() !== 'yearly'"
            >
              <label
                class="text-sm font-medium text-navy-700 dark:text-navy-300"
                >{{
                  selectedPeriod() === "quarterly" ? "Trimestre" : "Mes"
                }}:</label
              >
              <select
                [(ngModel)]="selectedQuarter"
                class="input w-auto"
                *ngIf="selectedPeriod() === 'quarterly'"
              >
                <option value="1">Q1</option>
                <option value="2">Q2</option>
                <option value="3">Q3</option>
                <option value="4">Q4</option>
              </select>
              <select
                [(ngModel)]="selectedMonth"
                class="input w-auto"
                *ngIf="selectedPeriod() === 'monthly'"
              >
                <option value="1">Enero</option>
                <option value="2">Febrero</option>
                <option value="3">Marzo</option>
                <option value="4">Abril</option>
                <option value="5">Mayo</option>
                <option value="6">Junio</option>
                <option value="7">Julio</option>
                <option value="8">Agosto</option>
                <option value="9">Septiembre</option>
                <option value="10">Octubre</option>
                <option value="11">Noviembre</option>
                <option value="12">Diciembre</option>
              </select>
            </div>
            <div class="flex items-center gap-2">
              <label
                class="text-sm font-medium text-navy-700 dark:text-navy-300"
                >Año:</label
              >
              <select [(ngModel)]="selectedYear" class="input w-auto">
                <option value="2024">2024</option>
                <option value="2025">2025</option>
                <option value="2026">2026</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="DollarSignIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total presupuestado
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalAllocated()) }}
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
                [img]="TrendingUpIcon"
                class="w-6 h-6 text-blue-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total gastado
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalSpent()) }}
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
                Comprometido
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalCommitted()) }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg"
              [class]="
                budgetVariance() >= 0
                  ? 'bg-green-100 dark:bg-green-900/30'
                  : 'bg-red-100 dark:bg-red-900/30'
              "
            >
              <lucide-icon
                [img]="
                  budgetVariance() >= 0 ? TrendingUpIcon : TrendingDownIcon
                "
                [class]="
                  budgetVariance() >= 0
                    ? 'w-6 h-6 text-green-600'
                    : 'w-6 h-6 text-red-600'
                "
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Variación</p>
              <p
                class="font-display font-bold text-2xl"
                [class.text-green-600]="budgetVariance() >= 0"
                [class.text-red-600]="budgetVariance() < 0"
              >
                {{ formatCurrency(budgetVariance()) }} ({{
                  budgetVariancePercent()
                }}%)
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Budget Overview Chart -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <rtp-card variant="outlined">
          <div class="p-6">
            <h3
              class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-4 flex items-center gap-2"
            >
              <lucide-icon
                [img]="PieChartIcon"
                class="w-5 h-5 text-amber-500"
              />
              Distribución por categoría
            </h3>
            <div class="h-64 flex items-center justify-center">
              <div class="w-full max-w-md">
                <canvas id="budgetPieChart"></canvas>
              </div>
            </div>
          </div>
        </rtp-card>

        <rtp-card variant="outlined">
          <div class="p-6">
            <h3
              class="font-display font-semibold text-lg text-navy-950 dark:text-white mb-4 flex items-center gap-2"
            >
              <lucide-icon
                [img]="BarChartIcon"
                class="w-5 h-5 text-amber-500"
              />
              Presupuestado vs Gastado
            </h3>
            <div class="h-64 flex items-center justify-center">
              <div class="w-full max-w-md">
                <canvas id="budgetBarChart"></canvas>
              </div>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Budgets Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Presupuesto</th>
                <th>Categoría</th>
                <th>Período</th>
                <th>Asignado</th>
                <th>Gastado</th>
                <th>Comprometido</th>
                <th>Disponible</th>
                <th>% Ejecución</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (budget of paginatedBudgets(); track budget.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ budget.name }}
                    </p>
                    <p
                      class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                    >
                      {{ budget.id }}
                    </p>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getCategoryBadgeClass(budget.category)"
                    >
                      {{ getCategoryLabel(budget.category) }}
                    </span>
                  </td>
                  <td class="whitespace-nowrap">
                    {{ getPeriodLabel(budget) }}
                  </td>
                  <td class="font-mono">
                    {{ formatCurrency(budget.allocatedAmount) }}
                  </td>
                  <td class="font-mono text-blue-600">
                    {{ formatCurrency(budget.spentAmount) }}
                  </td>
                  <td class="font-mono text-amber-600">
                    {{ formatCurrency(budget.committedAmount) }}
                  </td>
                  <td
                    class="font-mono"
                    [class.text-green-600]="
                      budget.allocatedAmount -
                        budget.spentAmount -
                        budget.committedAmount >=
                      0
                    "
                    [class.text-red-600]="
                      budget.allocatedAmount -
                        budget.spentAmount -
                        budget.committedAmount <
                      0
                    "
                  >
                    {{
                      formatCurrency(
                        budget.allocatedAmount -
                          budget.spentAmount -
                          budget.committedAmount
                      )
                    }}
                  </td>
                  <td>
                    <div
                      class="w-24 h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden"
                    >
                      <div
                        class="h-full bg-amber-500 rounded-full"
                        [style.width.%]="getExecutionPercent(budget)"
                      ></div>
                    </div>
                    <span class="text-xs text-navy-600 dark:text-navy-400 ml-1"
                      >{{ getExecutionPercent(budget) }}%</span
                    >
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(budget.status)"
                    >
                      {{ getStatusLabel(budget.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewBudget(budget)"
                        aria-label="Ver presupuesto"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editBudget(budget)"
                        aria-label="Editar presupuesto"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewLines(budget)"
                        aria-label="Ver líneas"
                      >
                        <lucide-icon [img]="FileTextIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        text-error-600
                        hover:text-error-700
                        (click)="deleteBudget(budget)"
                        aria-label="Eliminar presupuesto"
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
                      [img]="FileTextIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron presupuestos</p>
                    <rtp-button
                      variant="primary"
                      class="mt-2"
                      (click)="openCreateBudgetModal()"
                    >
                      <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
                      Crear primer presupuesto
                    </rtp-button>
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
              Mostrando {{ (currentPage() - 1) * pageSize() + 1 }} -
              {{
                Math.min(currentPage() * pageSize(), filteredBudgets().length)
              }}
              de {{ filteredBudgets().length }}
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
export class BudgetComponent {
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
  readonly DollarSignIcon = DollarSign;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly PieChartIcon = PieChart;
  readonly BarChartIcon = BarChart2;
  readonly TrendingUpIcon = TrendingUp;
  readonly TrendingDownIcon = TrendingDown;
  readonly TargetIcon = Target;
  readonly FlagIcon = Flag;

  selectedPeriod = signal<BudgetPeriod>("monthly");
  selectedQuarter = signal(1);
  selectedMonth = signal(1);
  selectedYear = signal(2024);
  currentPage = signal(1);
  pageSize = 20;

  budgets = signal<Budget[]>([
    {
      id: "BUD-001",
      name: "Combustible flota mensual",
      period: "monthly",
      year: 2024,
      month: 12,
      category: "fuel",
      allocatedAmount: 45000,
      spentAmount: 38750,
      committedAmount: 5000,
      status: "active",
      description: "Presupuesto combustible diciembre 2024",
      createdAt: "2024-11-20",
      updatedAt: "2024-12-15",
    },
    {
      id: "BUD-002",
      name: "Mantenimiento preventivo Q4",
      period: "quarterly",
      year: 2024,
      quarter: 4,
      category: "maintenance",
      allocatedAmount: 120000,
      spentAmount: 85000,
      committedAmount: 15000,
      status: "active",
      description: "Mantenimiento preventivo Q4 2024",
      createdAt: "2024-09-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "BUD-003",
      name: "Neumáticos anual 2024",
      period: "yearly",
      year: 2024,
      category: "tires",
      allocatedAmount: 60000,
      spentAmount: 56000,
      committedAmount: 0,
      status: "active",
      description: "Renovación neumáticos flota",
      createdAt: "2024-01-10",
      updatedAt: "2024-12-01",
    },
    {
      id: "BUD-004",
      name: "Seguros flota 2024",
      period: "yearly",
      year: 2024,
      category: "insurance",
      allocatedAmount: 33000,
      spentAmount: 33000,
      committedAmount: 0,
      status: "closed",
      description: "Seguros RC y todo riesgo",
      createdAt: "2024-01-05",
      updatedAt: "2024-12-01",
    },
    {
      id: "BUD-005",
      name: "Impuestos circulación 2024",
      period: "yearly",
      year: 2024,
      category: "taxes",
      allocatedAmount: 3500,
      spentAmount: 3200,
      committedAmount: 0,
      status: "active",
      description: "Impuesto circulación 35 vehículos",
      createdAt: "2024-01-10",
      updatedAt: "2024-12-01",
    },
    {
      id: "BUD-006",
      name: "Nóminas conductores Diciembre",
      period: "monthly",
      year: 2024,
      month: 12,
      category: "salaries",
      allocatedAmount: 180000,
      spentAmount: 175000,
      committedAmount: 5000,
      status: "active",
      description: "Salarios y SS conductores",
      createdAt: "2024-11-25",
      updatedAt: "2024-12-15",
    },
    {
      id: "BUD-007",
      name: "Alquiler naves logísticas Q4",
      period: "quarterly",
      year: 2024,
      quarter: 4,
      category: "rent",
      allocatedAmount: 54000,
      spentAmount: 54000,
      committedAmount: 0,
      status: "closed",
      description: "Alquiler 3 naves Madrid",
      createdAt: "2024-09-20",
      updatedAt: "2024-12-01",
    },
    {
      id: "BUD-008",
      name: "Servicios básicos mensual",
      period: "monthly",
      year: 2024,
      month: 12,
      category: "utilities",
      allocatedAmount: 4500,
      spentAmount: 3800,
      committedAmount: 0,
      status: "active",
      description: "Electricidad, agua, internet",
      createdAt: "2024-11-28",
      updatedAt: "2024-12-10",
    },
  ]);

  filteredBudgets = computed(() => {
    return this.budgets()
      .filter((b) => {
        if (this.selectedPeriod() === "monthly") {
          return (
            b.period === "monthly" &&
            b.year === this.selectedYear() &&
            b.month === this.selectedMonth()
          );
        }
        if (this.selectedPeriod() === "quarterly") {
          return (
            b.period === "quarterly" &&
            b.year === this.selectedYear() &&
            b.quarter === this.selectedQuarter()
          );
        }
        return b.period === "yearly" && b.year === this.selectedYear();
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
      );
  });

  paginatedBudgets = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredBudgets().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredBudgets().length / this.pageSize),
  );

  totalAllocated = computed(() =>
    this.filteredBudgets().reduce((sum, b) => sum + b.allocatedAmount, 0),
  );
  totalSpent = computed(() =>
    this.filteredBudgets().reduce((sum, b) => sum + b.spentAmount, 0),
  );
  totalCommitted = computed(() =>
    this.filteredBudgets().reduce((sum, b) => sum + b.committedAmount, 0),
  );
  budgetVariance = computed(
    () => this.totalAllocated() - this.totalSpent() - this.totalCommitted(),
  );
  budgetVariancePercent = computed(() =>
    this.totalAllocated() > 0
      ? Math.round((this.budgetVariance() / this.totalAllocated()) * 100)
      : 0,
  );

  onPeriodChange() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  openCreateBudgetModal() {
    console.log("Create budget modal");
  }

  generateReport() {
    console.log("Generate report");
  }

  viewBudget(budget: Budget) {
    console.log("View budget", budget);
  }

  editBudget(budget: Budget) {
    console.log("Edit budget", budget);
  }

  viewLines(budget: Budget) {
    console.log("View budget lines", budget);
  }

  deleteBudget(budget: Budget) {
    console.log("Delete budget", budget);
  }

  getPeriodLabel(budget: Budget): string {
    if (budget.period === "monthly") {
      const months = [
        "Ene",
        "Feb",
        "Mar",
        "Abr",
        "May",
        "Jun",
        "Jul",
        "Ago",
        "Sep",
        "Oct",
        "Nov",
        "Dic",
      ];
      return `${months[budget.month! - 1]} ${budget.year}`;
    }
    if (budget.period === "quarterly") {
      return `Q${budget.quarter} ${budget.year}`;
    }
    return `${budget.year}`;
  }

  getExecutionPercent(budget: Budget): number {
    if (budget.allocatedAmount === 0) return 0;
    return Math.round(
      ((budget.spentAmount + budget.committedAmount) / budget.allocatedAmount) *
        100,
    );
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  getCategoryBadgeClass(category: BudgetCategory): string {
    const classes: Record<BudgetCategory, string> = {
      fuel: "badge-warning",
      maintenance: "badge-success",
      tires: "badge-warning",
      insurance: "badge-info",
      taxes: "badge-error",
      salaries: "badge-info",
      rent: "badge-warning",
      utilities: "badge-info",
      services: "badge-info",
      marketing: "badge-info",
      training: "badge-info",
      other: "badge-neutral",
    };
    return classes[category];
  }

  getCategoryLabel(category: BudgetCategory): string {
    const labels: Record<BudgetCategory, string> = {
      fuel: "Combustible",
      maintenance: "Mantenimiento",
      tires: "Neumáticos",
      insurance: "Seguros",
      taxes: "Impuestos",
      salaries: "Nóminas",
      rent: "Alquileres",
      utilities: "Servicios básicos",
      services: "Servicios",
      marketing: "Marketing",
      training: "Formación",
      other: "Otros",
    };
    return labels[category];
  }

  getStatusBadgeClass(status: BudgetStatus): string {
    const classes: Record<BudgetStatus, string> = {
      draft: "badge-neutral",
      active: "badge-success",
      closed: "badge-info",
      exceeded: "badge-error",
    };
    return classes[status];
  }

  getStatusLabel(status: BudgetStatus): string {
    const labels: Record<BudgetStatus, string> = {
      draft: "Borrador",
      active: "Activo",
      closed: "Cerrado",
      exceeded: "Excedido",
    };
    return labels[status];
  }
}
