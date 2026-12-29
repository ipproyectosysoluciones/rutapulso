import { Component, signal, computed } from "@angular/core";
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
  Settings,
  MapPin,
  Fuel,
  Wrench,
  Shield,
  User,
  Package,
  Tag,
  Car,
  Bus,
  Bike,
  Truck as Truck2,
  IdCard,
  AlertCircle,
  Clock,
  Award,
  Star,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type DriverStatus = "active" | "inactive" | "suspended" | "on_leave";
type IdCardType = "B" | "C" | "C+E" | "D" | "D+E" | "other";

interface Driver {
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  status: DriverStatus;
  licenseNumber: string;
  licenseType: IdCardType;
  licenseExpiry: string;
  licenseCountry: string;
  adrCertified: boolean;
  adrExpiry?: string;
  tacographCardNumber: string;
  tacographCardExpiry: string;
  medicalExpiry: string;
  hireDate: string;
  baseLocation: string;
  assignedVehicleId?: string;
  assignedVehiclePlate?: string;
  totalDrivingHours: number;
  incidentsCount: number;
  rating: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-fleet-drivers",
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
            <lucide-icon [img]="UserIcon" class="w-6 h-6 text-navy-950" />
          </div>
          <div>
            <h1
              class="font-display font-bold text-2xl text-navy-950 dark:text-white"
            >
              Conductores
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona conductores y licencias
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateDriverModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo conductor
        </rtp-button>
      </div>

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
                Total conductores
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ drivers().length }}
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
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="IdCardIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Licencias por vencer (30d)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ expiringIdCardsCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="AlertTriangleIcon"
                class="w-6 h-6 text-red-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Con incidentes
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ withIncidentsCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar conductores..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterDrivers()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterDrivers()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activo</option>
                <option value="inactive">Inactivo</option>
                <option value="suspended">Suspendido</option>
                <option value="on_leave">En baja</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Conductor</th>
                <th>Empleado</th>
                <th>Licencia</th>
                <th>Tipo</th>
                <th>Vence licencia</th>
                <th>Estado</th>
                <th>Vehículo asignado</th>
                <th>Horas conducción</th>
                <th>Valoración</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (driver of paginatedDrivers(); track driver.id) {
                <tr>
                  <td>
                    <div class="flex items-center gap-3">
                      <div
                        class="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                      >
                        <span class="font-bold text-amber-600"
                          >{{ driver.firstName[0]
                          }}{{ driver.lastName[0] }}</span
                        >
                      </div>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ driver.firstName }} {{ driver.lastName }}
                        </p>
                        <p class="text-sm text-navy-500 dark:text-navy-400">
                          {{ driver.email }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="font-mono">{{ driver.employeeId }}</td>
                  <td class="font-mono">{{ driver.licenseNumber }}</td>
                  <td>
                    <span class="badge badge-info">{{
                      driver.licenseType
                    }}</span>
                  </td>
                  <td
                    class="whitespace-nowrap"
                    [class.text-red-600]="isIdCardExpiringSoon(driver)"
                  >
                    {{ formatDate(driver.licenseExpiry) }}
                    @if (isIdCardExpiringSoon(driver)) {
                      <lucide-icon
                        [img]="AlertCircleIcon"
                        class="w-3 h-3 inline ml-1 text-red-500"
                      />
                    }
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(driver.status)"
                    >
                      {{ getStatusLabel(driver.status) }}
                    </span>
                  </td>
                  <td>{{ driver.assignedVehiclePlate || "-" }}</td>
                  <td class="font-mono">
                    {{ formatNumber(driver.totalDrivingHours) }} h
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      @for (star of [1, 2, 3, 4, 5]; track star) {
                        <lucide-icon
                          [img]="star <= driver.rating ? StarIcon : StarIcon"
                          class="w-4 h-4"
                          [class.text-amber-400]="star <= driver.rating"
                          [class.text-navy-300]="star > driver.rating"
                          [class.dark:text-navy-600]="star > driver.rating"
                        />
                      }
                    </div>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewDriver(driver)"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editDriver(driver)"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewDocuments(driver)"
                      >
                        <lucide-icon [img]="FileTextIcon" class="w-4 h-4" />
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
                      [img]="UserIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron conductores</p>
                    @if (searchTerm() || statusFilter()) {
                      <p class="text-sm mt-1">Intenta ajustar los filtros</p>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (totalPages() > 1) {
          <div
            class="p-4 border-t border-navy-200 dark:border-navy-700 flex items-center justify-between"
          >
            <p class="text-sm text-navy-600 dark:text-navy-400">
              Mostrando {{ (currentPage() - 1) * pageSize + 1 }} -
              {{ Math.min(currentPage() * pageSize, filteredDrivers().length) }}
              de {{ filteredDrivers().length }}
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
export class DriversComponent {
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
  readonly SettingsIcon = Settings;
  readonly MapPinIcon = MapPin;
  readonly FuelIcon = Fuel;
  readonly WrenchIcon = Wrench;
  readonly ShieldIcon = Shield;
  readonly UserIcon = User;
  readonly PackageIcon = Package;
  readonly TagIcon = Tag;
  readonly CarIcon = Car;
  readonly BusIcon = Bus;
  readonly BikeIcon = Bike;
  readonly Truck2Icon = Truck2;
  readonly IdCardIcon = IdCard;
  readonly AlertCircleIcon = AlertCircle;
  readonly ClockIcon = Clock;
  readonly AwardIcon = Award;
  readonly StarIcon = Star;

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "suspended" | "on_leave" | "">(
    "",
  );
  currentPage = signal(1);
  pageSize = 10;

  drivers = signal<Driver[]>([
    {
      id: "DRV-001",
      employeeId: "EMP-001",
      firstName: "Juan",
      lastName: "Pérez",
      email: "juan.perez@rutapulso.com",
      phone: "+34 600 123 456",
      status: "active",
      licenseNumber: "B12345678",
      licenseType: "C+E",
      licenseExpiry: "2026-05-15",
      licenseCountry: "ES",
      adrCertified: true,
      adrExpiry: "2025-08-20",
      tacographCardNumber: "TC-12345678",
      tacographCardExpiry: "2027-03-10",
      medicalExpiry: "2025-06-15",
      hireDate: "2020-03-15",
      baseLocation: "Madrid",
      assignedVehicleId: "VEH-001",
      assignedVehiclePlate: "ABC-1234",
      totalDrivingHours: 45800,
      incidentsCount: 0,
      rating: 4.8,
      notes: "Conductor experimentado, ruta internacional",
      createdAt: "2020-03-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "DRV-002",
      employeeId: "EMP-002",
      firstName: "María",
      lastName: "García",
      email: "maria.garcia@rutapulso.com",
      phone: "+34 600 234 567",
      status: "active",
      licenseNumber: "B23456789",
      licenseType: "C+E",
      licenseExpiry: "2027-01-20",
      licenseCountry: "ES",
      adrCertified: true,
      adrExpiry: "2025-11-15",
      tacographCardNumber: "TC-23456789",
      tacographCardExpiry: "2026-09-20",
      medicalExpiry: "2025-07-20",
      hireDate: "2022-01-10",
      baseLocation: "Sevilla",
      assignedVehicleId: "VEH-002",
      assignedVehiclePlate: "XYZ-789",
      totalDrivingHours: 28500,
      incidentsCount: 1,
      rating: 4.6,
      notes: "Certificada ADR, mercancías peligrosas",
      createdAt: "2022-01-10",
      updatedAt: "2024-12-12",
    },
    {
      id: "DRV-003",
      employeeId: "EMP-003",
      firstName: "Carlos",
      lastName: "López",
      email: "carlos.lopez@rutapulso.com",
      phone: "+34 600 345 678",
      status: "active",
      licenseNumber: "B34567890",
      licenseType: "C",
      licenseExpiry: "2024-12-30",
      licenseCountry: "ES",
      adrCertified: false,
      tacographCardNumber: "TC-34567890",
      tacographCardExpiry: "2025-04-15",
      medicalExpiry: "2025-02-10",
      hireDate: "2019-06-01",
      baseLocation: "Madrid",
      assignedVehicleId: "VEH-003",
      assignedVehiclePlate: "FLT-005",
      totalDrivingHours: 52100,
      incidentsCount: 2,
      rating: 4.2,
      notes: "Licencia próxima a vencer",
      createdAt: "2019-06-01",
      updatedAt: "2024-12-15",
    },
    {
      id: "DRV-004",
      employeeId: "EMP-004",
      firstName: "Ana",
      lastName: "Martín",
      email: "ana.martin@rutapulso.com",
      phone: "+34 600 456 789",
      status: "active",
      licenseNumber: "B45678901",
      licenseType: "C+E",
      licenseExpiry: "2028-09-05",
      licenseCountry: "ES",
      adrCertified: true,
      adrExpiry: "2026-03-05",
      tacographCardNumber: "TC-45678901",
      tacographCardExpiry: "2027-09-05",
      medicalExpiry: "2025-09-05",
      hireDate: "2021-09-01",
      baseLocation: "Barcelona",
      assignedVehicleId: "VEH-004",
      assignedVehiclePlate: "TRK-222",
      totalDrivingHours: 31200,
      incidentsCount: 0,
      rating: 4.9,
      notes: "Mejor valoración flota",
      createdAt: "2021-09-01",
      updatedAt: "2024-12-10",
    },
    {
      id: "DRV-005",
      employeeId: "EMP-005",
      firstName: "Pedro",
      lastName: "Sánchez",
      email: "pedro.sanchez@rutapulso.com",
      phone: "+34 600 567 890",
      status: "inactive",
      licenseNumber: "B56789012",
      licenseType: "C",
      licenseExpiry: "2025-02-15",
      licenseCountry: "ES",
      adrCertified: false,
      tacographCardNumber: "TC-56789012",
      tacographCardExpiry: "2026-02-15",
      medicalExpiry: "2024-12-01",
      hireDate: "2018-02-15",
      baseLocation: "Valencia",
      assignedVehicleId: undefined,
      assignedVehiclePlate: undefined,
      totalDrivingHours: 68400,
      incidentsCount: 3,
      rating: 3.8,
      notes: "Baja médica temporal",
      createdAt: "2018-02-15",
      updatedAt: "2024-12-01",
    },
  ]);

  filteredDrivers = computed(() => {
    let result = this.drivers();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();

    if (term) {
      result = result.filter(
        (d: any) =>
          d.firstName.toLowerCase().includes(term) ||
          d.lastName.toLowerCase().includes(term) ||
          d.email.toLowerCase().includes(term) ||
          d.employeeId.toLowerCase().includes(term) ||
          d.licenseNumber.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((d: any) => d.status === status);
    }

    return result.sort((a: any, b: any) =>
      (a.lastName + a.firstName).localeCompare(b.lastName + b.firstName),
    );
  });

  paginatedDrivers = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredDrivers().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredDrivers().length / this.pageSize),
  );

  activeCount = computed(
    () => this.drivers().filter((d: any) => d.status === "active").length,
  );
  expiringIdCardsCount = computed(() => {
    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return this.drivers().filter(
      (d: any) => new Date(d.licenseExpiry) <= in30Days,
    ).length;
  });
  withIncidentsCount = computed(
    () => this.drivers().filter((d: any) => d.incidentsCount > 0).length,
  );

  filterDrivers() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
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

  isIdCardExpiringSoon(driver: Driver): boolean {
    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return new Date(driver.licenseExpiry) <= in30Days;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      suspended: "badge-error",
      on_leave: "badge-warning",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activo",
      inactive: "Inactivo",
      suspended: "Suspendido",
      on_leave: "En baja",
    };
    return labels[status] || status;
  }

  viewDriver(driver: any) {
    console.log("View driver", driver);
  }

  editDriver(driver: any) {
    console.log("Edit driver", driver);
  }

  viewDocuments(driver: any) {
    console.log("View documents", driver);
  }

  openCreateDriverModal() {
    console.log("Open create driver modal");
  }
}
