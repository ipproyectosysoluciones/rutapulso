export interface User {
  id: string;
  email: string;
  name: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  permissions: Permission[];
  tenantId: string;
  avatar?: string;
  phone?: string;
  locale: string;
  timezone: string;
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type UserRole =
  | "SUPER_ADMIN"
  | "ADMIN"
  | "FLEET_MANAGER"
  | "OPERATIONS"
  | "MAINTENANCE_MANAGER"
  | "MECHANIC"
  | "DRIVER"
  | "CRM_MANAGER"
  | "SALES"
  | "ACCOUNTANT"
  | "FINANCE_MANAGER"
  | "INVENTORY_MANAGER"
  | "COMMUNICATIONS_MANAGER"
  | "AUTOMATION_MANAGER"
  | "VIEWER";

export type Permission =
  | "*" // Wildcard: grants all permissions (e.g. SUPER_ADMIN)
  | "fleet:read"
  | "fleet:write"
  | "fleet:delete"
  | "maintenance:read"
  | "maintenance:write"
  | "maintenance:delete"
  | "telemetry:read"
  | "telemetry:write"
  | "fuel:read"
  | "fuel:write"
  | "tires:read"
  | "tires:write"
  | "inventory:read"
  | "inventory:write"
  | "crm:read"
  | "crm:write"
  | "finance:read"
  | "finance:write"
  | "communications:read"
  | "communications:write"
  | "automation:read"
  | "automation:write"
  | "admin:read"
  | "admin:write"
  | "users:read"
  | "users:write"
  | "roles:read"
  | "roles:write"
  | "audit:read"
  | "settings:read"
  | "settings:write";

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  tokenType: "Bearer";
}

export interface LoginRequest {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface RegisterRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  tenantId?: string;
  acceptTerms: boolean;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface ChangePasswordRequest {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface UserProfileUpdate {
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatar?: string;
  locale?: string;
  timezone?: string;
}

export const ROLE_HIERARCHY: Record<UserRole, number> = {
  SUPER_ADMIN: 100,
  ADMIN: 90,
  FLEET_MANAGER: 70,
  OPERATIONS: 65,
  MAINTENANCE_MANAGER: 60,
  CRM_MANAGER: 60,
  FINANCE_MANAGER: 60,
  INVENTORY_MANAGER: 55,
  COMMUNICATIONS_MANAGER: 55,
  AUTOMATION_MANAGER: 55,
  ACCOUNTANT: 50,
  SALES: 45,
  MECHANIC: 40,
  DRIVER: 30,
  VIEWER: 10,
};

export const ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: "Super Administrador",
  ADMIN: "Administrador",
  FLEET_MANAGER: "Gestor de Flota",
  OPERATIONS: "Operaciones",
  MAINTENANCE_MANAGER: "Gestor de Mantenimiento",
  CRM_MANAGER: "Gestor CRM",
  FINANCE_MANAGER: "Gestor Financiero",
  INVENTORY_MANAGER: "Gestor de Inventario",
  COMMUNICATIONS_MANAGER: "Gestor de Comunicaciones",
  AUTOMATION_MANAGER: "Gestor de Automatización",
  ACCOUNTANT: "Contador",
  SALES: "Ventas",
  MECHANIC: "Mecánico",
  DRIVER: "Conductor",
  VIEWER: "Visualizador",
};

export const DEFAULT_PERMISSIONS_BY_ROLE: Record<UserRole, Permission[]> = {
  SUPER_ADMIN: ["*"],
  ADMIN: [
    "fleet:read",
    "fleet:write",
    "fleet:delete",
    "maintenance:read",
    "maintenance:write",
    "maintenance:delete",
    "telemetry:read",
    "telemetry:write",
    "fuel:read",
    "fuel:write",
    "tires:read",
    "tires:write",
    "inventory:read",
    "inventory:write",
    "crm:read",
    "crm:write",
    "finance:read",
    "finance:write",
    "communications:read",
    "communications:write",
    "automation:read",
    "automation:write",
    "admin:read",
    "admin:write",
    "users:read",
    "users:write",
    "roles:read",
    "roles:write",
    "audit:read",
    "settings:read",
    "settings:write",
  ],
  FLEET_MANAGER: [
    "fleet:read",
    "fleet:write",
    "maintenance:read",
    "maintenance:write",
    "telemetry:read",
    "fuel:read",
    "fuel:write",
    "tires:read",
    "tires:write",
    "inventory:read",
    "users:read",
  ],
  OPERATIONS: [
    "fleet:read",
    "fleet:write",
    "maintenance:read",
    "maintenance:write",
    "telemetry:read",
    "telemetry:write",
    "fuel:read",
    "fuel:write",
    "tires:read",
    "tires:write",
    "inventory:read",
    "communications:read",
    "communications:write",
    "automation:read",
    "automation:write",
  ],
  MAINTENANCE_MANAGER: [
    "fleet:read",
    "maintenance:read",
    "maintenance:write",
    "maintenance:delete",
    "telemetry:read",
    "fuel:read",
    "tires:read",
    "tires:write",
    "inventory:read",
    "inventory:write",
    "communications:read",
  ],
  CRM_MANAGER: [
    "fleet:read",
    "crm:read",
    "crm:write",
    "finance:read",
    "communications:read",
    "communications:write",
  ],
  FINANCE_MANAGER: [
    "fleet:read",
    "fuel:read",
    "crm:read",
    "finance:read",
    "finance:write",
  ],
  INVENTORY_MANAGER: [
    "fleet:read",
    "maintenance:read",
    "tires:read",
    "inventory:read",
    "inventory:write",
  ],
  COMMUNICATIONS_MANAGER: [
    "fleet:read",
    "crm:read",
    "communications:read",
    "communications:write",
    "automation:read",
  ],
  AUTOMATION_MANAGER: [
    "fleet:read",
    "maintenance:read",
    "telemetry:read",
    "fuel:read",
    "tires:read",
    "inventory:read",
    "automation:read",
    "automation:write",
  ],
  ACCOUNTANT: [
    "fleet:read",
    "fuel:read",
    "crm:read",
    "finance:read",
    "finance:write",
  ],
  SALES: ["fleet:read", "crm:read", "crm:write", "communications:read"],
  MECHANIC: [
    "fleet:read",
    "maintenance:read",
    "maintenance:write",
    "tires:read",
    "tires:write",
    "inventory:read",
  ],
  DRIVER: [
    "fleet:read",
    "maintenance:read",
    "fuel:read",
    "tires:read",
    "communications:read",
  ],
  VIEWER: [
    "fleet:read",
    "maintenance:read",
    "telemetry:read",
    "fuel:read",
    "tires:read",
    "inventory:read",
    "crm:read",
    "finance:read",
  ],
};

export function hasPermission(
  userPermissions: Permission[],
  required: Permission | Permission[],
): boolean {
  if (userPermissions.includes("*")) return true;
  const requiredArray = Array.isArray(required) ? required : [required];
  return requiredArray.every((p) => userPermissions.includes(p));
}

export function hasRole(
  userRole: UserRole,
  requiredRoles: UserRole | UserRole[],
): boolean {
  const requiredArray = Array.isArray(requiredRoles)
    ? requiredRoles
    : [requiredRoles];
  return requiredArray.includes(userRole);
}

export function canAccessRole(
  userRole: UserRole,
  targetRole: UserRole,
): boolean {
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[targetRole];
}
