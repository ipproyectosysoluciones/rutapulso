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
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type VehicleType =
  "truck" | "van" | "bus" | "car" | "motorcycle" | "trailer" | "other";
type VehicleStatus = "active" | "inactive" | "maintenance" | "retired";

interface Vehicle {
  id: string;
  plate: string;
  vin: string;
  brand: string;
  model: string;
  year: number;
  type: VehicleType;
  status: VehicleStatus;
  fuelType: "diesel" | "gasoline" | "electric" | "hybrid" | "cng" | "lng";
  capacity: { value: number; unit: "kg" | "m3" | "passengers" };
  currentOdometer: number;
  currentLocation?: { lat: number; lng: number; address: string };
  assignedDriverId?: string;
  assignedDriverName?: string;
  purchaseDate: string;
  purchasePrice: number;
  insuranceExpiry: string;
  inspectionExpiry: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-fleet-vehicles",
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
              Vehículos
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona la flota de vehículos
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateVehicleModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo vehículo
        </rtp-button>
      </div>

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
                Total vehículos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ vehicles().length }}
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
              <lucide-icon [img]="WrenchIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                En mantenimiento
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ maintenanceCount() }}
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
                ITV/Seguro por vencer
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ expiringSoonCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar vehículos..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterVehicles()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterVehicles()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activo</option>
                <option value="inactive">Inactivo</option>
                <option value="maintenance">En mantenimiento</option>
                <option value="retired">Retirado</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterVehicles()"
              >
                <option value="">Todos los tipos</option>
                <option value="truck">Camión</option>
                <option value="van">Furgoneta</option>
                <option value="bus">Autobús</option>
                <option value="car">Turismo</option>
                <option value="motorcycle">Motocicleta</option>
                <option value="trailer">Remolque</option>
                <option value="other">Otro</option>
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
                <th>Vehículo</th>
                <th>Placa</th>
                <th>Tipo</th>
                <th>Marca/Modelo</th>
                <th>Año</th>
                <th>Combustible</th>
                <th>Kilometraje</th>
                <th>Estado</th>
                <th>Conductor</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (vehicle of paginatedVehicles(); track vehicle.id) {
                <tr>
                  <td>
                    <div class="flex items-center gap-3">
                      <div
                        class="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                      >
                        <lucide-icon
                          [img]="getTypeIcon(vehicle.type)"
                          class="w-5 h-5 text-amber-600"
                        />
                      </div>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ vehicle.brand }} {{ vehicle.model }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{ vehicle.id }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="font-mono font-medium">{{ vehicle.plate }}</td>
                  <td>
                    <span class="badge badge-neutral badge-sm">{{
                      getTypeLabel(vehicle.type)
                    }}</span>
                  </td>
                  <td>{{ vehicle.brand }} {{ vehicle.model }}</td>
                  <td class="whitespace-nowrap">{{ vehicle.year }}</td>
                  <td>
                    <span class="badge badge-info">{{
                      getFuelLabel(vehicle.fuelType)
                    }}</span>
                  </td>
                  <td class="font-mono">
                    {{ formatNumber(vehicle.currentOdometer) }} km
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(vehicle.status)"
                    >
                      {{ getStatusLabel(vehicle.status) }}
                    </span>
                  </td>
                  <td>{{ vehicle.assignedDriverName || "-" }}</td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewVehicle(vehicle)"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editVehicle(vehicle)"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="assignDriver(vehicle)"
                      >
                        <lucide-icon [img]="UserIcon" class="w-4 h-4" />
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
                      [img]="TruckIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron vehículos</p>
                    @if (searchTerm() || statusFilter() || typeFilter()) {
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
              {{
                Math.min(currentPage() * pageSize, filteredVehicles().length)
              }}
              de {{ filteredVehicles().length }}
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
export class VehiclesComponent {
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

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "maintenance" | "retired" | "">(
    "",
  );
  typeFilter = signal<
    "truck" | "van" | "bus" | "car" | "motorcycle" | "trailer" | "other" | ""
  >("");
  currentPage = signal(1);
  pageSize = 10;

  vehicles = signal<Vehicle[]>([
    {
      id: "VEH-001",
      plate: "ABC-1234",
      vin: "WVWZZZ1JZ4W123456",
      brand: "IVECO",
      model: "Stralis 460",
      year: 2022,
      type: "truck",
      status: "active",
      fuelType: "diesel",
      capacity: { value: 24000, unit: "kg" },
      currentOdometer: 125430,
      currentLocation: {
        lat: 40.4168,
        lng: -3.7038,
        address: "Madrid, España",
      },
      assignedDriverId: "DRV-001",
      assignedDriverName: "Juan Pérez",
      purchaseDate: "2022-03-15",
      purchasePrice: 125000,
      insuranceExpiry: "2025-03-15",
      inspectionExpiry: "2025-09-15",
      notes: "Vehículo principal ruta Madrid-Barcelona",
      createdAt: "2022-03-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "VEH-002",
      plate: "XYZ-789",
      vin: "WVWZZZ1JZ4W123457",
      brand: "MAN",
      model: "TGX 500",
      year: 2023,
      type: "truck",
      status: "active",
      fuelType: "diesel",
      capacity: { value: 25000, unit: "kg" },
      currentOdometer: 89200,
      currentLocation: {
        lat: 37.3891,
        lng: -5.9845,
        address: "Sevilla, España",
      },
      assignedDriverId: "DRV-002",
      assignedDriverName: "María García",
      purchaseDate: "2023-01-20",
      purchasePrice: 135000,
      insuranceExpiry: "2025-01-20",
      inspectionExpiry: "2025-07-20",
      notes: "Nueva adquisición 2023",
      createdAt: "2023-01-20",
      updatedAt: "2024-12-12",
    },
    {
      id: "VEH-003",
      plate: "FLT-005",
      vin: "WVWZZZ1JZ4W123458",
      brand: "Scania",
      model: "R 450",
      year: 2021,
      type: "truck",
      status: "maintenance",
      fuelType: "diesel",
      capacity: { value: 24500, unit: "kg" },
      currentOdometer: 187500,
      assignedDriverId: "DRV-003",
      assignedDriverName: "Carlos López",
      purchaseDate: "2021-06-10",
      purchasePrice: 115000,
      insuranceExpiry: "2025-06-10",
      inspectionExpiry: "2024-12-20",
      notes: "En taller por revisión de frenos",
      createdAt: "2021-06-10",
      updatedAt: "2024-12-15",
    },
    {
      id: "VEH-004",
      plate: "TRK-222",
      vin: "WVWZZZ1JZ4W123459",
      brand: "Volvo",
      model: "FH 500",
      year: 2022,
      type: "truck",
      status: "active",
      fuelType: "diesel",
      capacity: { value: 25500, unit: "kg" },
      currentOdometer: 95800,
      currentLocation: {
        lat: 41.3851,
        lng: 2.1734,
        address: "Barcelona, España",
      },
      assignedDriverId: "DRV-004",
      assignedDriverName: "Ana Martín",
      purchaseDate: "2022-09-05",
      purchasePrice: 140000,
      insuranceExpiry: "2025-09-05",
      inspectionExpiry: "2025-03-05",
      notes: "Ruta internacional",
      createdAt: "2022-09-05",
      updatedAt: "2024-12-10",
    },
    {
      id: "VEH-005",
      plate: "LOG-001",
      vin: "WVWZZZ1JZ4W123460",
      brand: "DAF",
      model: "XF 480",
      year: 2020,
      type: "truck",
      status: "inactive",
      fuelType: "diesel",
      capacity: { value: 24000, unit: "kg" },
      currentOdometer: 245000,
      assignedDriverId: undefined,
      assignedDriverName: undefined,
      purchaseDate: "2020-02-15",
      purchasePrice: 110000,
      insuranceExpiry: "2024-02-15",
      inspectionExpiry: "2024-08-15",
      notes: "Pendiente decisión venta/renovación",
      createdAt: "2020-02-15",
      updatedAt: "2024-12-01",
    },
  ]);

  filteredVehicles = computed(() => {
    let result = this.vehicles();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();

    if (term) {
      result = result.filter(
        (v: any) =>
          v.plate.toLowerCase().includes(term) ||
          v.brand.toLowerCase().includes(term) ||
          v.model.toLowerCase().includes(term) ||
          v.id.toLowerCase().includes(term) ||
          v.vin.toLowerCase().includes(term) ||
          v.assignedDriverName?.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((v: any) => v.status === status);
    }
    if (type) {
      result = result.filter((v: any) => v.type === type);
    }

    return result.sort((a: any, b: any) => a.plate.localeCompare(b.plate));
  });

  paginatedVehicles = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredVehicles().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredVehicles().length / this.pageSize),
  );

  activeCount = computed(
    () => this.vehicles().filter((v: any) => v.status === "active").length,
  );
  maintenanceCount = computed(
    () => this.vehicles().filter((v: any) => v.status === "maintenance").length,
  );
  expiringSoonCount = computed(() => {
    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return this.vehicles().filter(
      (v: any) =>
        new Date(v.insuranceExpiry) <= in30Days ||
        new Date(v.inspectionExpiry) <= in30Days,
    ).length;
  });

  filterVehicles() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  formatNumber(num: number): string {
    return new Intl.NumberFormat("es-ES").format(num);
  }

  getTypeIcon(type: string) {
    const icons: Record<string, any> = {
      truck: this.Truck2Icon,
      van: this.PackageIcon,
      bus: this.BusIcon,
      car: this.CarIcon,
      motorcycle: this.BikeIcon,
      trailer: this.TagIcon,
      other: this.SettingsIcon,
    };
    return icons[type] || this.Truck2Icon;
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      truck: "Camión",
      van: "Furgoneta",
      bus: "Autobús",
      car: "Turismo",
      motorcycle: "Motocicleta",
      trailer: "Remolque",
      other: "Otro",
    };
    return labels[type] || type;
  }

  getFuelLabel(fuelType: string): string {
    const labels: Record<string, string> = {
      diesel: "Diésel",
      gasoline: "Gasolina",
      electric: "Eléctrico",
      hybrid: "Híbrido",
      cng: "GNC",
      lng: "GNL",
    };
    return labels[fuelType] || fuelType;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      maintenance: "badge-warning",
      retired: "badge-error",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activo",
      inactive: "Inactivo",
      maintenance: "Mantenimiento",
      retired: "Retirado",
    };
    return labels[status] || status;
  }

  viewVehicle(vehicle: any) {
    console.log("View vehicle", vehicle);
  }

  editVehicle(vehicle: any) {
    console.log("Edit vehicle", vehicle);
  }

  assignDriver(vehicle: any) {
    console.log("Assign driver", vehicle);
  }

  openCreateVehicleModal() {
    console.log("Open create vehicle modal");
  }
}
