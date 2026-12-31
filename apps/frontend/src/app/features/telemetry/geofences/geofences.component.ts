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
  MapPin,
  Shield,
  Map,
  Flag,
  X,
  Circle,
  Home,
  Building2,
  CircleDot,
  CheckIcon,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type GeofenceType = "circle" | "polygon" | "corridor";
type GeofenceStatus = "active" | "inactive" | "draft" | "archived";
type GeofenceCategory =
  | "restricted"
  | "allowed"
  | "warning"
  | "depot"
  | "customer"
  | "fuel"
  | "maintenance";

interface Geofence {
  id: string;
  name: string;
  description: string;
  type: GeofenceType;
  category: GeofenceCategory;
  status: GeofenceStatus;
  coordinates: { lat: number; lng: number }[];
  center: { lat: number; lng: number };
  radius?: number;
  polygonPoints?: { lat: number; lng: number }[];
  corridorWidth?: number;
  assignedVehicles: string[];
  assignedDrivers: string[];
  alertOnEntry: boolean;
  alertOnExit: boolean;
  alertOnDwell: boolean;
  maxDwellTime?: number;
  schedule?: { days: string[]; startTime: string; endTime: string };
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

@Component({
  selector: "rtp-telemetry-geofences",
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
              Geocercas
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona zonas geográficas y alertas perimetrales
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateGeofenceModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nueva geocerca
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
                Total geocercas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ geofences().length }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ShieldIcon" class="w-6 h-6 text-green-600" />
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
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Con alertas
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ withAlertsCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="MapPinIcon" class="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Vehículos asignados
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ totalAssignedVehicles() }}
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
              placeholder="Buscar geocercas..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterGeofences()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterGeofences()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activas</option>
                <option value="inactive">Inactivas</option>
                <option value="draft">Borrador</option>
                <option value="archived">Archivadas</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterGeofences()"
              >
                <option value="">Todos los tipos</option>
                <option value="circle">Círculo</option>
                <option value="polygon">Polígono</option>
                <option value="corridor">Corredor</option>
              </select>
              <select
                class="input"
                [(ngModel)]="categoryFilter"
                (ngModelChange)="filterGeofences()"
              >
                <option value="">Todas las categorías</option>
                <option value="restricted">Restringida</option>
                <option value="allowed">Permitida</option>
                <option value="warning">Advertencia</option>
                <option value="depot">Depósito</option>
                <option value="customer">Cliente</option>
                <option value="fuel">Combustible</option>
                <option value="maintenance">Mantenimiento</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Geofences Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Geocerca</th>
                <th>Tipo</th>
                <th>Categoría</th>
                <th>Estado</th>
                <th>Centro</th>
                <th>Radio / Área</th>
                <th>Vehículos</th>
                <th>Alertas</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (geofence of paginatedGeofences(); track geofence.id) {
                <tr>
                  <td>
                    <div>
                      <p class="font-medium text-navy-900 dark:text-white">
                        {{ geofence.name }}
                      </p>
                      <p
                        class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                      >
                        {{ geofence.id }}
                      </p>
                    </div>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getTypeBadgeClass(geofence.type)"
                    >
                      {{ getTypeLabel(geofence.type) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getCategoryBadgeClass(geofence.category)"
                    >
                      {{ getCategoryLabel(geofence.category) }}
                    </span>
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(geofence.status)"
                    >
                      {{ getStatusLabel(geofence.status) }}
                    </span>
                  </td>
                  <td class="font-mono text-sm">
                    {{ geofence.center.lat.toFixed(4) }},
                    {{ geofence.center.lng.toFixed(4) }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    @if (geofence.type === "circle") {
                      {{ geofence.radius }} m
                    } @else {
                      {{ geofence.polygonPoints?.length || 0 }} puntos
                    }
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ geofence.assignedVehicles.length }}
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      @if (geofence.alertOnEntry) {
                        <span class="badge badge-info badge-sm">Entrada</span>
                      }
                      @if (geofence.alertOnExit) {
                        <span class="badge badge-error badge-sm">Salida</span>
                      }
                      @if (geofence.alertOnDwell) {
                        <span class="badge badge-warning badge-sm"
                          >Permanencia</span
                        >
                      }
                    </div>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewGeofence(geofence)"
                        aria-label="Ver geocerca"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editGeofence(geofence)"
                        aria-label="Editar geocerca"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="duplicateGeofence(geofence)"
                        aria-label="Duplicar geocerca"
                      >
                        <lucide-icon [img]="CopyIcon" class="w-4 h-4" />
                      </rtp-button>
                      <div
                        class="relative"
                        (click)="toggleGeofenceMenu(geofence, $event)"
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
                        @if (geofenceMenuOpen() === geofence.id) {
                          <div
                            class="absolute right-0 mt-1 w-48 bg-white dark:bg-navy-800 rounded-lg shadow-lg border border-navy-200 dark:border-navy-700 py-1 z-10"
                          >
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewOnMap(geofence)"
                            >
                              <lucide-icon [img]="MapIcon" class="w-4 h-4" />
                              Ver en mapa
                            </button>
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="testGeofence(geofence)"
                            >
                              <lucide-icon [img]="CheckIcon" class="w-4 h-4" />
                              Probar geocerca
                            </button>
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewAlerts(geofence)"
                            >
                              <lucide-icon [img]="BellIcon" class="w-4 h-4" />
                              Ver alertas
                            </button>
                            <hr
                              class="my-1 border-navy-200 dark:border-navy-700"
                            />
                            @if (geofence.status === "active") {
                              <button
                                class="w-full px-4 py-2 text-left text-warning-600 hover:bg-warning-50 dark:hover:bg-warning-900/20 flex items-center gap-2"
                                (click)="deactivateGeofence(geofence)"
                              >
                                <lucide-icon
                                  [img]="XCircleIcon"
                                  class="w-4 h-4"
                                />
                                Desactivar
                              </button>
                            } @else if (geofence.status === "inactive") {
                              <button
                                class="w-full px-4 py-2 text-left text-success-600 hover:bg-success-50 dark:hover:bg-success-900/20 flex items-center gap-2"
                                (click)="activateGeofence(geofence)"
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
                              (click)="deleteGeofence(geofence)"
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
                    colspan="9"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="MapPinIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron geocercas</p>
                    @if (
                      searchTerm() ||
                      statusFilter() ||
                      typeFilter() ||
                      categoryFilter()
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
                Math.min(currentPage() * pageSize(), filteredGeofences().length)
              }}
              de {{ filteredGeofences().length }}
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
export class GeofencesComponent {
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
  readonly ShieldIcon = Shield;
  readonly MapIcon = Map;
  readonly FlagIcon = Flag;
  readonly XIcon = X;
  readonly CircleIcon = Circle;
  readonly HomeIcon = Home;
  readonly Building2Icon = Building2;
  readonly CircleDotIcon = CircleDot;
  readonly CheckIcon = CheckCircle;
  readonly AlertTriangleIcon = AlertTriangle;

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "draft" | "archived" | "">("");
  typeFilter = signal<"circle" | "polygon" | "corridor" | "">("");
  categoryFilter = signal<
    | "restricted"
    | "allowed"
    | "warning"
    | "depot"
    | "customer"
    | "fuel"
    | "maintenance"
    | ""
  >("");
  currentPage = signal(1);
  pageSize = 20;
  geofenceMenuOpen = signal<string | null>(null);

  geofences = signal([
    {
      id: "GF-001",
      name: "Zona Industrial Sur",
      description: "Área industrial restringida",
      type: "circle",
      category: "restricted",
      status: "active",
      coordinates: [],
      center: { lat: 37.3891, lng: -5.9845 },
      radius: 2000,
      polygonPoints: undefined,
      corridorWidth: undefined,
      assignedVehicles: ["VEH-001", "VEH-002", "VEH-003"],
      assignedDrivers: ["DRV-001", "DRV-002"],
      alertOnEntry: true,
      alertOnExit: true,
      alertOnDwell: false,
      maxDwellTime: undefined,
      schedule: undefined,
      metadata: {},
      createdAt: "2023-01-15",
      updatedAt: "2024-12-01",
      createdBy: "admin",
    },
    {
      id: "GF-002",
      name: "Depósito Central Madrid",
      description: "Depósito principal de combustible",
      type: "circle",
      category: "depot",
      status: "active",
      coordinates: [],
      center: { lat: 40.4168, lng: -3.7038 },
      radius: 500,
      polygonPoints: undefined,
      corridorWidth: undefined,
      assignedVehicles: ["VEH-001", "VEH-003"],
      assignedDrivers: ["DRV-001", "DRV-003"],
      alertOnEntry: true,
      alertOnExit: false,
      alertOnDwell: true,
      maxDwellTime: 1800,
      schedule: undefined,
      metadata: {},
      createdAt: "2023-03-20",
      updatedAt: "2024-11-15",
      createdBy: "admin",
    },
    {
      id: "GF-003",
      name: "Talleres Norte Autorizado Scania",
      description: "Zona de entrega cliente",
      type: "polygon",
      category: "customer",
      status: "active",
      coordinates: [],
      center: { lat: 43.263, lng: -2.935 },
      radius: undefined,
      polygonPoints: [
        { lat: 43.263, lng: -2.935 },
        { lat: 43.2635, lng: -2.934 },
        { lat: 43.2625, lng: -2.9345 },
        { lat: 43.262, lng: -2.9355 },
      ],
      corridorWidth: undefined,
      assignedVehicles: ["VEH-002"],
      assignedDrivers: ["DRV-002"],
      alertOnEntry: true,
      alertOnExit: true,
      alertOnDwell: true,
      maxDwellTime: 3600,
      schedule: {
        days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
        startTime: "08:00",
        endTime: "18:00",
      },
      metadata: {},
      createdAt: "2023-07-10",
      updatedAt: "2024-10-20",
      createdBy: "admin",
    },
    {
      id: "GF-004",
      name: "Carrocerías Este Especializado",
      description: "Zona portuaria restringida",
      type: "polygon",
      category: "restricted",
      status: "active",
      coordinates: [],
      center: { lat: 41.3851, lng: 2.1734 },
      radius: undefined,
      polygonPoints: [
        { lat: 41.3851, lng: 2.1734 },
        { lat: 41.3855, lng: 2.174 },
        { lat: 41.3845, lng: 2.1745 },
        { lat: 41.384, lng: 2.1738 },
      ],
      corridorWidth: undefined,
      assignedVehicles: [],
      assignedDrivers: [],
      alertOnEntry: true,
      alertOnExit: true,
      alertOnDwell: false,
      maxDwellTime: undefined,
      schedule: undefined,
      metadata: {},
      createdAt: "2023-11-01",
      updatedAt: "2024-12-01",
      createdBy: "admin",
    },
    {
      id: "GF-005",
      name: "Corredor Autovía A-2",
      description: "Corredor de tránsito en A-2",
      type: "corridor",
      category: "allowed",
      status: "inactive",
      coordinates: [],
      center: { lat: 40.4168, lng: -3.7038 },
      radius: undefined,
      polygonPoints: undefined,
      corridorWidth: 500,
      assignedVehicles: ["VEH-001", "VEH-002", "VEH-003", "VEH-004"],
      assignedDrivers: ["DRV-001", "DRV-002", "DRV-003", "DRV-004"],
      alertOnEntry: false,
      alertOnExit: false,
      alertOnDwell: false,
      maxDwellTime: undefined,
      schedule: undefined,
      metadata: {},
      createdAt: "2024-01-15",
      updatedAt: "2024-11-10",
      createdBy: "admin",
    },
  ]);

  filteredGeofences = computed(() => {
    let result = this.geofences();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();
    const category = this.categoryFilter();

    if (term) {
      result = result.filter(
        (g: any) =>
          g.name.toLowerCase().includes(term) ||
          g.description.toLowerCase().includes(term) ||
          g.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((g: any) => g.status === status);
    }
    if (type) {
      result = result.filter((g: any) => g.type === type);
    }
    if (category) {
      result = result.filter((g: any) => g.category === category);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    );
  });

  paginatedGeofences = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredGeofences().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredGeofences().length / this.pageSize),
  );

  activeCount = computed(
    () => this.geofences().filter((g: any) => g.status === "active").length,
  );
  withAlertsCount = computed(
    () =>
      this.geofences().filter(
        (g: any) => g.alertOnEntry || g.alertOnExit || g.alertOnDwell,
      ).length,
  );
  totalAssignedVehicles = computed(() =>
    this.geofences().reduce(
      (sum: number, g: any) => sum + g.assignedVehicles.length,
      0,
    ),
  );

  filterGeofences() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
  }

  openCreateGeofenceModal() {
    console.log("Create geofence modal");
  }

  viewGeofence(geofence: any) {
    console.log("View geofence", geofence);
  }

  editGeofence(geofence: any) {
    console.log("Edit geofence", geofence);
  }

  duplicateGeofence(geofence: any) {
    console.log("Duplicate geofence", geofence);
  }

  viewOnMap(geofence: any) {
    console.log("View on map", geofence);
  }

  testGeofence(geofence: any) {
    console.log("Test geofence", geofence);
  }

  viewAlerts(geofence: any) {
    console.log("View alerts", geofence);
  }

  deactivateGeofence(geofence: any) {
    console.log("Deactivate geofence", geofence);
  }

  activateGeofence(geofence: any) {
    console.log("Activate geofence", geofence);
  }

  deleteGeofence(geofence: any) {
    console.log("Delete geofence", geofence);
  }

  toggleGeofenceMenu(geofence: any, event: MouseEvent) {
    event.stopPropagation();
    this.geofenceMenuOpen.set(
      this.geofenceMenuOpen() === geofence.id ? null : geofence.id,
    );
  }

  getTypeBadgeClass(type: string): string {
    const classes: Record<string, string> = {
      circle: "badge-info",
      polygon: "badge-warning",
      corridor: "badge-info",
    };
    return classes[type] || "badge-neutral";
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      circle: "Círculo",
      polygon: "Polígono",
      corridor: "Corredor",
    };
    return labels[type] || type;
  }

  getCategoryBadgeClass(category: string): string {
    const classes: Record<string, string> = {
      restricted: "badge-error",
      allowed: "badge-success",
      warning: "badge-warning",
      depot: "badge-info",
      customer: "badge-info",
      fuel: "badge-warning",
      maintenance: "badge-info",
    };
    return classes[category] || "badge-neutral";
  }

  getCategoryLabel(category: string): string {
    const labels: Record<string, string> = {
      restricted: "Restringida",
      allowed: "Permitida",
      warning: "Advertencia",
      depot: "Depósito",
      customer: "Cliente",
      fuel: "Combustible",
      maintenance: "Mantenimiento",
    };
    return labels[category] || category;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      draft: "badge-warning",
      archived: "badge-neutral",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      active: "Activa",
      inactive: "Inactiva",
      draft: "Borrador",
      archived: "Archivada",
    };
    return labels[status] || status;
  }

  formatNumber(num: number): string {
    return new Intl.NumberFormat("es-ES").format(num);
  }
}
