import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Building2,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Users,
  Shield,
  Check,
  X,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type TenantStatus = "active" | "inactive" | "suspended" | "trial";

@Component({
  selector: "rtp-admin-tenants",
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
    <div class="container mx-auto px-4 py-8 max-w-6xl">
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
              Gestión de Tenants
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Administra las organizaciones y suscripciones
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateTenantModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo tenant
        </rtp-button>
      </div>

      <!-- Search and Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar tenants..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterTenants()"
              class="flex-1"
            />
            <div class="flex gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterTenants()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
                <option value="suspended">Suspendidos</option>
                <option value="trial">En prueba</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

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
                Total tenants
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ tenants().length }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-success-100 dark:bg-success-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="CheckIcon" class="w-6 h-6 text-success-600" />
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
              class="w-12 h-12 rounded-lg bg-warning-100 dark:bg-warning-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ClockIcon" class="w-6 h-6 text-warning-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">En prueba</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ trialCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-error-100 dark:bg-error-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ShieldIcon" class="w-6 h-6 text-error-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Suspendidos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ suspendedCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Tenants Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Tenant</th>
                <th>Dominio</th>
                <th>Plan</th>
                <th>Usuarios</th>
                <th>Vehículos</th>
                <th>Estado</th>
                <th>Expira</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (tenant of filteredTenants(); track tenant.id) {
                <tr>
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
                          {{ tenant.name }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{ tenant.id }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400 font-mono">
                    {{ tenant.domain }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getPlanBadgeClass(tenant.plan)"
                    >
                      {{ tenant.plan }}
                    </span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ tenant.userCount }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ tenant.vehicleCount }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(tenant.status)"
                    >
                      {{ getStatusLabel(tenant.status) }}
                    </span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ formatDate(tenant.expiresAt) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="editTenant(tenant)"
                        aria-label="Editar tenant"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="viewTenant(tenant)"
                        aria-label="Ver tenant"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </button>
                      @if (tenant.status === "active") {
                        <button
                          class="btn btn-ghost btn-sm text-warning-600 hover:text-warning-700"
                          (click)="suspendTenant(tenant)"
                          aria-label="Suspender tenant"
                        >
                          <lucide-icon [img]="PauseIcon" class="w-4 h-4" />
                        </button>
                      } @else if (tenant.status === "suspended") {
                        <button
                          class="btn btn-ghost btn-sm text-success-600 hover:text-success-700"
                          (click)="activateTenant(tenant)"
                          aria-label="Activar tenant"
                        >
                          <lucide-icon [img]="PlayIcon" class="w-4 h-4" />
                        </button>
                      }
                      <button
                        class="btn btn-ghost btn-sm text-error-600 hover:text-error-700"
                        (click)="deleteTenant(tenant)"
                        aria-label="Eliminar tenant"
                      >
                        <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                      </button>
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
                      [img]="Building2Icon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron tenants</p>
                    @if (searchTerm() || statusFilter()) {
                      <p class="text-sm mt-1">Intenta ajustar los filtros</p>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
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
export class TenantsComponent {
  readonly TruckIcon = Truck;
  readonly Building2Icon = Building2;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly MoreVerticalIcon = MoreVertical;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;
  readonly UsersIcon = Users;
  readonly ShieldIcon = Shield;
  readonly CheckIcon = Check;
  readonly XIcon = X;
  readonly EyeIcon = Search; // placeholder
  readonly PauseIcon = Shield; // placeholder
  readonly PlayIcon = Check; // placeholder
  readonly ClockIcon = Shield; // placeholder

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "suspended" | "trial" | "">("");

  tenants = signal([
    {
      id: "TNT-001",
      name: "RUTAPULSO Demo",
      domain: "demo.rutapulso.com",
      plan: "ENTERPRISE",
      userCount: 45,
      vehicleCount: 120,
      status: "active" as TenantStatus,
      expiresAt: "2025-12-31",
      createdAt: "2024-01-15",
    },
    {
      id: "TNT-002",
      name: "Transporte López SL",
      domain: "lopez.transporte.com",
      plan: "PROFESSIONAL",
      userCount: 12,
      vehicleCount: 35,
      status: "active" as TenantStatus,
      expiresAt: "2025-06-15",
      createdAt: "2024-03-20",
    },
    {
      id: "TNT-003",
      name: "Flota Madrid SA",
      domain: "madrid.flota.es",
      plan: "ENTERPRISE",
      userCount: 28,
      vehicleCount: 85,
      status: "active" as TenantStatus,
      expiresAt: "2025-09-30",
      createdAt: "2024-02-10",
    },
    {
      id: "TNT-004",
      name: "Logística Norte",
      domain: "norte.logistica.com",
      plan: "STARTER",
      userCount: 5,
      vehicleCount: 12,
      status: "trial" as TenantStatus,
      expiresAt: "2024-12-20",
      createdAt: "2024-11-20",
    },
    {
      id: "TNT-005",
      name: "Camiones Sur SL",
      domain: "sur.camiones.es",
      plan: "PROFESSIONAL",
      userCount: 8,
      vehicleCount: 22,
      status: "inactive" as TenantStatus,
      expiresAt: "2024-11-01",
      createdAt: "2024-05-15",
    },
    {
      id: "TNT-006",
      name: "Distribuciones Este",
      domain: "este.distribuciones.com",
      plan: "ENTERPRISE",
      userCount: 15,
      vehicleCount: 40,
      status: "suspended" as TenantStatus,
      expiresAt: "2025-03-01",
      createdAt: "2024-04-01",
    },
  ]);

  filteredTenants = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    return this.tenants().filter((tenant) => {
      const matchesSearch =
        tenant.name.toLowerCase().includes(term) ||
        tenant.domain.toLowerCase().includes(term) ||
        tenant.id.toLowerCase().includes(term);
      const matchesStatus = !status || tenant.status === status;
      return matchesSearch && matchesStatus;
    });
  });

  activeCount = computed(
    () => this.tenants().filter((t) => t.status === "active").length,
  );
  trialCount = computed(
    () => this.tenants().filter((t) => t.status === "trial").length,
  );
  suspendedCount = computed(
    () => this.tenants().filter((t) => t.status === "suspended").length,
  );

  filterTenants() {}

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

  getPlanBadgeClass(plan: string): string {
    const classes: Record<string, string> = {
      STARTER: "badge-info",
      PROFESSIONAL: "badge-warning",
      ENTERPRISE: "badge-success",
    };
    return classes[plan] || "badge-neutral";
  }

  getStatusBadgeClass(status: TenantStatus): string {
    const classes: Record<TenantStatus, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      suspended: "badge-error",
      trial: "badge-warning",
    };
    return classes[status];
  }

  getStatusLabel(status: TenantStatus): string {
    const labels: Record<TenantStatus, string> = {
      active: "Activo",
      inactive: "Inactivo",
      suspended: "Suspendido",
      trial: "En prueba",
    };
    return labels[status];
  }

  openCreateTenantModal() {
    console.log("Create tenant modal");
  }

  editTenant(tenant: any) {
    console.log("Edit tenant", tenant);
  }

  viewTenant(tenant: any) {
    console.log("View tenant", tenant);
  }

  suspendTenant(tenant: any) {
    console.log("Suspend tenant", tenant);
  }

  activateTenant(tenant: any) {
    console.log("Activate tenant", tenant);
  }

  deleteTenant(tenant: any) {
    console.log("Delete tenant", tenant);
  }
}
