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
  Wrench,
  Building2,
  HardHat,
  Settings,
  Clock,
  ArrowUpRight,
  MapPin as MapPinIcon,
  Star,
  Shield,
  Users,
  Briefcase,
  Package,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type WorkshopStatus =
  "active" | "inactive" | "maintenance" | "certification_pending" | "suspended";
type WorkshopType =
  "official" | "authorized" | "independent" | "mobile" | "specialized";
type WorkshopSpecialty =
  | "mechanical"
  | "electrical"
  | "bodywork"
  | "tires"
  | "diagnostics"
  | "ac"
  | "brakes"
  | "transmission"
  | "engine"
  | "general";

interface Workshop {
  id: string;
  code: string;
  name: string;
  type: WorkshopType;
  status: WorkshopStatus;
  specialties: WorkshopSpecialty[];
  address: string;
  city: string;
  country: string;
  postalCode: string;
  phone: string;
  email: string;
  website?: string;
  managerName: string;
  managerPhone: string;
  managerEmail: string;
  capacity: number;
  currentLoad: number;
  certifications: string[];
  rating: number;
  reviewCount: number;
  isPreferred: boolean;
  paymentTerms: number;
  currency: string;
  coordinates?: { lat: number; lng: number };
  openingHours: { open: string; close: string; days: string[] };
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-crm-workshops",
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
              Talleres Colaboradores
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona la red de talleres y proveedores de mantenimiento
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateWorkshopModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo taller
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
                [img]="Building2Icon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total talleres
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ workshops().length }}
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
              <p class="text-sm text-navy-500 dark:text-navy-400">Preferidos</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ preferredCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="WrenchIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Capacidad total
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ totalCapacity() }}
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
              placeholder="Buscar talleres..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterWorkshops()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterWorkshops()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
                <option value="maintenance">En mantenimiento</option>
                <option value="certification_pending">
                  Certificación pendiente
                </option>
                <option value="suspended">Suspendidos</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterWorkshops()"
              >
                <option value="">Todos los tipos</option>
                <option value="official">Oficial marca</option>
                <option value="authorized">Autorizado</option>
                <option value="independent">Independiente</option>
                <option value="mobile">Móvil</option>
                <option value="specialized">Especializado</option>
              </select>
              <select
                class="input"
                [(ngModel)]="specialtyFilter"
                (ngModelChange)="filterWorkshops()"
              >
                <option value="">Todas las especialidades</option>
                <option value="mechanical">Mecánica general</option>
                <option value="electrical">Eléctrica</option>
                <option value="bodywork">Carrocería</option>
                <option value="tires">Neumáticos</option>
                <option value="diagnostics">Diagnosis</option>
                <option value="ac">Climatización</option>
                <option value="brakes">Frenos</option>
                <option value="transmission">Transmisión</option>
                <option value="engine">Motor</option>
                <option value="general">General</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Workshops Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Taller</th>
                <th>Tipo</th>
                <th>Especialidades</th>
                <th>Ciudad</th>
                <th>Capacidad</th>
                <th>Carga actual</th>
                <th>Rating</th>
                <th>Estado</th>
                <th>Certificaciones</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (workshop of paginatedWorkshops(); track workshop.id) {
                <tr [class.bg-amber-50]="workshop.isPreferred">
                  <td>
                    <div class="flex items-center gap-3">
                      <div
                        class="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                      >
                        <lucide-icon
                          [img]="Building2Icon"
                          class="w-5 h-5 text-amber-600"
                        />
                      </div>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ workshop.name }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{ workshop.code }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTypeBadgeClass(workshop.type)"
                    >
                      {{ getTypeLabel(workshop.type) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex flex-wrap gap-1">
                      @for (spec of workshop.specialties; track spec) {
                        <span class="badge badge-info badge-sm">{{
                          getSpecialtyLabel(spec)
                        }}</span>
                      }
                    </div>
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <lucide-icon
                        [img]="MapPinIcon"
                        class="w-4 h-4 text-navy-400"
                      />
                      <span class="text-navy-600 dark:text-navy-400">{{
                        workshop.city
                      }}</span>
                    </div>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ workshop.capacity }} vehículos/día
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <div
                        class="w-24 h-2 bg-navy-100 dark:bg-navy-800 rounded-full overflow-hidden"
                      >
                        <div
                          class="h-full bg-amber-500 rounded-full"
                          [style.width.%]="getLoadPercent(workshop)"
                        ></div>
                      </div>
                      <span class="text-xs text-navy-600 dark:text-navy-400"
                        >{{ getLoadPercent(workshop) }}%</span
                      >
                    </div>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <lucide-icon
                        [img]="StarIcon"
                        class="w-4 h-4 text-amber-500"
                      />
                      <span class="font-medium text-navy-900 dark:text-white">{{
                        workshop.rating
                      }}</span>
                      <span class="text-sm text-navy-500 dark:text-navy-400"
                        >({{ workshop.reviewCount }})</span
                      >
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(workshop.status)"
                    >
                      {{ getStatusLabel(workshop.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex flex-wrap gap-1">
                      @for (cert of workshop.certifications; track cert) {
                        <span class="badge badge-info badge-sm">{{
                          cert
                        }}</span>
                      }
                    </div>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewWorkshop(workshop)"
                        aria-label="Ver taller"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editWorkshop(workshop)"
                        aria-label="Editar taller"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="duplicateWorkshop(workshop)"
                        aria-label="Duplicar taller"
                      >
                        <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                      </rtp-button>
                      <div
                        class="relative"
                        (click)="toggleWorkshopMenu(workshop, $event)"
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
                        @if (workshopMenuOpen() === workshop.id) {
                          <div
                            class="absolute right-0 mt-1 w-48 bg-white dark:bg-navy-800 rounded-lg shadow-lg border border-navy-200 dark:border-navy-700 py-1 z-10"
                          >
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewWorkOrders(workshop)"
                            >
                              <lucide-icon
                                [img]="FileTextIcon"
                                class="w-4 h-4"
                              />
                              Ver órdenes de trabajo
                            </button>
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewPerformance(workshop)"
                            >
                              <lucide-icon
                                [img]="BarChartIcon"
                                class="w-4 h-4"
                              />
                              Ver rendimiento
                            </button>
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="manageCertifications(workshop)"
                            >
                              <lucide-icon [img]="ShieldIcon" class="w-4 h-4" />
                              Gestionar certificaciones
                            </button>
                            <hr
                              class="my-1 border-navy-200 dark:border-navy-700"
                            />
                            @if (workshop.status === "active") {
                              <button
                                class="w-full px-4 py-2 text-left text-warning-600 hover:bg-warning-50 dark:hover:bg-warning-900/20 flex items-center gap-2"
                                (click)="suspendWorkshop(workshop)"
                              >
                                <lucide-icon
                                  [img]="XCircleIcon"
                                  class="w-4 h-4"
                                />
                                Suspender
                              </button>
                            } @else if (workshop.status === "suspended") {
                              <button
                                class="w-full px-4 py-2 text-left text-success-600 hover:bg-success-50 dark:hover:bg-success-900/20 flex items-center gap-2"
                                (click)="reactivateWorkshop(workshop)"
                              >
                                <lucide-icon
                                  [img]="CheckCircleIcon"
                                  class="w-4 h-4"
                                />
                                Reactivar
                              </button>
                            }
                            <button
                              class="w-full px-4 py-2 text-left text-error-600 hover:bg-error-50 dark:hover:bg-error-900/20 flex items-center gap-2"
                              (click)="deleteWorkshop(workshop)"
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
                      [img]="Building2Icon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron talleres</p>
                    @if (
                      searchTerm() ||
                      statusFilter() ||
                      typeFilter() ||
                      specialtyFilter()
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
                Math.min(currentPage() * pageSize(), filteredWorkshops().length)
              }}
              de {{ filteredWorkshops().length }}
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
      .badge-sm {
        font-size: 0.625rem;
        padding: 0.125rem 0.5rem;
      }
    `,
  ],
})
export class WorkshopsComponent {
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
  readonly MapPinIcon = MapPinIcon;
  readonly DollarSignIcon = DollarSign;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly CopyIcon = ChevronLeft;
  readonly WrenchIcon = Wrench;
  readonly Building2Icon = Building2;
  readonly HardHatIcon = HardHat;
  readonly SettingsIcon = Settings;
  readonly ClockIcon = Clock;
  readonly ArrowUpRightIcon = ArrowUpRight;
  readonly StarIcon = Star;
  readonly ShieldIcon = Shield;
  readonly UsersIcon = Users;
  readonly BriefcaseIcon = Briefcase;
  readonly PackageIcon = Package;
  readonly BarChartIcon = Users; // placeholder
  readonly MapPinIcon2 = MapPinIcon; // duplicate for local use
  readonly CheckIcon = CheckCircle;

  searchTerm = signal("");
  statusFilter = signal<
    | "active"
    | "inactive"
    | "maintenance"
    | "certification_pending"
    | "suspended"
    | ""
  >("");
  typeFilter = signal<
    "official" | "authorized" | "independent" | "mobile" | "specialized" | ""
  >("");
  specialtyFilter = signal<
    | "mechanical"
    | "electrical"
    | "bodywork"
    | "tires"
    | "diagnostics"
    | "ac"
    | "brakes"
    | "transmission"
    | "engine"
    | "general"
    | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;
  workshopMenuOpen = signal<string | null>(null);

  workshops = signal<Workshop[]>([
    {
      id: "WS-001",
      code: "TAL-001",
      name: "Talleres Madrid Oficial Renault",
      type: "official",
      status: "active",
      specialties: ["mechanical", "electrical", "diagnostics"],
      address: "Ctra. A-2 Km 15",
      city: "Madrid",
      country: "España",
      postalCode: "28805",
      phone: "+34 91 123 4567",
      email: "oficial@renault-madrid.es",
      website: "https://renault-madrid.es",
      managerName: "Carlos Ruiz",
      managerPhone: "+34 91 123 4567",
      managerEmail: "carlos@renault-madrid.es",
      capacity: 50,
      currentLoad: 35,
      certifications: ["ISO 9001", "Renault Certified", "ISO 14001"],
      rating: 4.8,
      reviewCount: 124,
      isPreferred: true,
      paymentTerms: 30,
      currency: "EUR",
      coordinates: { lat: 40.4168, lng: -3.7038 },
      openingHours: {
        open: "08:00",
        close: "18:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      },
      createdAt: "2023-01-15",
      updatedAt: "2024-12-01",
    },
    {
      id: "WS-002",
      code: "TAL-002",
      name: "Talleres Norte Autorizado Scania",
      type: "authorized",
      status: "active",
      specialties: ["mechanical", "engine", "transmission"],
      address: "Pol. Ind. Arasur, C/ A 5",
      city: "Bilbao",
      country: "España",
      postalCode: "48014",
      phone: "+34 94 555 1234",
      email: "scania@talleresnorte.es",
      website: "https://talleresnorte.es",
      managerName: "Javier López",
      managerPhone: "+34 94 555 1234",
      managerEmail: "javier@talleresnorte.es",
      capacity: 30,
      currentLoad: 22,
      certifications: ["ISO 9001", "Scania Authorized", "ISO 45001"],
      rating: 4.6,
      reviewCount: 89,
      isPreferred: true,
      paymentTerms: 45,
      currency: "EUR",
      coordinates: { lat: 43.263, lng: -2.935 },
      openingHours: {
        open: "08:00",
        close: "19:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      },
      createdAt: "2023-03-20",
      updatedAt: "2024-11-15",
    },
    {
      id: "WS-003",
      code: "TAL-003",
      name: "Talleres Sur Independiente",
      type: "independent",
      status: "active",
      specialties: ["mechanical", "brakes", "tires", "ac"],
      address: "Ctra. Cádiz Km 12",
      city: "Sevilla",
      country: "España",
      postalCode: "41013",
      phone: "+34 95 111 2222",
      email: "info@talleressur.es",
      website: undefined,
      managerName: "Antonio García",
      managerPhone: "+34 95 111 2222",
      managerEmail: "antonio@talleressur.es",
      capacity: 20,
      currentLoad: 18,
      certifications: ["ISO 9001"],
      rating: 4.3,
      reviewCount: 67,
      isPreferred: false,
      paymentTerms: 30,
      currency: "EUR",
      coordinates: { lat: 37.3891, lng: -5.9845 },
      openingHours: {
        open: "08:30",
        close: "18:30",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      },
      createdAt: "2023-07-10",
      updatedAt: "2024-10-20",
    },
    {
      id: "WS-004",
      code: "TAL-004",
      name: "Carrocerías Este Especializado",
      type: "specialized",
      status: "active",
      specialties: ["bodywork", "electrical"],
      address: "C/ Provença 200",
      city: "Barcelona",
      country: "España",
      postalCode: "08036",
      phone: "+34 93 333 4444",
      email: "carroceria@tallereste.es",
      website: "https://tallereste.es",
      managerName: "Marta García",
      managerPhone: "+34 93 333 4444",
      managerEmail: "marta@tallereste.es",
      capacity: 15,
      currentLoad: 10,
      certifications: ["ISO 9001", "CE Certified Bodywork"],
      rating: 4.7,
      reviewCount: 56,
      isPreferred: true,
      paymentTerms: 30,
      currency: "EUR",
      coordinates: { lat: 41.3851, lng: 2.1734 },
      openingHours: {
        open: "09:00",
        close: "18:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      },
      createdAt: "2023-11-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "WS-005",
      code: "TAL-005",
      name: "Taller Móvil Ruta Norte",
      type: "mobile",
      status: "active",
      specialties: ["mechanical", "diagnostics", "tires"],
      address: "Base: Pol. Ind. Norte, C/ B 10",
      city: "Bilbao",
      country: "España",
      postalCode: "48014",
      phone: "+34 600 111 222",
      email: "movil@talleresnorte.es",
      website: undefined,
      managerName: "Roberto Fernández",
      managerPhone: "+34 600 111 222",
      managerEmail: "roberto@talleresnorte.es",
      capacity: 8,
      currentLoad: 5,
      certifications: ["ISO 9001", "Mobile Workshop Certified"],
      rating: 4.5,
      reviewCount: 34,
      isPreferred: false,
      paymentTerms: 30,
      currency: "EUR",
      coordinates: { lat: 43.263, lng: -2.935 },
      openingHours: {
        open: "07:00",
        close: "20:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      },
      createdAt: "2024-02-15",
      updatedAt: "2024-11-10",
    },
    {
      id: "WS-006",
      code: "TAL-006",
      name: "Talleres Centro Certificación Pendiente",
      type: "authorized",
      status: "certification_pending",
      specialties: ["mechanical", "electrical"],
      address: "Av. América 50",
      city: "Madrid",
      country: "España",
      postalCode: "28028",
      phone: "+34 91 555 6666",
      email: "cert@tallerescentro.es",
      website: undefined,
      managerName: "Luis Martín",
      managerPhone: "+34 91 555 6666",
      managerEmail: "luis@tallerescentro.es",
      capacity: 25,
      currentLoad: 0,
      certifications: ["ISO 9001 - Pending Renewal"],
      rating: 0,
      reviewCount: 0,
      isPreferred: false,
      paymentTerms: 30,
      currency: "EUR",
      coordinates: { lat: 40.432, lng: -3.662 },
      openingHours: {
        open: "08:00",
        close: "17:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      },
      createdAt: "2024-11-01",
      updatedAt: "2024-11-15",
    },
  ]);

  filteredWorkshops = computed(() => {
    let result = this.workshops();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();
    const specialty = this.specialtyFilter();

    if (term) {
      result = result.filter(
        (w: Workshop) =>
          w.name.toLowerCase().includes(term) ||
          w.code.toLowerCase().includes(term) ||
          w.city.toLowerCase().includes(term) ||
          w.managerName.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((w: Workshop) => w.status === status);
    }
    if (type) {
      result = result.filter((w: Workshop) => w.type === type);
    }
    if (specialty) {
      result = result.filter((w: Workshop) =>
        w.specialties.includes(specialty),
      );
    }

    return result.sort(
      (a: Workshop, b: Workshop) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  });

  paginatedWorkshops = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredWorkshops().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredWorkshops().length / this.pageSize),
  );

  activeCount = computed(
    () =>
      this.workshops().filter((w: Workshop) => w.status === "active").length,
  );
  preferredCount = computed(
    () => this.workshops().filter((w: Workshop) => w.isPreferred).length,
  );
  totalCapacity = computed(() =>
    this.workshops().reduce((sum: number, w: Workshop) => sum + w.capacity, 0),
  );

  filterWorkshops() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateWorkshopModal() {
    console.log("Create workshop modal");
  }

  viewWorkshop(workshop: Workshop) {
    console.log("View workshop", workshop);
  }

  editWorkshop(workshop: Workshop) {
    console.log("Edit workshop", workshop);
  }

  duplicateWorkshop(workshop: Workshop) {
    console.log("Duplicate workshop", workshop);
  }

  viewWorkOrders(workshop: Workshop) {
    console.log("View work orders", workshop);
    this.workshopMenuOpen.set(null);
  }

  viewPerformance(workshop: Workshop) {
    console.log("View performance", workshop);
    this.workshopMenuOpen.set(null);
  }

  manageCertifications(workshop: Workshop) {
    console.log("Manage certifications", workshop);
    this.workshopMenuOpen.set(null);
  }

  suspendWorkshop(workshop: Workshop) {
    console.log("Suspend workshop", workshop);
    this.workshopMenuOpen.set(null);
  }

  reactivateWorkshop(workshop: Workshop) {
    console.log("Reactivate workshop", workshop);
    this.workshopMenuOpen.set(null);
  }

  deleteWorkshop(workshop: Workshop) {
    console.log("Delete workshop", workshop);
    this.workshopMenuOpen.set(null);
  }

  toggleWorkshopMenu(workshop: Workshop, event: MouseEvent) {
    event.stopPropagation();
    this.workshopMenuOpen.set(
      this.workshopMenuOpen() === workshop.id ? null : workshop.id,
    );
  }

  getLoadPercent(workshop: Workshop): number {
    if (workshop.capacity === 0) return 0;
    return Math.round((workshop.currentLoad / workshop.capacity) * 100);
  }

  getTypeBadgeClass(type: WorkshopType): string {
    const classes: Record<WorkshopType, string> = {
      official: "badge-success",
      authorized: "badge-info",
      independent: "badge-warning",
      mobile: "badge-info",
      specialized: "badge-success",
    };
    return classes[type];
  }

  getTypeLabel(type: WorkshopType): string {
    const labels: Record<WorkshopType, string> = {
      official: "Oficial marca",
      authorized: "Autorizado",
      independent: "Independiente",
      mobile: "Móvil",
      specialized: "Especializado",
    };
    return labels[type];
  }

  getSpecialtyLabel(spec: WorkshopSpecialty): string {
    const labels: Record<WorkshopSpecialty, string> = {
      mechanical: "Mecánica",
      electrical: "Eléctrica",
      bodywork: "Carrocería",
      tires: "Neumáticos",
      diagnostics: "Diagnosis",
      ac: "Climatización",
      brakes: "Frenos",
      transmission: "Transmisión",
      engine: "Motor",
      general: "General",
    };
    return labels[spec];
  }

  getStatusBadgeClass(status: WorkshopStatus): string {
    const classes: Record<WorkshopStatus, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      maintenance: "badge-warning",
      certification_pending: "badge-info",
      suspended: "badge-error",
    };
    return classes[status];
  }

  getStatusLabel(status: WorkshopStatus): string {
    const labels: Record<WorkshopStatus, string> = {
      active: "Activo",
      inactive: "Inactivo",
      maintenance: "En mantenimiento",
      certification_pending: "Certificación pendiente",
      suspended: "Suspendido",
    };
    return labels[status];
  }
}
