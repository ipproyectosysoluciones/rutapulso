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
  Check,
  X,
  AlertTriangle,
  RefreshCw,
  FileText,
  CreditCard,
  Banknote,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  CheckCircle2,
  XCircle,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type ReconciliationStatus =
  "pending" | "matched" | "unmatched" | "partial" | "ignored" | "cancelled";
type TransactionSource = "bank" | "internal" | "card" | "cash";

interface BankTransaction {
  id: string;
  date: string;
  description: string;
  amount: number;
  source: TransactionSource;
  reference: string;
  balance: number;
  reconciled: boolean;
}

interface InternalTransaction {
  id: string;
  date: string;
  type: "income" | "expense";
  category: string;
  description: string;
  amount: number;
  status: string;
  reference: string;
}

interface ReconciliationMatch {
  id: string;
  bankTransactionId: string;
  internalTransactionId: string;
  matchType: "exact" | "fuzzy" | "manual";
  confidence: number;
  status: ReconciliationStatus;
  createdAt: string;
  reviewedBy?: string;
}

@Component({
  selector: "rtp-finance-reconciliation",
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
              Conciliación Bancaria
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Concilia movimientos bancarios con registros internos
            </p>
          </div>
        </div>
        <div class="flex gap-2">
          <rtp-button variant="primary" (click)="importBankStatement()">
            <lucide-icon [img]="UploadIcon" class="w-4 h-4" />
            Importar extracto
          </rtp-button>
          <rtp-button variant="secondary" (click)="autoMatch()">
            <lucide-icon [img]="RefreshIcon" class="w-4 h-4" />
            Conciliación automática
          </rtp-button>
        </div>
      </div>

      <!-- Summary Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="BanknoteIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Movimientos bancarios
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ bankTransactions().length }}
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
                [img]="CheckCircleIcon"
                class="w-6 h-6 text-green-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Conciliados
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ matchedCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="AlertTriangleIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Sin conciliar
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ unmatchedCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="XCircleIcon" class="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Discrepancias
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ discrepancyAmount() | currency: "EUR" }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Tabs -->
      <div class="mb-6 border-b border-navy-200 dark:border-navy-700">
        <nav class="flex gap-4" aria-label="Pestañas de conciliación">
          @for (tab of tabs; track tab.id) {
            <button
              type="button"
              class="py-3 px-4 border-b-2 font-medium text-sm transition-colors
                {{
                activeTab() === tab.id
                  ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                  : 'border-transparent text-navy-500 dark:text-navy-400 hover:text-navy-700 dark:hover:text-navy-300'
              }}"
              (click)="setActiveTab(tab.id)"
            >
              {{ tab.label }}
              <span
                class="ml-2 px-2 py-0.5 text-xs rounded-full bg-navy-100 dark:bg-navy-800"
                >{{ tab.count() }}</span
              >
            </button>
          }
        </nav>
      </div>

      <!-- Bank Transactions Tab -->
      @if (activeTab() === "bank") {
        <!-- Filters -->
        <rtp-card variant="outlined" class="mb-6">
          <div class="p-4">
            <div class="flex flex-col md:flex-row gap-4">
              <rtp-input
                placeholder="Buscar en extracto..."
                [leadingIcon]="SearchIcon"
                [(ngModel)]="bankSearchTerm"
                (ngModelChange)="filterBankTransactions()"
                class="flex-1"
              />
              <div class="flex flex-wrap gap-2">
                <select
                  class="input"
                  [(ngModel)]="bankSourceFilter"
                  (ngModelChange)="filterBankTransactions()"
                >
                  <option value="">Todas las fuentes</option>
                  <option value="bank">Banco</option>
                  <option value="card">Tarjeta</option>
                  <option value="cash">Efectivo</option>
                </select>
                <div class="flex gap-2">
                  <rtp-input
                    placeholder="Desde"
                    type="date"
                    [leadingIcon]="CalendarIcon"
                    [(ngModel)]="bankDateFrom"
                    (ngModelChange)="filterBankTransactions()"
                  />
                  <rtp-input
                    placeholder="Hasta"
                    type="date"
                    [leadingIcon]="CalendarIcon"
                    [(ngModel)]="bankDateTo"
                    (ngModelChange)="filterBankTransactions()"
                  />
                </div>
              </div>
            </div>
          </div>
        </rtp-card>

        <!-- Bank Transactions Table -->
        <rtp-card variant="outlined">
          <div class="overflow-x-auto">
            <table class="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Descripción</th>
                  <th>Importe</th>
                  <th>Origen</th>
                  <th>Referencia</th>
                  <th>Saldo</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (tx of paginatedBankTransactions(); track tx.id) {
                  <tr>
                    <td class="whitespace-nowrap">{{ formatDate(tx.date) }}</td>
                    <td class="max-w-xs truncate">{{ tx.description }}</td>
                    <td
                      class="font-mono font-medium"
                      [class.text-green-600]="tx.amount > 0"
                      [class.text-red-600]="tx.amount < 0"
                    >
                      {{ tx.amount > 0 ? "+" : ""
                      }}{{ formatCurrency(tx.amount) }}
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class]="getSourceBadgeClass(tx.source)"
                      >
                        {{ getSourceLabel(tx.source) }}
                      </span>
                    </td>
                    <td
                      class="font-mono text-sm text-navy-500 dark:text-navy-400"
                    >
                      {{ tx.reference }}
                    </td>
                    <td class="font-mono text-navy-600 dark:text-navy-400">
                      {{ formatCurrency(tx.balance) }}
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class]="getReconciliationBadgeClass(tx.reconciled)"
                      >
                        {{ tx.reconciled ? "Conciliado" : "Pendiente" }}
                      </span>
                    </td>
                    <td>
                      <div class="flex items-center gap-1">
                        @if (!tx.reconciled) {
                          <rtp-button
                            variant="ghost"
                            size="sm"
                            (click)="matchTransaction(tx)"
                            aria-label="Conciliar"
                          >
                            <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                          </rtp-button>
                        }
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="viewTransaction(tx)"
                          aria-label="Ver detalles"
                        >
                          <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                        </rtp-button>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="ignoreTransaction(tx)"
                          aria-label="Ignorar"
                        >
                          <lucide-icon [img]="XIcon" class="w-4 h-4" />
                        </rtp-button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td
                      colspan="8"
                      class="text-center py-8 text-navy-500 dark:text-navy-400"
                    >
                      <lucide-icon
                        [img]="BanknoteIcon"
                        class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                      />
                      <p>No se encontraron movimientos bancarios</p>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          @if (totalBankPages() > 1) {
            <div
              class="p-4 border-t border-navy-200 dark:border-navy-700 flex items-center justify-between"
            >
              <p class="text-sm text-navy-600 dark:text-navy-400">
                Página {{ bankCurrentPage() }} de {{ totalBankPages() }}
              </p>
              <div class="flex gap-2">
                <rtp-button
                  variant="ghost"
                  size="sm"
                  (click)="bankPrevPage()"
                  [disabled]="bankCurrentPage() === 1"
                >
                  <lucide-icon [img]="ChevronLeftIcon" class="w-4 h-4" />
                </rtp-button>
                <rtp-button
                  variant="ghost"
                  size="sm"
                  (click)="bankNextPage()"
                  [disabled]="bankCurrentPage() === totalBankPages()"
                >
                  <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4" />
                </rtp-button>
              </div>
            </div>
          }
        </rtp-card>
      }

      <!-- Matches Tab -->
      @if (activeTab() === "matches") {
        <rtp-card variant="outlined" class="mb-6">
          <div class="p-4">
            <div class="flex flex-col md:flex-row gap-4">
              <rtp-input
                placeholder="Buscar conciliaciones..."
                [leadingIcon]="SearchIcon"
                [(ngModel)]="matchSearchTerm"
                (ngModelChange)="filterMatches()"
                class="flex-1"
              />
              <select
                class="input"
                [(ngModel)]="matchStatusFilter"
                (ngModelChange)="filterMatches()"
              >
                <option value="">Todos los estados</option>
                <option value="matched">Conciliados</option>
                <option value="partial">Parciales</option>
                <option value="ignored">Ignorados</option>
              </select>
            </div>
          </div>
        </rtp-card>

        <rtp-card variant="outlined">
          <div class="overflow-x-auto">
            <table class="table">
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Movimiento bancario</th>
                  <th>Registro interno</th>
                  <th>Importe</th>
                  <th>Tipo coincidencia</th>
                  <th>Confianza</th>
                  <th>Estado</th>
                  <th>Revisado por</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (match of paginatedMatches(); track match.id) {
                  <tr>
                    <td class="whitespace-nowrap">
                      {{ formatDate(match.createdAt) }}
                    </td>
                    <td>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ getBankTxDesc(match.bankTransactionId) }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{
                            formatCurrency(
                              getBankTxAmount(match.bankTransactionId)
                            )
                          }}
                        </p>
                      </div>
                    </td>
                    <td>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ getInternalTxDesc(match.internalTransactionId) }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{
                            formatCurrency(
                              getInternalTxAmount(match.internalTransactionId)
                            )
                          }}
                        </p>
                      </div>
                    </td>
                    <td class="font-mono font-medium">
                      {{
                        formatCurrency(getBankTxAmount(match.bankTransactionId))
                      }}
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class]="getMatchTypeBadgeClass(match.matchType)"
                      >
                        {{ getMatchTypeLabel(match.matchType) }}
                      </span>
                    </td>
                    <td>
                      <div class="flex items-center gap-2">
                        <div
                          class="w-24 h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden"
                        >
                          <div
                            class="h-full bg-amber-500 rounded-full"
                            [style.width.%]="match.confidence"
                          ></div>
                        </div>
                        <span class="text-sm text-navy-600 dark:text-navy-400"
                          >{{ match.confidence }}%</span
                        >
                      </div>
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class]="getMatchStatusBadgeClass(match.status)"
                      >
                        {{ getMatchStatusLabel(match.status) }}
                      </span>
                    </td>
                    <td class="text-navy-600 dark:text-navy-400">
                      {{ match.reviewedBy || "-" }}
                    </td>
                    <td>
                      <div class="flex items-center gap-1">
                        @if (match.status === "matched") {
                          <rtp-button
                            variant="ghost"
                            size="sm"
                            (click)="unmatch(match)"
                            aria-label="Desconciliar"
                          >
                            <lucide-icon [img]="XIcon" class="w-4 h-4" />
                          </rtp-button>
                        }
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="viewMatch(match)"
                          aria-label="Ver detalles"
                        >
                          <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                        </rtp-button>
                      </div>
                    </td>
                  </tr>
                } @empty {
                  <tr>
                    <td
                      colspan="9"
                      class="text-center py-8 text-navy-500 dark:text-navy-400"
                    >
                      <lucide-icon
                        [img]="CheckCircleIcon"
                        class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                      />
                      <p>No se encontraron conciliaciones</p>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </rtp-card>
      }

      <!-- Unmatched Tab -->
      @if (activeTab() === "unmatched") {
        <rtp-card variant="outlined" class="mb-6">
          <div class="p-4">
            <div class="flex flex-col md:flex-row gap-4">
              <rtp-input
                placeholder="Buscar sin conciliar..."
                [leadingIcon]="SearchIcon"
                [(ngModel)]="unmatchedSearchTerm"
                (ngModelChange)="filterUnmatched()"
                class="flex-1"
              />
              <select
                class="input"
                [(ngModel)]="unmatchedSourceFilter"
                (ngModelChange)="filterUnmatched()"
              >
                <option value="">Todas las fuentes</option>
                <option value="bank">Banco</option>
                <option value="internal">Interno</option>
              </select>
            </div>
          </div>
        </rtp-card>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <!-- Unmatched Bank Transactions -->
          <rtp-card variant="outlined">
            <div class="p-4 mb-4">
              <h3
                class="font-display font-semibold text-navy-900 dark:text-white flex items-center gap-2"
              >
                <lucide-icon
                  [img]="BanknoteIcon"
                  class="w-5 h-5 text-blue-600"
                />
                Movimientos bancarios sin conciliar ({{ unmatchedBankCount() }})
              </h3>
            </div>
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Descripción</th>
                    <th>Importe</th>
                    <th>Origen</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  @for (tx of paginatedUnmatchedBank(); track tx.id) {
                    <tr>
                      <td>{{ formatDate(tx.date) }}</td>
                      <td class="max-w-xs truncate">{{ tx.description }}</td>
                      <td
                        class="font-mono"
                        [class.text-green-600]="tx.amount > 0"
                        [class.text-red-600]="tx.amount < 0"
                      >
                        {{ formatCurrency(tx.amount) }}
                      </td>
                      <td>
                        <span
                          class="badge"
                          [class]="getSourceBadgeClass(tx.source)"
                          >{{ getSourceLabel(tx.source) }}</span
                        >
                      </td>
                      <td>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="matchTransaction(tx)"
                        >
                          <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                        </rtp-button>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="5" class="text-center py-4 text-navy-500">
                        Todos conciliados
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </rtp-card>

          <!-- Unmatched Internal Transactions -->
          <rtp-card variant="outlined">
            <div class="p-4 mb-4">
              <h3
                class="font-display font-semibold text-navy-900 dark:text-white flex items-center gap-2"
              >
                <lucide-icon
                  [img]="FileTextIcon"
                  class="w-5 h-5 text-green-600"
                />
                Registros internos sin conciliar ({{
                  unmatchedInternalCount()
                }})
              </h3>
            </div>
            <div class="overflow-x-auto">
              <table class="table">
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Tipo</th>
                    <th>Categoría</th>
                    <th>Descripción</th>
                    <th>Importe</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  @for (tx of paginatedUnmatchedInternal(); track tx.id) {
                    <tr>
                      <td>{{ formatDate(tx.date) }}</td>
                      <td>
                        <span
                          class="badge"
                          [class.badge-success]="tx.type === 'income'"
                          [class.badge-error]="tx.type === 'expense'"
                          >{{
                            tx.type === "income" ? "Ingreso" : "Egreso"
                          }}</span
                        >
                      </td>
                      <td>{{ tx.category }}</td>
                      <td class="max-w-xs truncate">{{ tx.description }}</td>
                      <td
                        class="font-mono"
                        [class.text-green-600]="tx.type === 'income'"
                        [class.text-red-600]="tx.type === 'expense'"
                      >
                        {{ formatCurrency(tx.amount) }}
                      </td>
                      <td>
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="matchInternalTransaction(tx)"
                        >
                          <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                        </rtp-button>
                      </td>
                    </tr>
                  } @empty {
                    <tr>
                      <td colspan="6" class="text-center py-4 text-navy-500">
                        Todos conciliados
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </rtp-card>
        </div>
      }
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
export class ReconciliationComponent {
  readonly TruckIcon = Truck;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly FilterIcon = Filter;
  readonly CalendarIcon = Calendar;
  readonly DownloadIcon = Download;
  readonly EyeIcon = Eye;
  readonly CheckIcon = Check;
  readonly XIcon = X;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly RefreshIcon = RefreshCw;
  readonly FileTextIcon = FileText;
  readonly CreditCardIcon = CreditCard;
  readonly BanknoteIcon = Banknote;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly CheckCircleIcon = CheckCircle2;
  readonly XCircleIcon = XCircle;
  readonly UploadIcon = Truck; // placeholder
  readonly MatchIcon = Check; // placeholder

  activeTab = signal<"bank" | "matches" | "unmatched">("bank");
  bankSearchTerm = signal("");
  bankSourceFilter = signal<"bank" | "card" | "cash" | "">("");
  bankDateFrom = signal("");
  bankDateTo = signal("");
  bankCurrentPage = signal(1);
  bankPageSize = 15;

  matchSearchTerm = signal("");
  matchStatusFilter = signal<"matched" | "partial" | "ignored" | "">("");

  unmatchedSearchTerm = signal("");
  unmatchedSourceFilter = signal<"bank" | "internal" | "">("");

  tabs = [
    {
      id: "bank",
      label: "Extracto bancario",
      count: () => this.bankTransactions().length,
    },
    {
      id: "matches",
      label: "Conciliaciones",
      count: () => this.matches().length,
    },
    {
      id: "unmatched",
      label: "Sin conciliar",
      count: () => this.unmatchedBankCount() + this.unmatchedInternalCount(),
    },
  ];

  bankTransactions = signal<BankTransaction[]>([
    {
      id: "BTX-001",
      date: "2024-12-15",
      description: "Transferencia recibida - Cliente TransLogistics",
      amount: 15420.0,
      source: "bank",
      reference: "INV-2024-045",
      balance: 125430.5,
      reconciled: true,
    },
    {
      id: "BTX-002",
      date: "2024-12-14",
      description: "Pago tarjeta flota - Repsol",
      amount: -3875.5,
      source: "card",
      reference: "FUEL-2024-12-14",
      balance: 109955.0,
      reconciled: true,
    },
    {
      id: "BTX-003",
      date: "2024-12-13",
      description: "Transferencia proveedor Michelin",
      amount: -5600.0,
      source: "bank",
      reference: "PO-2024-234",
      balance: 113830.5,
      reconciled: true,
    },
    {
      id: "BTX-004",
      date: "2024-12-12",
      description: "Ingreso cliente FleetCorp",
      amount: 8900.0,
      source: "bank",
      reference: "INV-2024-046",
      balance: 119430.5,
      reconciled: false,
    },
    {
      id: "BTX-005",
      date: "2024-12-11",
      description: "Pago seguro Allianz",
      amount: -24500.0,
      source: "bank",
      reference: "INS-2025-001",
      balance: 94930.5,
      reconciled: false,
    },
    {
      id: "BTX-006",
      date: "2024-12-10",
      description: "Retirada efectivo caja",
      amount: -500.0,
      source: "cash",
      reference: "CASH-001",
      balance: 95430.5,
      reconciled: true,
    },
    {
      id: "BTX-007",
      date: "2024-12-09",
      description: "Transferencia cliente LogiTrans",
      amount: 12300.0,
      source: "bank",
      reference: "INV-2024-044",
      balance: 95930.5,
      reconciled: true,
    },
    {
      id: "BTX-008",
      date: "2024-12-08",
      description: "Pago taller Neumáticos Express",
      amount: -1240.0,
      source: "card",
      reference: "WO-2024-089",
      balance: 83630.5,
      reconciled: true,
    },
    {
      id: "BTX-009",
      date: "2024-12-07",
      description: "Impuesto circulación",
      amount: -3200.0,
      source: "bank",
      reference: "TAX-2025-001",
      balance: 84870.5,
      reconciled: false,
    },
    {
      id: "BTX-010",
      date: "2024-12-06",
      description: "Servicio urgente - pago efectivo",
      amount: 2100.0,
      source: "cash",
      reference: "INV-2024-043",
      balance: 88070.5,
      reconciled: true,
    },
  ]);

  internalTransactions = signal<InternalTransaction[]>([
    {
      id: "ITX-001",
      date: "2024-12-15",
      type: "income",
      category: "Servicios",
      description: "Factura TransLogistics Nov",
      amount: 15420.0,
      status: "completed",
      reference: "INV-2024-045",
    },
    {
      id: "ITX-002",
      date: "2024-12-14",
      type: "expense",
      category: "Combustible",
      description: "Repostaje flota Madrid",
      amount: 3875.5,
      status: "completed",
      reference: "FUEL-2024-12-14",
    },
    {
      id: "ITX-003",
      date: "2024-12-13",
      type: "expense",
      category: "Mantenimiento",
      description: "Cambio neumáticos ABC-1234",
      amount: 1240.0,
      status: "completed",
      reference: "WO-2024-089",
    },
    {
      id: "ITX-004",
      date: "2024-12-12",
      type: "income",
      category: "Servicios",
      description: "Contrato FleetCorp Dic",
      amount: 8900.0,
      status: "pending",
      reference: "INV-2024-046",
    },
    {
      id: "ITX-005",
      date: "2024-12-11",
      type: "expense",
      category: "Seguros",
      description: "Renovación seguro flota",
      amount: 24500.0,
      status: "pending",
      reference: "INS-2025-001",
    },
    {
      id: "ITX-006",
      date: "2024-12-10",
      type: "expense",
      category: "Neumáticos",
      description: "Compra 20 Michelin",
      amount: 5600.0,
      status: "completed",
      reference: "PO-2024-234",
    },
    {
      id: "ITX-007",
      date: "2024-12-09",
      type: "income",
      category: "Servicios",
      description: "Factura LogiTrans Nov",
      amount: 12300.0,
      status: "completed",
      reference: "INV-2024-044",
    },
    {
      id: "ITX-008",
      date: "2024-12-08",
      type: "expense",
      category: "Mantenimiento",
      description: "Revisión 50k XYZ-789",
      amount: 890.0,
      status: "completed",
      reference: "WO-2024-087",
    },
  ]);

  matches = signal<ReconciliationMatch[]>([
    {
      id: "MAT-001",
      bankTransactionId: "BTX-001",
      internalTransactionId: "ITX-001",
      matchType: "exact",
      confidence: 100,
      status: "matched",
      createdAt: "2024-12-15T10:05:00Z",
      reviewedBy: "admin@rutapulso.com",
    },
    {
      id: "MAT-002",
      bankTransactionId: "BTX-002",
      internalTransactionId: "ITX-002",
      matchType: "exact",
      confidence: 100,
      status: "matched",
      createdAt: "2024-12-14T10:05:00Z",
      reviewedBy: "admin@rutapulso.com",
    },
    {
      id: "MAT-003",
      bankTransactionId: "BTX-003",
      internalTransactionId: "ITX-006",
      matchType: "exact",
      confidence: 100,
      status: "matched",
      createdAt: "2024-12-13T10:05:00Z",
      reviewedBy: "admin@rutapulso.com",
    },
    {
      id: "MAT-004",
      bankTransactionId: "BTX-006",
      internalTransactionId: "ITX-008",
      matchType: "exact",
      confidence: 100,
      status: "matched",
      createdAt: "2024-12-10T10:05:00Z",
      reviewedBy: "admin@rutapulso.com",
    },
    {
      id: "MAT-005",
      bankTransactionId: "BTX-007",
      internalTransactionId: "ITX-007",
      matchType: "exact",
      confidence: 100,
      status: "matched",
      createdAt: "2024-12-09T10:05:00Z",
      reviewedBy: "admin@rutapulso.com",
    },
    {
      id: "MAT-006",
      bankTransactionId: "BTX-008",
      internalTransactionId: "ITX-003",
      matchType: "fuzzy",
      confidence: 85,
      status: "partial",
      createdAt: "2024-12-08T10:05:00Z",
    },
  ]);

  filteredBankTransactions = computed(() => {
    let result = this.bankTransactions();
    const term = this.bankSearchTerm().toLowerCase();
    const source = this.bankSourceFilter();
    const from = this.bankDateFrom() ? new Date(this.bankDateFrom()) : null;
    const to = this.bankDateTo() ? new Date(this.bankDateTo()) : null;

    if (term) {
      result = result.filter(
        (t) =>
          t.description.toLowerCase().includes(term) ||
          t.reference.toLowerCase().includes(term) ||
          t.id.toLowerCase().includes(term),
      );
    }
    if (source) {
      result = result.filter((t) => t.source === source);
    }
    if (from) {
      result = result.filter((t) => new Date(t.date) >= from);
    }
    if (to) {
      const toEnd = new Date(to);
      toEnd.setHours(23, 59, 59, 999);
      result = result.filter((t) => new Date(t.date) <= toEnd);
    }

    return result.sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    );
  });

  paginatedBankTransactions = computed(() => {
    const start = (this.bankCurrentPage() - 1) * this.bankPageSize;
    return this.filteredBankTransactions().slice(
      start,
      start + this.bankPageSize,
    );
  });

  totalBankPages = computed(() =>
    Math.ceil(this.filteredBankTransactions().length / this.bankPageSize),
  );

  matchedCount = computed(
    () => this.matches().filter((m) => m.status === "matched").length,
  );
  unmatchedCount = computed(
    () =>
      this.bankTransactions().filter((t) => !t.reconciled).length +
      this.internalTransactions().length -
      this.matches().length,
  );

  discrepancyAmount = computed(() => {
    const matchedBank = this.matches()
      .filter((m) => m.status === "matched")
      .reduce((sum, m) => sum + this.getBankTxAmount(m.bankTransactionId), 0);
    const matchedInternal = this.matches()
      .filter((m) => m.status === "matched")
      .reduce(
        (sum, m) => sum + this.getInternalTxAmount(m.internalTransactionId),
        0,
      );
    return Math.abs(matchedBank - matchedInternal);
  });

  unmatchedBankCount = computed(
    () => this.bankTransactions().filter((t) => !t.reconciled).length,
  );
  unmatchedInternalCount = computed(
    () =>
      this.internalTransactions().length -
      this.matches().filter((m) => m.status === "matched").length,
  );

  filteredMatches = computed(() => {
    let result = this.matches();
    const term = this.matchSearchTerm().toLowerCase();
    const status = this.matchStatusFilter();

    if (term) {
      result = result.filter(
        (m) =>
          m.id.toLowerCase().includes(term) ||
          this.getBankTxDesc(m.bankTransactionId)
            .toLowerCase()
            .includes(term) ||
          this.getInternalTxDesc(m.internalTransactionId)
            .toLowerCase()
            .includes(term),
      );
    }
    if (status) {
      result = result.filter((m) => m.status === status);
    }

    return result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  });

  paginatedMatches = computed(() => {
    const start = (this.bankCurrentPage() - 1) * this.bankPageSize;
    return this.filteredMatches().slice(start, start + this.bankPageSize);
  });

  unmatchedBank = computed(() =>
    this.bankTransactions().filter((t) => !t.reconciled),
  );
  unmatchedInternal = computed(() => {
    const matchedInternalIds = this.matches()
      .filter((m) => m.status === "matched")
      .map((m) => m.internalTransactionId);
    return this.internalTransactions().filter(
      (t) => !matchedInternalIds.includes(t.id),
    );
  });

  paginatedUnmatchedBank = computed(() => this.unmatchedBank().slice(0, 10));
  paginatedUnmatchedInternal = computed(() =>
    this.unmatchedInternal().slice(0, 10),
  );

  setActiveTab(tab: "bank" | "matches" | "unmatched") {
    this.activeTab.set(tab);
  }

  filterBankTransactions() {
    this.bankCurrentPage.set(1);
  }

  filterMatches() {
    this.bankCurrentPage.set(1);
  }

  filterUnmatched() {}

  bankPrevPage() {
    if (this.bankCurrentPage() > 1) this.bankCurrentPage.update((p) => p - 1);
  }

  bankNextPage() {
    if (this.bankCurrentPage() < this.totalBankPages())
      this.bankCurrentPage.update((p) => p + 1);
  }

  importBankStatement() {
    console.log("Import bank statement");
  }

  autoMatch() {
    console.log("Auto match");
  }

  matchTransaction(tx: BankTransaction) {
    console.log("Match transaction", tx);
  }

  matchInternalTransaction(tx: InternalTransaction) {
    console.log("Match internal transaction", tx);
  }

  viewTransaction(tx: BankTransaction) {
    console.log("View transaction", tx);
  }

  ignoreTransaction(tx: BankTransaction) {
    console.log("Ignore transaction", tx);
  }

  viewMatch(match: ReconciliationMatch) {
    console.log("View match", match);
  }

  unmatch(match: ReconciliationMatch) {
    console.log("Unmatch", match);
  }

  getBankTxDesc(id: string): string {
    const tx = this.bankTransactions().find((t) => t.id === id);
    return tx ? tx.description : "Desconocido";
  }

  getBankTxAmount(id: string): number {
    const tx = this.bankTransactions().find((t) => t.id === id);
    return tx ? tx.amount : 0;
  }

  getInternalTxDesc(id: string): string {
    const tx = this.internalTransactions().find((t) => t.id === id);
    return tx ? tx.description : "Desconocido";
  }

  getInternalTxAmount(id: string): number {
    const tx = this.internalTransactions().find((t) => t.id === id);
    return tx ? tx.amount : 0;
  }

  getSourceBadgeClass(source: TransactionSource): string {
    const classes: Record<TransactionSource, string> = {
      bank: "badge-info",
      card: "badge-warning",
      cash: "badge-success",
      internal: "badge-neutral",
    };
    return classes[source];
  }

  getSourceLabel(source: TransactionSource): string {
    const labels: Record<TransactionSource, string> = {
      bank: "Banco",
      card: "Tarjeta",
      cash: "Efectivo",
      internal: "Interno",
    };
    return labels[source];
  }

  getReconciliationBadgeClass(reconciled: boolean): string {
    return reconciled ? "badge-success" : "badge-warning";
  }

  getMatchTypeBadgeClass(type: string): string {
    const classes: Record<string, string> = {
      exact: "badge-success",
      fuzzy: "badge-warning",
      manual: "badge-info",
    };
    return classes[type] || "badge-neutral";
  }

  getMatchTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      exact: "Exacta",
      fuzzy: "Aproximada",
      manual: "Manual",
    };
    return labels[type] || type;
  }

  getMatchStatusBadgeClass(status: ReconciliationStatus): string {
    const classes: Record<ReconciliationStatus, string> = {
      matched: "badge-success",
      partial: "badge-warning",
      ignored: "badge-neutral",
      unmatched: "badge-error",
      pending: "badge-warning",
      cancelled: "badge-neutral",
    };
    return classes[status];
  }

  getMatchStatusLabel(status: ReconciliationStatus): string {
    const labels: Record<ReconciliationStatus, string> = {
      matched: "Conciliado",
      partial: "Parcial",
      ignored: "Ignorado",
      unmatched: "Sin conciliar",
      pending: "Pendiente",
      cancelled: "Cancelado",
    };
    return labels[status];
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

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat("es-ES", {
      style: "currency",
      currency: "EUR",
      minimumFractionDigits: 2,
    }).format(amount);
  }
}
