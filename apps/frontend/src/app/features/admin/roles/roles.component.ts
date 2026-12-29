import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Users,
  Truck,
  Shield,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

@Component({
  selector: "rtp-admin-roles",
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
              Gestión de Roles
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Define y gestiona los roles y permisos de la organización
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateRoleModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo rol
        </rtp-button>
      </div>

      <!-- Search and Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar roles..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterRoles()"
              class="flex-1"
            />
            <div class="flex gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterRoles()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <!-- Roles Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Rol</th>
                <th>Descripción</th>
                <th>Permisos</th>
                <th>Usuarios</th>
                <th>Estado</th>
                <th>Creado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (role of filteredRoles(); track role.id) {
                <tr>
                  <td class="font-medium text-navy-900 dark:text-white">
                    {{ role.name }}
                  </td>
                  <td
                    class="text-navy-600 dark:text-navy-400 max-w-xs truncate"
                  >
                    {{ role.description }}
                  </td>
                  <td>
                    <div class="flex flex-wrap gap-1">
                      @for (perm of role.permissions.slice(0, 3); track perm) {
                        <span class="badge badge-info badge-sm">{{
                          perm
                        }}</span>
                      }
                      @if (role.permissions.length > 3) {
                        <span class="badge badge-neutral badge-sm"
                          >+{{ role.permissions.length - 3 }}</span
                        >
                      }
                    </div>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ role.userCount }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class.badge-success]="role.active"
                      [class.badge-neutral]="!role.active"
                    >
                      {{ role.active ? "Activo" : "Inactivo" }}
                    </span>
                  </td>
                  <td class="text-navy-500 dark:text-navy-400">
                    {{ formatDate(role.createdAt) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="editRole(role)"
                        aria-label="Editar rol"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm text-error-600 hover:text-error-700"
                        (click)="deleteRole(role)"
                        aria-label="Eliminar rol"
                      >
                        <lucide-icon [img]="Trash2Icon" class="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="7"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="UsersIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron roles</p>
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
      .badge-sm {
        font-size: 0.625rem;
        padding: 0.125rem 0.5rem;
      }
    `,
  ],
})
export class RolesComponent {
  readonly TruckIcon = Truck;
  readonly UsersIcon = Users;
  readonly ShieldIcon = Shield;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly MoreVerticalIcon = MoreVertical;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "">("");

  roles = signal([
    {
      id: "1",
      name: "SUPER_ADMIN",
      description: "Acceso total al sistema",
      permissions: ["*"],
      userCount: 2,
      active: true,
      createdAt: "2024-01-15T10:00:00Z",
    },
    {
      id: "2",
      name: "ADMIN",
      description: "Administrador de la organización",
      permissions: ["fleet:read", "fleet:write", "users:read", "users:write"],
      userCount: 5,
      active: true,
      createdAt: "2024-01-15T10:00:00Z",
    },
    {
      id: "3",
      name: "FLEET_MANAGER",
      description: "Gestión de flota y vehículos",
      permissions: [
        "fleet:read",
        "fleet:write",
        "maintenance:read",
        "maintenance:write",
      ],
      userCount: 12,
      active: true,
      createdAt: "2024-01-15T10:00:00Z",
    },
    {
      id: "4",
      name: "MECHANIC",
      description: "Mecánico de taller",
      permissions: ["maintenance:read", "maintenance:write", "fleet:read"],
      userCount: 8,
      active: true,
      createdAt: "2024-02-01T10:00:00Z",
    },
    {
      id: "5",
      name: "DRIVER",
      description: "Conductor de vehículos",
      permissions: ["fleet:read", "telemetry:read"],
      userCount: 45,
      active: true,
      createdAt: "2024-02-01T10:00:00Z",
    },
    {
      id: "6",
      name: "VIEWER",
      description: "Solo lectura",
      permissions: ["fleet:read", "maintenance:read"],
      userCount: 3,
      active: false,
      createdAt: "2024-03-01T10:00:00Z",
    },
  ]);

  filteredRoles = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    return this.roles().filter((role: any) => {
      const matchesSearch =
        role.name.toLowerCase().includes(term) ||
        role.description.toLowerCase().includes(term);
      const matchesStatus =
        !status ||
        (status === "active" && role.active) ||
        (status === "inactive" && !role.active);
      return matchesSearch && matchesStatus;
    });
  });

  filterRoles() {
    // Trigger recomputation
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

  openCreateRoleModal() {
    // TODO: Implement modal
    console.log("Create role modal");
  }

  editRole(role: any) {
    // TODO: Implement edit
    console.log("Edit role", role);
  }

  deleteRole(role: any) {
    // TODO: Implement delete
    console.log("Delete role", role);
  }
}
