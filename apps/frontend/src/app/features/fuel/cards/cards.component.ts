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
  CreditCard,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Truck as TruckIcon,
  Shield,
  Lock,
  Unlock,
  Bell,
  RotateCw,
  Settings,
  Copy,
  Clock,
  MapPin,
  User,
  Star,
  Zap,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type CardStatus =
  "active" | "blocked" | "expired" | "pending" | "lost" | "stolen";
type CardType = "fuel" | "toll" | "maintenance" | "multifunction" | "electric";

interface FuelCard {
  id: string;
  cardNumber: string;
  maskedNumber: string;
  cardType: CardType;
  status: CardStatus;
  driverId?: string;
  driverName?: string;
  vehicleId?: string;
  vehiclePlate?: string;
  fuelTypes: string[];
  dailyLimit: number;
  monthlyLimit: number;
  currentMonthSpent: number;
  currentMonthVolume: number;
  pinSet: boolean;
  expiryDate: string;
  issuedDate: string;
  lastUsedDate?: string;
  lastUsedStation?: string;
  lastUsedAmount?: number;
  balance: number;
  currency: string;
  assignedStationIds: string[];
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-fuel-cards",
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
              Tarjetas de Combustible
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona tarjetas de flota y tarjetas de combustible
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateCardModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva tarjeta
        </rtp-button>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="CreditCardIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total tarjetas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ cards().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Activas</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ activeCount() }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Bloqueadas</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ blockedCount() }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Expiradas</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ expiredCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar tarjetas..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterCards()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterCards()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activas</option>
                <option value="blocked">Bloqueadas</option>
                <option value="expired">Expiradas</option>
                <option value="pending">Pendientes</option>
                <option value="lost">Perdidas</option>
                <option value="stolen">Robadas</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterCards()"
              >
                <option value="">Todos los tipos</option>
                <option value="fuel">Combustible</option>
                <option value="toll">Peaje</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="multifunction">Multifunción</option>
                <option value="electric">Eléctrico</option>
              </select>
              <select
                class="input"
                [(ngModel)]="driverFilter"
                (ngModelChange)="filterCards()"
              >
                <option value="">Todos los conductores</option>
                @for (d of drivers(); track d.id) {
                  <option [value]="d.id">{{ d.name }}</option>
                }
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Cards Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        @for (card of paginatedCards(); track card.id) {
          <rtp-card
            variant="outlined"
            [class.opacity-50]="card.status !== 'active'"
          >
            <div class="p-6">
              <div class="flex items-start justify-between mb-4">
                <div class="flex items-center gap-3">
                  <div
                    class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                  >
                    <lucide-icon
                      [img]="getCardTypeIcon(card.cardType)"
                      class="w-6 h-6 text-amber-600"
                    />
                  </div>
                  <div>
                    <h3
                      class="font-display font-semibold text-lg text-navy-950 dark:text-white"
                    >
                      {{ card.maskedNumber }}
                    </h3>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ getCardTypeLabel(card.cardType) }}
                    </p>
                  </div>
                </div>
                <div class="flex items-center gap-1">
                  <span
                    class="badge"
                    [class]="getStatusBadgeClass(card.status)"
                  >
                    {{ getStatusLabel(card.status) }}
                  </span>
                  @if (card.isPreferred) {
                    <lucide-icon
                      [img]="StarIcon"
                      class="w-4 h-4 text-amber-500"
                      title="Favorita"
                    />
                  }
                </div>
              </div>

              <div class="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <p
                    class="text-xs text-navy-500 dark:text-navy-400 uppercase tracking-wider"
                  >
                    Conductor
                  </p>
                  <p class="font-medium text-navy-900 dark:text-white">
                    {{ card.driverName || "No asignado" }}
                  </p>
                </div>
                <div>
                  <p
                    class="text-xs text-navy-500 dark:text-navy-400 uppercase tracking-wider"
                  >
                    Vehículo
                  </p>
                  <p class="font-medium text-navy-900 dark:text-white">
                    {{ card.vehiclePlate || "No asignado" }}
                  </p>
                </div>
                <div>
                  <p
                    class="text-xs text-navy-500 dark:text-navy-400 uppercase tracking-wider"
                  >
                    Límite mensual
                  </p>
                  <p class="font-medium text-navy-900 dark:text-white">
                    {{ formatCurrency(card.monthlyLimit) }}
                  </p>
                </div>
                <div>
                  <p
                    class="text-xs text-navy-500 dark:text-navy-400 uppercase tracking-wider"
                  >
                    Gastado este mes
                  </p>
                  <p class="font-medium text-navy-900 dark:text-white">
                    {{ formatCurrency(card.currentMonthSpent) }}
                  </p>
                </div>
                <div>
                  <p
                    class="text-xs text-navy-500 dark:text-navy-400 uppercase tracking-wider"
                  >
                    Volumen (L)
                  </p>
                  <p class="font-medium text-navy-900 dark:text-white">
                    {{ formatNumber(card.currentMonthVolume) }} L
                  </p>
                </div>
                <div>
                  <p
                    class="text-xs text-navy-500 dark:text-navy-400 uppercase tracking-wider"
                  >
                    Saldo
                  </p>
                  <p
                    class="font-medium text-navy-900 dark:text-white"
                    [class.text-green-600]="card.balance >= 0"
                    [class.text-red-600]="card.balance < 0"
                  >
                    {{ formatCurrency(card.balance) }}
                  </p>
                </div>
                <div>
                  <p
                    class="text-xs text-navy-500 dark:text-navy-400 uppercase tracking-wider"
                  >
                    Expira
                  </p>
                  <p
                    class="font-medium text-navy-900 dark:text-white"
                    [class.text-red-600]="isExpired(card.expiryDate)"
                  >
                    {{ formatDate(card.expiryDate) }}
                  </p>
                </div>
                <div>
                  <p
                    class="text-xs text-navy-500 dark:text-navy-400 uppercase tracking-wider"
                  >
                    Último uso
                  </p>
                  <p class="font-medium text-navy-900 dark:text-white">
                    {{
                      card.lastUsedDate
                        ? formatDate(card.lastUsedDate)
                        : "Nunca"
                    }}
                  </p>
                </div>
              </div>

              <div
                class="flex flex-wrap gap-2 pt-4 border-t border-navy-200 dark:border-navy-700"
              >
                <div
                  class="flex items-center gap-2 text-xs text-navy-500 dark:text-navy-400"
                >
                  <lucide-icon [img]="LockIcon" class="w-4 h-4" />
                  <span>{{ card.pinSet ? "PIN configurado" : "Sin PIN" }}</span>
                </div>
                <div
                  class="flex items-center gap-2 text-xs text-navy-500 dark:text-navy-400"
                >
                  <lucide-icon [img]="RotateCwIcon" class="w-4 h-4" />
                  <span>{{ card.fuelTypes.join(", ") }}</span>
                </div>
              </div>

              <div
                class="flex items-center gap-2 pt-4 border-t border-navy-200 dark:border-navy-700"
              >
                <rtp-button
                  variant="ghost"
                  size="sm"
                  (click)="viewCard(card)"
                  aria-label="Ver tarjeta"
                >
                  <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                  Ver
                </rtp-button>
                <rtp-button
                  variant="ghost"
                  size="sm"
                  (click)="editCard(card)"
                  aria-label="Editar tarjeta"
                >
                  <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                  Editar
                </rtp-button>
                @if (card.status === "active") {
                  <rtp-button
                    variant="ghost"
                    size="sm"
                    (click)="blockCard(card)"
                    aria-label="Bloquear tarjeta"
                  >
                    <lucide-icon [img]="LockIcon" class="w-4 h-4" />
                    Bloquear
                  </rtp-button>
                } @else if (card.status === "blocked") {
                  <rtp-button
                    variant="ghost"
                    size="sm"
                    (click)="unblockCard(card)"
                    aria-label="Desbloquear tarjeta"
                  >
                    <lucide-icon [img]="UnlockIcon" class="w-4 h-4" />
                    Desbloquear
                  </rtp-button>
                }
                <rtp-button
                  variant="ghost"
                  size="sm"
                  (click)="duplicateCard(card)"
                  aria-label="Duplicar tarjeta"
                >
                  <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                  Duplicar
                </rtp-button>
                <rtp-button
                  variant="ghost"
                  size="sm"
                  text-error-600
                  hover:text-error-700
                  (click)="deleteCard(card)"
                  aria-label="Eliminar tarjeta"
                >
                  <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                  Eliminar
                </rtp-button>
              </div>
            </div>
          </rtp-card>
        } @empty {
          <div class="col-span-full text-center py-12">
            <lucide-icon
              [img]="CreditCardIcon"
              class="w-16 h-16 mx-auto mb-4 text-navy-300 dark:text-navy-600"
            />
            <h3
              class="font-display font-semibold text-lg text-navy-900 dark:text-white mb-2"
            >
              No se encontraron tarjetas
            </h3>
            <p class="text-navy-500 dark:text-navy-400 mb-4">
              Intenta ajustar los filtros o crea una nueva tarjeta
            </p>
            <rtp-button variant="primary" (click)="openCreateCardModal()">
              <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
              Crear primera tarjeta
            </rtp-button>
          </div>
        }
      </div>

      <!-- Pagination -->
      @if (totalPages() > 1) {
        <div class="mt-6 flex items-center justify-center gap-2">
          <rtp-button
            variant="ghost"
            size="sm"
            (click)="prevPage()"
            [disabled]="currentPage() === 1"
          >
            <lucide-icon [img]="ChevronLeftIcon" class="w-4 h-4" />
          </rtp-button>
          <span class="text-sm text-navy-600 dark:text-navy-400 px-4">
            Página {{ currentPage() }} de {{ totalPages() }}
          </span>
          <rtp-button
            variant="ghost"
            size="sm"
            (click)="nextPage()"
            [disabled]="currentPage() === totalPages()"
          >
            <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4" />
          </rtp-button>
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
export class CardsComponent {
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
  readonly CreditCardIcon = CreditCard;
  readonly ZapIcon = Zap;
  readonly DollarSignIcon = DollarSign;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly StarIcon = Star;
  readonly CopyIcon = ChevronLeft;
  readonly ClockIcon = Clock;
  readonly MapPinIcon = MapPin;
  readonly UserIcon = User;
  readonly LockIcon = Shield;
  readonly UnlockIcon = Lock;
  readonly BellIcon = Bell;
  readonly RotateCwIcon = RotateCw;
  readonly SettingsIcon = Settings;

  searchTerm = signal("");
  statusFilter = signal<
    "active" | "blocked" | "expired" | "pending" | "lost" | "stolen" | ""
  >("");
  typeFilter = signal<
    "fuel" | "toll" | "maintenance" | "multifunction" | "electric" | ""
  >("");
  driverFilter = signal("");
  currentPage = signal(1);
  pageSize = 20;

  drivers = signal([
    { id: "DRV-001", name: "Juan Pérez" },
    { id: "DRV-002", name: "María García" },
    { id: "DRV-003", name: "Pedro López" },
    { id: "DRV-004", name: "Ana Martínez" },
  ]);

  cards = signal([
    {
      id: "CRD-001",
      cardNumber: "**** **** **** 1234",
      maskedNumber: "**** **** **** 1234",
      cardType: "fuel",
      status: "active",
      driverId: "DRV-001",
      driverName: "Juan Pérez",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      fuelTypes: ["Diesel", "Gasolina 95"],
      dailyLimit: 200,
      monthlyLimit: 5000,
      currentMonthSpent: 1250.5,
      currentMonthVolume: 1250,
      pinSet: true,
      expiryDate: "2026-12-31",
      issuedDate: "2023-01-15",
      lastUsedDate: "2024-12-15",
      lastUsedStation: "Repsol Madrid A-2",
      lastUsedAmount: 85.5,
      balance: 3749.5,
      currency: "EUR",
      assignedStationIds: ["STN-001", "STN-002"],
      notes: "Tarjeta principal conductor",
      createdAt: "2023-01-15",
      updatedAt: "2024-12-15",
    },
    {
      id: "CRD-002",
      cardNumber: "**** **** **** 5678",
      maskedNumber: "**** **** **** 5678",
      cardType: "fuel",
      status: "active",
      driverId: "DRV-002",
      driverName: "María García",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      fuelTypes: ["Diesel", "AdBlue"],
      dailyLimit: 150,
      monthlyLimit: 3000,
      currentMonthSpent: 890.75,
      currentMonthVolume: 650,
      pinSet: true,
      expiryDate: "2025-06-30",
      issuedDate: "2023-06-20",
      lastUsedDate: "2024-12-14",
      lastUsedStation: "Cepsa Bilbao Norte",
      lastUsedAmount: 125.0,
      balance: 2109.25,
      currency: "EUR",
      assignedStationIds: ["STN-002"],
      notes: "Tarjeta conductor flota norte",
      createdAt: "2023-06-20",
      updatedAt: "2024-12-10",
    },
    {
      id: "CRD-003",
      cardNumber: "**** **** **** 9012",
      maskedNumber: "**** **** **** 9012",
      cardType: "fuel",
      status: "blocked",
      driverId: "DRV-003",
      driverName: "Pedro López",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      fuelTypes: ["Diesel", "Gasolina 95"],
      dailyLimit: 100,
      monthlyLimit: 2000,
      currentMonthSpent: 0,
      currentMonthVolume: 0,
      pinSet: false,
      expiryDate: "2025-12-31",
      issuedDate: "2024-01-10",
      lastUsedDate: "2024-11-20",
      lastUsedStation: "Shell Sevilla Sur",
      lastUsedAmount: 65.5,
      balance: 1500.0,
      currency: "EUR",
      assignedStationIds: ["STN-003"],
      notes: "Bloqueada por pérdida",
      createdAt: "2024-01-10",
      updatedAt: "2024-11-20",
    },
    {
      id: "CRD-004",
      cardNumber: "**** **** **** 3456",
      maskedNumber: "**** **** **** 3456",
      cardType: "multifunction",
      status: "active",
      driverId: "DRV-004",
      driverName: "Ana Martínez",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      fuelTypes: ["Diesel", "Gasolina 95", "AdBlue", "Peaje"],
      dailyLimit: 500,
      monthlyLimit: 10000,
      currentMonthSpent: 2450.0,
      currentMonthVolume: 1800,
      pinSet: true,
      expiryDate: "2027-01-31",
      issuedDate: "2024-02-01",
      lastUsedDate: "2024-12-15",
      lastUsedStation: "BP Barcelona Centro",
      lastUsedAmount: 185.0,
      balance: 7550.0,
      currency: "EUR",
      assignedStationIds: ["STN-001", "STN-004"],
      notes: "Tarjeta multifunción gerente",
      createdAt: "2024-02-01",
      updatedAt: "2024-12-15",
    },
    {
      id: "CRD-005",
      cardNumber: "**** **** **** 7890",
      maskedNumber: "**** **** **** 7890",
      cardType: "electric",
      status: "expired",
      driverId: "",
      driverName: "",
      vehicleId: "",
      vehiclePlate: "",
      fuelTypes: ["Electric"],
      dailyLimit: 50,
      monthlyLimit: 1000,
      currentMonthSpent: 0,
      currentMonthVolume: 0,
      pinSet: false,
      expiryDate: "2024-11-30",
      issuedDate: "2023-12-01",
      lastUsedDate: "2024-10-15",
      lastUsedStation: "Iberdrola Madrid Centro",
      lastUsedAmount: 25.0,
      balance: 0,
      currency: "EUR",
      assignedStationIds: [],
      notes: "Tarjeta de prueba expirada",
      createdAt: "2023-12-01",
      updatedAt: "2024-11-30",
    },
  ]);

  filteredCards = computed(() => {
    let result = this.cards();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();
    const driver = this.driverFilter();

    if (term) {
      result = result.filter(
        (c: any) =>
          c.maskedNumber.toLowerCase().includes(term) ||
          c.driverName?.toLowerCase().includes(term) ||
          c.vehiclePlate?.toLowerCase().includes(term) ||
          c.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((c: any) => c.status === status);
    }
    if (type) {
      result = result.filter((c: any) => c.cardType === type);
    }
    if (driver) {
      result = result.filter((c: any) => c.driverId === driver);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  });

  paginatedCards = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredCards().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredCards().length / this.pageSize),
  );

  activeCount = computed(
    () => this.cards().filter((c: any) => c.status === "active").length,
  );
  blockedCount = computed(
    () => this.cards().filter((c: any) => c.status === "blocked").length,
  );
  expiredCount = computed(
    () => this.cards().filter((c: any) => c.status === "expired").length,
  );

  filterCards() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateCardModal() {
    console.log("Create card modal");
  }

  viewCard(card: any) {
    console.log("View card", card);
  }

  editCard(card: any) {
    console.log("Edit card", card);
  }

  blockCard(card: any) {
    console.log("Block card", card);
  }

  unblockCard(card: any) {
    console.log("Unblock card", card);
  }

  duplicateCard(card: any) {
    console.log("Duplicate card", card);
  }

  deleteCard(card: any) {
    console.log("Delete card", card);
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

  formatNumber(num: number): string {
    return new Intl.NumberFormat("es-ES").format(num);
  }

  isExpired(expiryDate: string): boolean {
    return new Date(expiryDate) < new Date();
  }

  getCardTypeIcon(type: string) {
    const icons: Record<string, any> = {
      fuel: this.CreditCardIcon,
      toll: this.MapPinIcon,
      maintenance: this.SettingsIcon,
      multifunction: this.CreditCardIcon,
      electric: this.ZapIcon,
    };
    return icons[type] || this.CreditCardIcon;
  }

  getCardTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      fuel: "Combustible",
      toll: "Peaje",
      maintenance: "Mantenimiento",
      multifunction: "Multifunción",
      electric: "Eléctrico",
    };
    return labels[type] || type;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-success",
      blocked: "badge-error",
      expired: "badge-warning",
      pending: "badge-warning",
      lost: "badge-error",
      stolen: "badge-error",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activa",
      blocked: "Bloqueada",
      expired: "Expirada",
      pending: "Pendiente",
      lost: "Perdida",
      stolen: "Robada",
    };
    return labels[status] || status;
  }
}
