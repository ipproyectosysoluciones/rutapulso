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
  Mail,
  Phone,
  MapPin,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Copy,
  User,
  Building,
  Briefcase,
  Star,
  Heart,
  Clock,
  ArrowUpRight,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type CustomerStatus =
  "active" | "inactive" | "prospect" | "blocked" | "churned";
type CustomerType = "company" | "individual" | "government" | "ngo";

interface Customer {
  id: string;
  code: string;
  name: string;
  type: CustomerType;
  status: CustomerStatus;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  taxId: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  paymentTerms: number;
  creditLimit: number;
  currency: string;
  tags: string[];
  isFavorite: boolean;
  totalRevenue: number;
  lastOrderDate?: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-crm-customers",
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
              Clientes CRM
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona clientes, contactos y relaciones comerciales
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateCustomerModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo cliente
        </rtp-button>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="UserIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total clientes
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ customers().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Activos</p>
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
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="StarIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Favoritos</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ favoriteCount() }}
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
                [img]="DollarSignIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Ingresos totales
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ formatCurrency(totalRevenue()) }}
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
              placeholder="Buscar clientes..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterCustomers()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterCustomers()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
                <option value="prospect">Prospectos</option>
                <option value="blocked">Bloqueados</option>
                <option value="churned">Perdidos</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterCustomers()"
              >
                <option value="">Todos los tipos</option>
                <option value="company">Empresa</option>
                <option value="individual">Particular</option>
                <option value="government">Gobierno</option>
                <option value="ngo">ONG</option>
              </select>
              <select
                class="input"
                [(ngModel)]="cityFilter"
                (ngModelChange)="filterCustomers()"
              >
                <option value="">Todas las ciudades</option>
                @for (city of availableCities(); track city) {
                  <option [value]="city">{{ city }}</option>
                }
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Customers Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Cliente</th>
                <th>Tipo</th>
                <th>Contacto</th>
                <th>Email</th>
                <th>Teléfono</th>
                <th>Ciudad</th>
                <th>Estado</th>
                <th>Ingresos</th>
                <th>Último pedido</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (customer of paginatedCustomers(); track customer.id) {
                <tr
                  [class.bg-amber-50]="customer.isFavorite"
                  [class.opacity-50]="customer.status !== 'active'"
                >
                  <td>
                    <div class="flex items-center gap-3">
                      <div
                        class="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                      >
                        @if (customer.type === "company") {
                          <lucide-icon
                            [img]="BuildingIcon"
                            class="w-5 h-5 text-amber-600"
                          />
                        } @else {
                          <lucide-icon
                            [img]="UserIcon"
                            class="w-5 h-5 text-amber-600"
                          />
                        }
                      </div>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ customer.name }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{ customer.code }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTypeBadgeClass(customer.type)"
                    >
                      {{ getTypeLabel(customer.type) }}
                    </span>
                  </td>
                  <td class="text-navy-900 dark:text-white">
                    {{ customer.contactPerson }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ customer.contactEmail }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ customer.contactPhone }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ customer.city }}, {{ customer.country }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(customer.status)"
                    >
                      {{ getStatusLabel(customer.status) }}
                    </span>
                  </td>
                  <td class="font-mono text-green-600">
                    {{ formatCurrency(customer.totalRevenue) }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{
                      customer.lastOrderDate
                        ? formatDate(customer.lastOrderDate)
                        : "Nunca"
                    }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="toggleFavorite(customer)"
                        [attr.aria-label]="
                          customer.isFavorite
                            ? 'Quitar favorito'
                            : 'Marcar favorito'
                        "
                      >
                        <lucide-icon
                          [img]="customer.isFavorite ? HeartIcon : HeartIcon"
                          class="w-4 h-4"
                          [class.text-red-500]="customer.isFavorite"
                          [class.text-navy-400]="!customer.isFavorite"
                        />
                      </button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewCustomer(customer)"
                        aria-label="Ver cliente"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editCustomer(customer)"
                        aria-label="Editar cliente"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="duplicateCustomer(customer)"
                        aria-label="Duplicar cliente"
                      >
                        <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                      </rtp-button>
                      <div
                        class="relative"
                        (click)="toggleCustomerMenu(customer, $event)"
                      >
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          aria-label="Más opciones"
                        >
                          <lucide-icon
                            [img]="MoreVerticalIcon"
                            class="w-4 h-4"
                          />
                        </rtp-button>
                        @if (customerMenuOpen() === customer.id) {
                          <div
                            class="absolute right-0 mt-1 w-44 bg-white dark:bg-navy-800 rounded-lg shadow-lg border border-navy-200 dark:border-navy-700 py-1 z-10"
                          >
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewOrders(customer)"
                            >
                              <lucide-icon
                                [img]="FileTextIcon"
                                class="w-4 h-4"
                              />
                              Ver pedidos
                            </button>
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewQuotes(customer)"
                            >
                              <lucide-icon
                                [img]="FileTextIcon"
                                class="w-4 h-4"
                              />
                              Ver cotizaciones
                            </button>
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewInvoices(customer)"
                            >
                              <lucide-icon
                                [img]="FileTextIcon"
                                class="w-4 h-4"
                              />
                              Ver facturas
                            </button>
                            <hr
                              class="my-1 border-navy-200 dark:border-navy-700"
                            />
                            @if (customer.status === "active") {
                              <button
                                class="w-full px-4 py-2 text-left text-warning-600 hover:bg-warning-50 dark:hover:bg-warning-900/20 flex items-center gap-2"
                                (click)="blockCustomer(customer)"
                              >
                                <lucide-icon
                                  [img]="XCircleIcon"
                                  class="w-4 h-4"
                                />
                                Bloquear
                              </button>
                            } @else if (customer.status === "blocked") {
                              <button
                                class="w-full px-4 py-2 text-left text-success-600 hover:bg-success-50 dark:hover:bg-success-900/20 flex items-center gap-2"
                                (click)="unblockCustomer(customer)"
                              >
                                <lucide-icon
                                  [img]="CheckCircleIcon"
                                  class="w-4 h-4"
                                />
                                Desbloquear
                              </button>
                            }
                            <button
                              class="w-full px-4 py-2 text-left text-error-600 hover:bg-error-50 dark:hover:bg-error-900/20 flex items-center gap-2"
                              (click)="deleteCustomer(customer)"
                            >
                              <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                              Eliminar
                            </button>
                          </div>
                        }
                      </div>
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
                      [img]="UserIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron clientes</p>
                    @if (
                      searchTerm() ||
                      statusFilter() ||
                      typeFilter() ||
                      cityFilter()
                    ) {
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
              Mostrando {{ (currentPage() - 1) * pageSize() + 1 }} -
              {{
                Math.min(currentPage() * pageSize(), filteredCustomers().length)
              }}
              de {{ filteredCustomers().length }}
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
export class CustomersComponent {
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
  readonly MailIcon = Mail;
  readonly PhoneIcon = Phone;
  readonly MapPinIcon = MapPin;
  readonly DollarSignIcon = DollarSign;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly CopyIcon = ChevronLeft;
  readonly UserIcon = User;
  readonly BuildingIcon = Building;
  readonly BriefcaseIcon = Briefcase;
  readonly StarIcon = Star;
  readonly HeartIcon = Heart;
  readonly ClockIcon = Clock;
  readonly ArrowUpRightIcon = ArrowUpRight;

  searchTerm = signal("");
  statusFilter = signal<
    "active" | "inactive" | "prospect" | "blocked" | "churned" | ""
  >("");
  typeFilter = signal<"company" | "individual" | "government" | "ngo" | "">("");
  cityFilter = signal("");
  currentPage = signal(1);
  pageSize = 20;
  customerMenuOpen = signal<string | null>(null);

  customers = signal<Customer[]>([
    {
      id: "CUS-001",
      code: "CLI-001",
      name: "Transporte López SL",
      type: "company",
      status: "active",
      email: "compras@lopez.com",
      phone: "+34 91 123 4567",
      address: "Calle Mayor 123",
      city: "Madrid",
      country: "España",
      taxId: "B12345678",
      contactPerson: "Carlos López",
      contactEmail: "carlos@lopez.com",
      contactPhone: "+34 91 123 4567",
      paymentTerms: 30,
      creditLimit: 50000,
      currency: "EUR",
      tags: ["flota", "mantenimiento"],
      isFavorite: true,
      totalRevenue: 185420,
      lastOrderDate: "2024-12-10",
      createdAt: "2023-01-15",
      updatedAt: "2024-12-01",
    },
    {
      id: "CUS-002",
      code: "CLI-002",
      name: "Flota Madrid SA",
      type: "company",
      status: "active",
      email: "finanzas@madridflota.es",
      phone: "+34 91 987 6543",
      address: "Av. Castellana 45",
      city: "Madrid",
      country: "España",
      taxId: "A87654321",
      contactPerson: "Ana Martínez",
      contactEmail: "ana@madridflota.es",
      contactPhone: "+34 91 987 6543",
      paymentTerms: 45,
      creditLimit: 100000,
      currency: "EUR",
      tags: ["leasing", "seguros"],
      isFavorite: true,
      totalRevenue: 345600,
      lastOrderDate: "2024-12-08",
      createdAt: "2023-06-20",
      updatedAt: "2024-12-05",
    },
    {
      id: "CUS-003",
      code: "CLI-003",
      name: "Logística Norte",
      type: "company",
      status: "active",
      email: "compras@norte.com",
      phone: "+34 94 555 1234",
      address: "Pol. Ind. Norte, 15",
      city: "Bilbao",
      country: "España",
      taxId: "B11223344",
      contactPerson: "Javier Ruiz",
      contactEmail: "javier@norte.com",
      contactPhone: "+34 94 555 1234",
      paymentTerms: 60,
      creditLimit: 75000,
      currency: "EUR",
      tags: ["combustible", "adblue"],
      isFavorite: false,
      totalRevenue: 542300,
      lastOrderDate: "2024-12-12",
      createdAt: "2023-03-10",
      updatedAt: "2024-12-10",
    },
    {
      id: "CUS-004",
      code: "CLI-004",
      name: "Distribuciones Este",
      type: "company",
      status: "active",
      email: "contabilidad@este.com",
      phone: "+34 93 333 4444",
      address: "C/ Provença 200",
      city: "Barcelona",
      country: "España",
      taxId: "B44332211",
      contactPerson: "Marta García",
      contactEmail: "marta@este.com",
      contactPhone: "+34 93 333 4444",
      paymentTerms: 30,
      creditLimit: 50000,
      currency: "EUR",
      tags: ["leasing"],
      isFavorite: true,
      totalRevenue: 89000,
      lastOrderDate: "2024-12-05",
      createdAt: "2023-11-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "CUS-005",
      code: "CLI-005",
      name: "Camiones Sur SL",
      type: "company",
      status: "inactive",
      email: "admin@sur.com",
      phone: "+34 95 111 2222",
      address: "Ctra. Cádiz 45",
      city: "Sevilla",
      country: "España",
      taxId: "B55667788",
      contactPerson: "Pedro López",
      contactEmail: "pedro@sur.com",
      contactPhone: "+34 95 111 2222",
      paymentTerms: 30,
      creditLimit: 25000,
      currency: "EUR",
      tags: ["mantenimiento"],
      isFavorite: false,
      totalRevenue: 28500,
      lastOrderDate: "2024-11-15",
      createdAt: "2023-09-15",
      updatedAt: "2024-11-20",
    },
    {
      id: "CUS-006",
      code: "CLI-006",
      name: "Juan Pérez García",
      type: "individual",
      status: "prospect",
      email: "juan.perez@email.com",
      phone: "+34 600 111 222",
      address: "Calle Gran Vía 50",
      city: "Madrid",
      country: "España",
      taxId: "12345678Z",
      contactPerson: "Juan Pérez",
      contactEmail: "juan.perez@email.com",
      contactPhone: "+34 600 111 222",
      paymentTerms: 0,
      creditLimit: 5000,
      currency: "EUR",
      tags: ["conductor"],
      isFavorite: false,
      totalRevenue: 0,
      lastOrderDate: undefined,
      createdAt: "2024-11-20",
      updatedAt: "2024-11-20",
    },
    {
      id: "CUS-007",
      code: "CLI-007",
      name: "Ayuntamiento de Valencia",
      type: "government",
      status: "active",
      email: "contratacion@valencia.es",
      phone: "+34 96 333 444",
      address: "Plaza Ayuntamiento 1",
      city: "Valencia",
      country: "España",
      taxId: "Q98765432",
      contactPerson: "Laura Sánchez",
      contactEmail: "laura@valencia.es",
      contactPhone: "+34 96 333 444",
      paymentTerms: 60,
      creditLimit: 200000,
      currency: "EUR",
      tags: ["transporte-publico"],
      isFavorite: false,
      totalRevenue: 125000,
      lastOrderDate: "2024-12-01",
      createdAt: "2024-01-15",
      updatedAt: "2024-12-01",
    },
    {
      id: "CUS-008",
      code: "CLI-008",
      name: "Fundación Logística Solidaria",
      type: "ngo",
      status: "active",
      email: "info@logsolidaria.org",
      phone: "+34 91 222 333",
      address: "C/ Solidaridad 10",
      city: "Madrid",
      country: "España",
      taxId: "G11223344",
      contactPerson: "María González",
      contactEmail: "maria@logsolidaria.org",
      contactPhone: "+34 91 222 333",
      paymentTerms: 30,
      creditLimit: 10000,
      currency: "EUR",
      tags: ["donaciones"],
      isFavorite: false,
      totalRevenue: 5000,
      lastOrderDate: "2024-10-15",
      createdAt: "2024-02-20",
      updatedAt: "2024-10-15",
    },
  ]);

  filteredCustomers = computed(() => {
    let result = this.customers();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();
    const city = this.cityFilter();

    if (term) {
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(term) ||
          c.code.toLowerCase().includes(term) ||
          c.email.toLowerCase().includes(term) ||
          c.contactPerson.toLowerCase().includes(term) ||
          c.city.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((c) => c.status === status);
    }
    if (type) {
      result = result.filter((c) => c.type === type);
    }
    if (city) {
      result = result.filter((c) => c.city === city);
    }

    return result.sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  });

  paginatedCustomers = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredCustomers().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredCustomers().length / this.pageSize),
  );

  activeCount = computed(
    () => this.customers().filter((c) => c.status === "active").length,
  );
  favoriteCount = computed(
    () => this.customers().filter((c) => c.isFavorite).length,
  );
  totalRevenue = computed(() =>
    this.customers().reduce((sum, c) => sum + c.totalRevenue, 0),
  );

  availableCities = computed(() => {
    const cities = new Set(this.customers().map((c) => c.city));
    return Array.from(cities).sort();
  });

  filterCustomers() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p) => p + 1);
  }

  openCreateCustomerModal() {
    console.log("Create customer modal");
  }

  viewCustomer(customer: Customer) {
    console.log("View customer", customer);
  }

  editCustomer(customer: Customer) {
    console.log("Edit customer", customer);
  }

  duplicateCustomer(customer: Customer) {
    console.log("Duplicate customer", customer);
  }

  toggleFavorite(customer: Customer) {
    this.customers.update((customers) =>
      customers.map((c) =>
        c.id === customer.id ? { ...c, isFavorite: !c.isFavorite } : c,
      ),
    );
  }

  viewOrders(customer: Customer) {
    console.log("View orders", customer);
    this.customerMenuOpen.set(null);
  }

  viewQuotes(customer: Customer) {
    console.log("View quotes", customer);
    this.customerMenuOpen.set(null);
  }

  viewInvoices(customer: Customer) {
    console.log("View invoices", customer);
    this.customerMenuOpen.set(null);
  }

  blockCustomer(customer: Customer) {
    console.log("Block customer", customer);
    this.customerMenuOpen.set(null);
  }

  unblockCustomer(customer: Customer) {
    console.log("Unblock customer", customer);
    this.customerMenuOpen.set(null);
  }

  deleteCustomer(customer: Customer) {
    console.log("Delete customer", customer);
    this.customerMenuOpen.set(null);
  }

  toggleCustomerMenu(customer: Customer, event: MouseEvent) {
    event.stopPropagation();
    this.customerMenuOpen.set(
      this.customerMenuOpen() === customer.id ? null : customer.id,
    );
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
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  }

  getTypeBadgeClass(type: CustomerType): string {
    const classes: Record<CustomerType, string> = {
      company: "badge-info",
      individual: "badge-success",
      government: "badge-warning",
      ngo: "badge-info",
    };
    return classes[type];
  }

  getTypeLabel(type: CustomerType): string {
    const labels: Record<CustomerType, string> = {
      company: "Empresa",
      individual: "Particular",
      government: "Gobierno",
      ngo: "ONG",
    };
    return labels[type];
  }

  getStatusBadgeClass(status: CustomerStatus): string {
    const classes: Record<CustomerStatus, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      prospect: "badge-warning",
      blocked: "badge-error",
      churned: "badge-error",
    };
    return classes[status];
  }

  getStatusLabel(status: CustomerStatus): string {
    const labels: Record<CustomerStatus, string> = {
      active: "Activo",
      inactive: "Inactivo",
      prospect: "Prospecto",
      blocked: "Bloqueado",
      churned: "Perdido",
    };
    return labels[status];
  }
}
