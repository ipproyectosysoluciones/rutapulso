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
  MapPin,
  Fuel,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Truck as TruckIcon,
  Star,
  Copy,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type StationStatus = "active" | "inactive" | "maintenance" | "closed";

interface FuelStation {
  id: string;
  code: string;
  name: string;
  brand: string;
  address: string;
  city: string;
  country: string;
  postalCode: string;
  phone: string;
  email: string;
  latitude: number;
  longitude: number;
  fuelTypes: string[];
  status: StationStatus;
  isPreferred: boolean;
  openingHours: { open: string; close: string; days: string[] };
  contactPerson: string;
  contactPhone: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-fuel-stations",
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
              Estaciones de Combustible
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona estaciones de servicio y proveedores
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateStationModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva estación
        </rtp-button>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="MapPinIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total estaciones
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ stations().length }}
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
              <lucide-icon [img]="StarIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Preferidas</p>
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
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="FuelIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Tipos de combustible
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ totalFuelTypes() }}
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
              placeholder="Buscar estaciones..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterStations()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterStations()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activas</option>
                <option value="inactive">Inactivas</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="closed">Cerradas</option>
              </select>
              <select
                class="input"
                [(ngModel)]="fuelTypeFilter"
                (ngModelChange)="filterStations()"
              >
                <option value="">Todos los combustibles</option>
                <option value="diesel">Diésel</option>
                <option value="gasoline">Gasolina</option>
                <option value="adblue">AdBlue</option>
                <option value="cng">GNC</option>
                <option value="lng">GNL</option>
                <option value="hydrogen">Hidrógeno</option>
                <option value="electric">Eléctrico</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Stations Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Estación</th>
                <th>Marca</th>
                <th>Ubicación</th>
                <th>Combustibles</th>
                <th>Estado</th>
                <th>Preferida</th>
                <th>Horario</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (station of paginatedStations(); track station.id) {
                <tr>
                  <td>
                    <div class="flex items-center gap-3">
                      <div
                        class="w-10 h-10 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                      >
                        <lucide-icon
                          [img]="FuelIcon"
                          class="w-5 h-5 text-amber-600"
                        />
                      </div>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ station.name }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{ station.code }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ station.brand }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <lucide-icon
                        [img]="MapPinIcon"
                        class="w-4 h-4 text-navy-400"
                      />
                      <span class="text-navy-600 dark:text-navy-400"
                        >{{ station.city }}, {{ station.country }}</span
                      >
                    </div>
                  </td>
                  <td>
                    <div class="flex flex-wrap gap-1">
                      @for (fuel of station.fuelTypes; track fuel) {
                        <span class="badge badge-info badge-sm">{{
                          fuel
                        }}</span>
                      }
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(station.status)"
                    >
                      {{ getStatusLabel(station.status) }}
                    </span>
                  </td>
                  <td class="text-center">
                    @if (station.isPreferred) {
                      <lucide-icon
                        [img]="StarIcon"
                        class="w-5 h-5 text-amber-500"
                        title="Estación preferida"
                      />
                    } @else {
                      <span class="text-navy-400">-</span>
                    }
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ station.openingHours.open }} -
                    {{ station.openingHours.close }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewStation(station)"
                        aria-label="Ver estación"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editStation(station)"
                        aria-label="Editar estación"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="duplicateStation(station)"
                        aria-label="Duplicar estación"
                      >
                        <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                      </rtp-button>
                      <div
                        class="relative"
                        (click)="toggleStationMenu(station, $event)"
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
                        @if (stationMenuOpen() === station.id) {
                          <div
                            class="absolute right-0 mt-1 w-48 bg-white dark:bg-navy-800 rounded-lg shadow-lg border border-navy-200 dark:border-navy-700 py-1 z-10"
                          >
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewPrices(station)"
                            >
                              <lucide-icon
                                [img]="FileTextIcon"
                                class="w-4 h-4"
                              />
                              Ver precios
                            </button>
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="setAsPreferred(station)"
                            >
                              <lucide-icon [img]="StarIcon" class="w-4 h-4" />
                              {{
                                station.isPreferred
                                  ? "Quitar preferida"
                                  : "Marcar preferida"
                              }}
                            </button>
                            <hr
                              class="my-1 border-navy-200 dark:border-navy-700"
                            />
                            @if (station.status === "active") {
                              <button
                                class="w-full px-4 py-2 text-left text-warning-600 hover:bg-warning-50 dark:hover:bg-warning-900/20 flex items-center gap-2"
                                (click)="closeStation(station)"
                              >
                                <lucide-icon
                                  [img]="XCircleIcon"
                                  class="w-4 h-4"
                                />
                                Cerrar temporalmente
                              </button>
                            } @else if (station.status === "inactive") {
                              <button
                                class="w-full px-4 py-2 text-left text-success-600 hover:bg-success-50 dark:hover:bg-success-900/20 flex items-center gap-2"
                                (click)="reactivateStation(station)"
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
                              (click)="deleteStation(station)"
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
                    colspan="8"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="MapPinIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron estaciones</p>
                    @if (searchTerm() || statusFilter() || fuelTypeFilter()) {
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
                Math.min(currentPage() * pageSize(), filteredStations().length)
              }}
              de {{ filteredStations().length }}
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
export class StationsComponent {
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
  readonly MapPinIcon = MapPin;
  readonly FuelIcon = Fuel;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly CopyIcon = ChevronLeft;
  readonly StarIcon = Star;
  readonly CopyIcon2 = Copy;
  readonly XCircleIcon2 = XCircle;

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "maintenance" | "closed" | "">(
    "",
  );
  fuelTypeFilter = signal<
    | "diesel"
    | "gasoline"
    | "adblue"
    | "cng"
    | "lng"
    | "hydrogen"
    | "electric"
    | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;
  stationMenuOpen = signal<string | null | undefined>(null);

  stations = signal([
    {
      id: "STN-001",
      code: "STN-001",
      name: "Repsol Madrid A-2",
      brand: "Repsol",
      address: "Ctra. A-2 Km 15",
      city: "Madrid",
      country: "España",
      postalCode: "28805",
      phone: "+34 91 123 4567",
      email: "madrid@repsol.com",
      latitude: 40.4168,
      longitude: -3.7038,
      fuelTypes: ["Diesel", "Gasolina 95", "Gasolina 98", "AdBlue"],
      status: "active",
      isPreferred: true,
      openingHours: {
        open: "06:00",
        close: "22:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      },
      contactPerson: "Carlos Ruiz",
      contactPhone: "+34 91 123 4567",
      createdAt: "2023-01-15",
      updatedAt: "2024-12-01",
    },
    {
      id: "STN-002",
      code: "STN-002",
      name: "Cepsa Bilbao Norte",
      brand: "Cepsa",
      address: "Pol. Ind. Arasur",
      city: "Bilbao",
      country: "España",
      postalCode: "48014",
      phone: "+34 94 555 1234",
      email: "bilbao@cepsa.com",
      latitude: 43.263,
      longitude: -2.935,
      fuelTypes: ["Diesel", "Gasolina 95", "AdBlue", "GNC"],
      status: "active",
      isPreferred: true,
      openingHours: {
        open: "07:00",
        close: "21:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      },
      contactPerson: "Javier López",
      contactPhone: "+34 94 555 1234",
      createdAt: "2023-03-20",
      updatedAt: "2024-11-15",
    },
    {
      id: "STN-003",
      code: "STN-003",
      name: "Shell Sevilla Sur",
      brand: "Shell",
      address: "Ctra. Cádiz Km 12",
      city: "Sevilla",
      country: "España",
      postalCode: "41013",
      phone: "+34 95 111 2222",
      email: "sevilla@shell.com",
      latitude: 37.3891,
      longitude: -5.9845,
      fuelTypes: [
        "Diesel",
        "Gasolina 95",
        "Gasolina 98",
        "AdBlue",
        "Hidrógeno",
      ],
      status: "active",
      isPreferred: false,
      openingHours: {
        open: "07:00",
        close: "23:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      },
      contactPerson: "Antonio García",
      contactPhone: "+34 95 111 2222",
      createdAt: "2023-07-10",
      updatedAt: "2024-10-20",
    },
    {
      id: "STN-004",
      code: "STN-004",
      name: "BP Barcelona Centro",
      brand: "BP",
      address: "Av. Diagonal 450",
      city: "Barcelona",
      country: "España",
      postalCode: "08036",
      phone: "+34 93 333 4444",
      email: "barcelona@bp.com",
      latitude: 41.3851,
      longitude: 2.1734,
      fuelTypes: ["Diesel", "Gasolina 95", "AdBlue", "GNC", "Eléctrico"],
      status: "active",
      isPreferred: true,
      openingHours: {
        open: "06:00",
        close: "23:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
      },
      contactPerson: "Marta García",
      contactPhone: "+34 93 333 4444",
      createdAt: "2023-11-01",
      updatedAt: "2024-12-01",
    },
    {
      id: "STN-005",
      code: "STN-005",
      name: "Galp Madrid Norte",
      brand: "Galp",
      address: "Av. América 50",
      city: "Madrid",
      country: "España",
      postalCode: "28028",
      phone: "+34 91 555 6666",
      email: "madrid@galp.com",
      latitude: 40.432,
      longitude: -3.662,
      fuelTypes: ["Diesel", "Gasolina 95", "AdBlue"],
      status: "maintenance",
      isPreferred: false,
      openingHours: {
        open: "07:00",
        close: "20:00",
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
      },
      contactPerson: "Luis Martín",
      contactPhone: "+34 91 555 6666",
      createdAt: "2024-11-01",
      updatedAt: "2024-11-15",
    },
  ]);

  filteredStations = computed(() => {
    let result = this.stations();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const fuelType = this.fuelTypeFilter();

    if (term) {
      result = result.filter(
        (s: any) =>
          s.name.toLowerCase().includes(term) ||
          s.code.toLowerCase().includes(term) ||
          s.city.toLowerCase().includes(term) ||
          s.brand.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((s: any) => s.status === status);
    }
    if (fuelType) {
      result = result.filter((s: any) => s.fuelTypes.includes(fuelType));
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  });

  paginatedStations = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredStations().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredStations().length / this.pageSize),
  );

  activeCount = computed(
    () => this.stations().filter((s: any) => s.status === "active").length,
  );
  preferredCount = computed(
    () => this.stations().filter((s: any) => s.isPreferred).length,
  );
  totalFuelTypes = computed(() => {
    const types = new Set<string>();
    this.stations().forEach((s: any) =>
      s.fuelTypes.forEach((f: string) => types.add(f)),
    );
    return types.size;
  });

  filterStations() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateStationModal() {
    console.log("Create station modal");
  }

  viewStation(station: any) {
    console.log("View station", station);
  }

  editStation(station: any) {
    console.log("Edit station", station);
  }

  duplicateStation(station: any) {
    console.log("Duplicate station", station);
  }

  viewPrices(station: any) {
    console.log("View prices", station);
    this.stationMenuOpen.set(null);
  }

  setAsPreferred(station: any) {
    console.log("Set as preferred", station);
    this.stationMenuOpen.set(null);
  }

  closeStation(station: any) {
    console.log("Close station", station);
    this.stationMenuOpen.set(null);
  }

  reactivateStation(station: any) {
    console.log("Reactivate station", station);
    this.stationMenuOpen.set(null);
  }

  deleteStation(station: any) {
    console.log("Delete station", station);
    this.stationMenuOpen.set(null);
  }

  toggleStationMenu(station: any, event: MouseEvent) {
    event.stopPropagation();
    this.stationMenuOpen.set(
      this.stationMenuOpen() === station.id ? null : station.id,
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

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      maintenance: "badge-warning",
      closed: "badge-error",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activa",
      inactive: "Inactiva",
      maintenance: "Mantenimiento",
      closed: "Cerrada",
    };
    return labels[status] || status;
  }
}
