import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Users,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Shield,
  Mail,
  User,
  Phone,
  Calendar,
  Key,
  Activity,
  MoreHorizontal,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type UserStatus = "active" | "inactive" | "pending" | "locked";

@Component({
  selector: "rtp-admin-users",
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
              Gestión de Usuarios
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Administra los usuarios de la plataforma
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateUserModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo usuario
        </rtp-button>
      </div>

      <!-- Search and Filters -->
      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar usuarios..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterUsers()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterUsers()"
              >
                <option value="">Todos los estados</option>
                <option value="active">Activos</option>
                <option value="inactive">Inactivos</option>
                <option value="pending">Pendientes</option>
                <option value="locked">Bloqueados</option>
              </select>
              <select
                class="input"
                [(ngModel)]="roleFilter"
                (ngModelChange)="filterUsers()"
              >
                <option value="">Todos los roles</option>
                <option value="SUPER_ADMIN">Super Admin</option>
                <option value="ADMIN">Admin</option>
                <option value="FLEET_MANAGER">Gestor de Flota</option>
                <option value="OPERATIONS">Operaciones</option>
                <option value="MAINTENANCE_MANAGER">Mantenimiento</option>
                <option value="MECHANIC">Mecánico</option>
                <option value="DRIVER">Conductor</option>
                <option value="CRM_MANAGER">CRM</option>
                <option value="SALES">Ventas</option>
                <option value="ACCOUNTANT">Contador</option>
                <option value="FINANCE_MANAGER">Finanzas</option>
                <option value="INVENTORY_MANAGER">Inventario</option>
                <option value="COMMUNICATIONS_MANAGER">Comunicaciones</option>
                <option value="AUTOMATION_MANAGER">Automatización</option>
                <option value="VIEWER">Visualizador</option>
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
              <lucide-icon [img]="UsersIcon" class="w-6 h-6 text-amber-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total usuarios
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ users().length }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-success-100 dark:bg-success-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="ActivityIcon"
                class="w-6 h-6 text-success-600"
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
              class="w-12 h-12 rounded-lg bg-warning-100 dark:bg-warning-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="ClockIcon" class="w-6 h-6 text-warning-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Pendientes</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ pendingCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-error-100 dark:bg-error-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="LockIcon" class="w-6 h-6 text-error-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Bloqueados</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ lockedCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <!-- Users Table -->
      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Tenant</th>
                <th>Estado</th>
                <th>Último acceso</th>
                <th>Creado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (user of filteredUsers(); track user.id) {
                <tr>
                  <td>
                    <div class="flex items-center gap-3">
                      <div
                        class="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
                      >
                        <lucide-icon
                          [img]="UserIcon"
                          class="w-5 h-5 text-amber-600"
                        />
                      </div>
                      <div>
                        <p class="font-medium text-navy-900 dark:text-white">
                          {{ user.firstName }} {{ user.lastName }}
                        </p>
                        <p
                          class="text-sm text-navy-500 dark:text-navy-400 font-mono"
                        >
                          {{ user.id }}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ user.email }}
                  </td>
                  <td>
                    <span class="badge" [class]="getRoleBadgeClass(user.role)">
                      {{ getRoleLabel(user.role) }}
                    </span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ user.tenant }}
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(user.status)"
                    >
                      {{ getStatusLabel(user.status) }}
                    </span>
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ formatDateTime(user.lastLoginAt) }}
                  </td>
                  <td class="text-navy-600 dark:text-navy-400">
                    {{ formatDate(user.createdAt) }}
                  </td>
                  <td>
                    <div class="flex items-center gap-2">
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="editUser(user)"
                        aria-label="Editar usuario"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="viewUser(user)"
                        aria-label="Ver usuario"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </button>
                      <button
                        class="btn btn-ghost btn-sm"
                        (click)="resetPassword(user)"
                        aria-label="Resetear contraseña"
                      >
                        <lucide-icon [img]="KeyIcon" class="w-4 h-4" />
                      </button>
                      @if (user.status === "active") {
                        <button
                          class="btn btn-ghost btn-sm text-warning-600 hover:text-warning-700"
                          (click)="lockUser(user)"
                          aria-label="Bloquear usuario"
                        >
                          <lucide-icon [img]="LockIcon" class="w-4 h-4" />
                        </button>
                      } @else if (user.status === "locked") {
                        <button
                          class="btn btn-ghost btn-sm text-success-600 hover:text-success-700"
                          (click)="unlockUser(user)"
                          aria-label="Desbloquear usuario"
                        >
                          <lucide-icon [img]="UnlockIcon" class="w-4 h-4" />
                        </button>
                      }
                      <div class="relative">
                        <button
                          class="btn btn-ghost btn-sm"
                          (click)="toggleUserMenu(user, $event)"
                          aria-label="Más opciones"
                        >
                          <lucide-icon
                            [img]="MoreHorizontalIcon"
                            class="w-4 h-4"
                          />
                        </button>
                        @if (userMenuOpen() === user.id) {
                          <div
                            class="absolute right-0 mt-1 w-48 bg-white dark:bg-navy-800 rounded-lg shadow-lg border border-navy-200 dark:border-navy-700 py-1 z-10"
                          >
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="impersonateUser(user)"
                            >
                              <lucide-icon [img]="UserIcon" class="w-4 h-4" />
                              Impersonar
                            </button>
                            <button
                              class="w-full px-4 py-2 text-left text-navy-700 dark:text-navy-300 hover:bg-navy-100 dark:hover:bg-navy-700 flex items-center gap-2"
                              (click)="viewAuditLog(user)"
                            >
                              <lucide-icon
                                [img]="ActivityIcon"
                                class="w-4 h-4"
                              />
                              Ver auditoría
                            </button>
                            <hr
                              class="my-1 border-navy-200 dark:border-navy-700"
                            />
                            <button
                              class="w-full px-4 py-2 text-left text-error-600 hover:bg-error-50 dark:hover:bg-error-900/20 flex items-center gap-2"
                              (click)="deleteUser(user)"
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
                      [img]="UsersIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron usuarios</p>
                    @if (searchTerm() || statusFilter() || roleFilter()) {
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
export class UsersComponent {
  readonly TruckIcon = Truck;
  readonly UsersIcon = Users;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly MoreVerticalIcon = MoreVertical;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;
  readonly ShieldIcon = Shield;
  readonly MailIcon = Mail;
  readonly UserIcon = User;
  readonly PhoneIcon = Phone;
  readonly CalendarIcon = Calendar;
  readonly KeyIcon = Key;
  readonly ActivityIcon = Activity;
  readonly MoreHorizontalIcon = MoreHorizontal;
  readonly LockIcon = Shield; // placeholder
  readonly UnlockIcon = Key; // placeholder
  readonly EyeIcon = Search; // placeholder
  readonly ClockIcon = Calendar; // placeholder

  searchTerm = signal("");
  statusFilter = signal<"active" | "inactive" | "pending" | "locked" | "">("");
  roleFilter = signal("");
  userMenuOpen = signal<string | null>(null);

  users = signal([
    {
      id: "USR-001",
      firstName: "Admin",
      lastName: "Sistema",
      email: "admin@rutapulso.com",
      role: "SUPER_ADMIN",
      tenant: "RUTAPULSO Demo",
      status: "active" as UserStatus,
      lastLoginAt: "2024-12-15T10:30:00Z",
      createdAt: "2024-01-15",
    },
    {
      id: "USR-002",
      firstName: "Carlos",
      lastName: "García",
      email: "carlos.garcia@empresa.com",
      role: "FLEET_MANAGER",
      tenant: "Transporte López SL",
      status: "active" as UserStatus,
      lastLoginAt: "2024-12-15T09:15:00Z",
      createdAt: "2024-03-20",
    },
    {
      id: "USR-003",
      firstName: "María",
      lastName: "Rodríguez",
      email: "maria.rodriguez@empresa.com",
      role: "MECHANIC",
      tenant: "Transporte López SL",
      status: "active" as UserStatus,
      lastLoginAt: "2024-12-14T16:45:00Z",
      createdAt: "2024-03-22",
    },
    {
      id: "USR-004",
      firstName: "Juan",
      lastName: "Pérez",
      email: "juan.perez@empresa.com",
      role: "DRIVER",
      tenant: "Flota Madrid SA",
      status: "active" as UserStatus,
      lastLoginAt: "2024-12-15T07:30:00Z",
      createdAt: "2024-02-15",
    },
    {
      id: "USR-005",
      firstName: "Ana",
      lastName: "Martínez",
      email: "ana.martinez@empresa.com",
      role: "ADMIN",
      tenant: "Flota Madrid SA",
      status: "active" as UserStatus,
      lastLoginAt: "2024-12-15T08:00:00Z",
      createdAt: "2024-02-10",
    },
    {
      id: "USR-006",
      firstName: "Pedro",
      lastName: "López",
      email: "pedro.lopez@empresa.com",
      role: "MECHANIC",
      tenant: "Flota Madrid SA",
      status: "inactive" as UserStatus,
      lastLoginAt: "2024-11-20T10:00:00Z",
      createdAt: "2024-04-01",
    },
    {
      id: "USR-007",
      firstName: "Laura",
      lastName: "Sánchez",
      email: "laura.sanchez@norte.com",
      role: "FLEET_MANAGER",
      tenant: "Logística Norte",
      status: "pending" as UserStatus,
      lastLoginAt: null,
      createdAt: "2024-11-20",
    },
    {
      id: "USR-008",
      firstName: "Roberto",
      lastName: "Fernández",
      email: "roberto.fernandez@sur.com",
      role: "DRIVER",
      tenant: "Camiones Sur SL",
      status: "locked" as UserStatus,
      lastLoginAt: "2024-10-15T12:00:00Z",
      createdAt: "2024-05-15",
    },
  ]);

  filteredUsers = computed(() => {
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const role = this.roleFilter();
    return this.users().filter((user) => {
      const matchesSearch =
        user.firstName.toLowerCase().includes(term) ||
        user.lastName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term) ||
        user.id.toLowerCase().includes(term);
      const matchesStatus = !status || user.status === status;
      const matchesRole = !role || user.role === role;
      return matchesSearch && matchesStatus && matchesRole;
    });
  });

  activeCount = computed(
    () => this.users().filter((u) => u.status === "active").length,
  );
  pendingCount = computed(
    () => this.users().filter((u) => u.status === "pending").length,
  );
  lockedCount = computed(
    () => this.users().filter((u) => u.status === "locked").length,
  );

  filterUsers() {}

  toggleUserMenu(user: any, event: MouseEvent) {
    event.stopPropagation();
    this.userMenuOpen.set(this.userMenuOpen() === user.id ? null : user.id);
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

  formatDateTime(dateStr: string | null): string {
    if (!dateStr) return "Nunca";
    try {
      return new Date(dateStr).toLocaleString("es-ES", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  }

  getRoleBadgeClass(role: string): string {
    const classes: Record<string, string> = {
      SUPER_ADMIN: "badge-error",
      ADMIN: "badge-error",
      FLEET_MANAGER: "badge-success",
      OPERATIONS: "badge-warning",
      MAINTENANCE_MANAGER: "badge-success",
      MECHANIC: "badge-info",
      DRIVER: "badge-info",
      CRM_MANAGER: "badge-info",
      SALES: "badge-warning",
      ACCOUNTANT: "badge-warning",
      FINANCE_MANAGER: "badge-warning",
      INVENTORY_MANAGER: "badge-info",
      COMMUNICATIONS_MANAGER: "badge-info",
      AUTOMATION_MANAGER: "badge-info",
      VIEWER: "badge-neutral",
    };
    return classes[role] || "badge-neutral";
  }

  getRoleLabel(role: string): string {
    const labels: Record<string, string> = {
      SUPER_ADMIN: "Super Admin",
      ADMIN: "Admin",
      FLEET_MANAGER: "Gestor Flota",
      OPERATIONS: "Operaciones",
      MAINTENANCE_MANAGER: "Mantenimiento",
      MECHANIC: "Mecánico",
      DRIVER: "Conductor",
      CRM_MANAGER: "CRM",
      SALES: "Ventas",
      ACCOUNTANT: "Contador",
      FINANCE_MANAGER: "Finanzas",
      INVENTORY_MANAGER: "Inventario",
      COMMUNICATIONS_MANAGER: "Comunicaciones",
      AUTOMATION_MANAGER: "Automatización",
      VIEWER: "Visualizador",
    };
    return labels[role] || role;
  }

  getStatusBadgeClass(status: UserStatus): string {
    const classes: Record<UserStatus, string> = {
      active: "badge-success",
      inactive: "badge-neutral",
      pending: "badge-warning",
      locked: "badge-error",
    };
    return classes[status];
  }

  getStatusLabel(status: UserStatus): string {
    const labels: Record<UserStatus, string> = {
      active: "Activo",
      inactive: "Inactivo",
      pending: "Pendiente",
      locked: "Bloqueado",
    };
    return labels[status];
  }

  openCreateUserModal() {
    console.log("Create user modal");
  }

  editUser(user: any) {
    console.log("Edit user", user);
    this.userMenuOpen.set(null);
  }

  viewUser(user: any) {
    console.log("View user", user);
    this.userMenuOpen.set(null);
  }

  resetPassword(user: any) {
    console.log("Reset password", user);
    this.userMenuOpen.set(null);
  }

  lockUser(user: any) {
    console.log("Lock user", user);
    this.userMenuOpen.set(null);
  }

  unlockUser(user: any) {
    console.log("Unlock user", user);
    this.userMenuOpen.set(null);
  }

  impersonateUser(user: any) {
    console.log("Impersonate user", user);
    this.userMenuOpen.set(null);
  }

  viewAuditLog(user: any) {
    console.log("View audit log", user);
    this.userMenuOpen.set(null);
  }

  deleteUser(user: any) {
    console.log("Delete user", user);
    this.userMenuOpen.set(null);
  }
}
