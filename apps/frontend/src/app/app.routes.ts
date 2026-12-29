import { Routes } from "@angular/router";
import { LayoutComponent } from "./layout/shell/layout.component";
import { LoginComponent } from "./features/auth/login/login.component";
import { RegisterComponent } from "./features/auth/register/register.component";
import { authGuard } from "./core/guards/auth.guard";
import { roleGuard } from "./core/guards/role.guard";

export const routes: Routes = [
  {
    path: "",
    component: LayoutComponent,
    canActivate: [authGuard],
    children: [
      {
        path: "",
        redirectTo: "dashboard",
        pathMatch: "full",
      },
      {
        path: "dashboard",
        loadComponent: () =>
          import("./features/dashboard/dashboard.component").then(
            (m) => m.DashboardComponent,
          ),
        title: "Dashboard - RUTAPULSO",
      },
      {
        path: "fleet",
        canActivate: [roleGuard],
        data: {
          roles: ["FLEET_MANAGER", "OPERATIONS", "ADMIN", "SUPER_ADMIN"],
        },
        children: [
          {
            path: "",
            redirectTo: "vehicles",
            pathMatch: "full",
          },
          {
            path: "vehicles",
            loadComponent: () =>
              import("./features/fleet/vehicles/vehicles.component").then(
                (m) => m.VehiclesComponent,
              ),
            title: "Vehículos - RUTAPULSO",
          },
          {
            path: "drivers",
            loadComponent: () =>
              import("./features/fleet/drivers/drivers.component").then(
                (m) => m.DriversComponent,
              ),
            title: "Conductores - RUTAPULSO",
          },
          {
            path: "assignments",
            loadComponent: () =>
              import("./features/fleet/assignments/assignments.component").then(
                (m) => m.AssignmentsComponent,
              ),
            title: "Asignaciones - RUTAPULSO",
          },
          {
            path: "documents",
            loadComponent: () =>
              import("./features/fleet/documents/documents.component").then(
                (m) => m.DocumentsComponent,
              ),
            title: "Documentos - RUTAPULSO",
          },
        ],
      },
      {
        path: "maintenance",
        canActivate: [roleGuard],
        data: {
          roles: [
            "MAINTENANCE_MANAGER",
            "OPERATIONS",
            "MECHANIC",
            "ADMIN",
            "SUPER_ADMIN",
          ],
        },
        children: [
          {
            path: "",
            redirectTo: "orders",
            pathMatch: "full",
          },
          {
            path: "plans",
            loadComponent: () =>
              import("./features/maintenance/plans/plans.component").then(
                (m) => m.PlansComponent,
              ),
            title: "Planes de Mantenimiento - RUTAPULSO",
          },
          {
            path: "orders",
            loadComponent: () =>
              import("./features/maintenance/orders/orders.component").then(
                (m) => m.OrdersComponent,
              ),
            title: "Órdenes de Trabajo - RUTAPULSO",
          },
          {
            path: "calendar",
            loadComponent: () =>
              import("./features/maintenance/calendar/calendar.component").then(
                (m) => m.CalendarComponent,
              ),
            title: "Calendario - RUTAPULSO",
          },
          {
            path: "workshops",
            loadComponent: () =>
              import("./features/maintenance/workshops/workshops.component").then(
                (m) => m.WorkshopsComponent,
              ),
            title: "Talleres - RUTAPULSO",
          },
          {
            path: "alerts",
            loadComponent: () =>
              import("./features/maintenance/alerts/alerts.component").then(
                (m) => m.AlertsComponent,
              ),
            title: "Alertas - RUTAPULSO",
          },
        ],
      },
      {
        path: "telemetry",
        canActivate: [roleGuard],
        data: {
          roles: ["OPERATIONS", "FLEET_MANAGER", "ADMIN", "SUPER_ADMIN"],
        },
        children: [
          {
            path: "",
            redirectTo: "live",
            pathMatch: "full",
          },
          {
            path: "live",
            loadComponent: () =>
              import("./features/telemetry/live/live.component").then(
                (m) => m.LiveTelemetryComponent,
              ),
            title: "Mapa en Vivo - RUTAPULSO",
          },
          {
            path: "history",
            loadComponent: () =>
              import("./features/telemetry/history/history.component").then(
                (m) => m.HistoryComponent,
              ),
            title: "Historial - RUTAPULSO",
          },
          {
            path: "alerts",
            loadComponent: () =>
              import("./features/telemetry/alerts/alerts.component").then(
                (m) => m.AlertsComponent,
              ),
            title: "Alertas Telemetría - RUTAPULSO",
          },
          {
            path: "geofences",
            loadComponent: () =>
              import("./features/telemetry/geofences/geofences.component").then(
                (m) => m.GeofencesComponent,
              ),
            title: "Geocercas - RUTAPULSO",
          },
          {
            path: "devices",
            loadComponent: () =>
              import("./features/telemetry/devices/devices.component").then(
                (m) => m.DevicesComponent,
              ),
            title: "Dispositivos - RUTAPULSO",
          },
        ],
      },
      {
        path: "fuel",
        canActivate: [roleGuard],
        data: {
          roles: [
            "FLEET_MANAGER",
            "OPERATIONS",
            "ACCOUNTANT",
            "ADMIN",
            "SUPER_ADMIN",
          ],
        },
        children: [
          {
            path: "",
            redirectTo: "transactions",
            pathMatch: "full",
          },
          {
            path: "transactions",
            loadComponent: () =>
              import("./features/fuel/transactions/transactions.component").then(
                (m) => m.TransactionsComponent,
              ),
            title: "Tanqueos - RUTAPULSO",
          },
          {
            path: "efficiency",
            loadComponent: () =>
              import("./features/fuel/efficiency/efficiency.component").then(
                (m) => m.EfficiencyComponent,
              ),
            title: "Rendimiento - RUTAPULSO",
          },
          {
            path: "cards",
            loadComponent: () =>
              import("./features/fuel/cards/cards.component").then(
                (m) => m.CardsComponent,
              ),
            title: "Tarjetas Combustible - RUTAPULSO",
          },
          {
            path: "stations",
            loadComponent: () =>
              import("./features/fuel/stations/stations.component").then(
                (m) => m.StationsComponent,
              ),
            title: "Estaciones - RUTAPULSO",
          },
        ],
      },
      {
        path: "tires",
        canActivate: [roleGuard],
        data: {
          roles: [
            "FLEET_MANAGER",
            "OPERATIONS",
            "MECHANIC",
            "ADMIN",
            "SUPER_ADMIN",
          ],
        },
        children: [
          {
            path: "",
            redirectTo: "inventory",
            pathMatch: "full",
          },
          {
            path: "inventory",
            loadComponent: () =>
              import("./features/tires/inventory/inventory.component").then(
                (m) => m.TireInventoryComponent,
              ),
            title: "Inventario Neumáticos - RUTAPULSO",
          },
          {
            path: "pressure",
            loadComponent: () =>
              import("./features/tires/pressure/pressure.component").then(
                (m) => m.PressureComponent,
              ),
            title: "Presión - RUTAPULSO",
          },
          {
            path: "rotation",
            loadComponent: () =>
              import("./features/tires/rotation/rotation.component").then(
                (m) => m.RotationComponent,
              ),
            title: "Rotación - RUTAPULSO",
          },
          {
            path: "lifecycle",
            loadComponent: () =>
              import("./features/tires/lifecycle/lifecycle.component").then(
                (m) => m.LifecycleComponent,
              ),
            title: "Vida Útil - RUTAPULSO",
          },
        ],
      },
      {
        path: "inventory",
        canActivate: [roleGuard],
        data: {
          roles: ["INVENTORY_MANAGER", "MECHANIC", "ADMIN", "SUPER_ADMIN"],
        },
        children: [
          {
            path: "",
            redirectTo: "parts",
            pathMatch: "full",
          },
          {
            path: "parts",
            loadComponent: () =>
              import("./features/inventory/parts/parts.component").then(
                (m) => m.PartsComponent,
              ),
            title: "Catálogo Repuestos - RUTAPULSO",
          },
          {
            path: "warehouses",
            loadComponent: () =>
              import("./features/inventory/warehouses/warehouses.component").then(
                (m) => m.WarehousesComponent,
              ),
            title: "Almacenes - RUTAPULSO",
          },
          {
            path: "purchases",
            loadComponent: () =>
              import("./features/inventory/purchases/purchases.component").then(
                (m) => m.PurchasesComponent,
              ),
            title: "Compras - RUTAPULSO",
          },
          {
            path: "movements",
            loadComponent: () =>
              import("./features/inventory/movements/movements.component").then(
                (m) => m.MovementsComponent,
              ),
            title: "Movimientos - RUTAPULSO",
          },
        ],
      },
      {
        path: "crm",
        canActivate: [roleGuard],
        data: {
          roles: ["CRM_MANAGER", "SALES", "ACCOUNTANT", "ADMIN", "SUPER_ADMIN"],
        },
        children: [
          {
            path: "",
            redirectTo: "customers",
            pathMatch: "full",
          },
          {
            path: "customers",
            loadComponent: () =>
              import("./features/crm/customers/customers.component").then(
                (m) => m.CustomersComponent,
              ),
            title: "Clientes - RUTAPULSO",
          },
          {
            path: "workshops",
            loadComponent: () =>
              import("./features/crm/workshops/workshops.component").then(
                (m) => m.WorkshopsComponent,
              ),
            title: "Talleres CRM - RUTAPULSO",
          },
          {
            path: "quotes",
            loadComponent: () =>
              import("./features/crm/quotes/quotes.component").then(
                (m) => m.QuotesComponent,
              ),
            title: "Cotizaciones - RUTAPULSO",
          },
          {
            path: "invoices",
            loadComponent: () =>
              import("./features/crm/invoices/invoices.component").then(
                (m) => m.InvoicesComponent,
              ),
            title: "Facturación - RUTAPULSO",
          },
          {
            path: "contracts",
            loadComponent: () =>
              import("./features/crm/contracts/contracts.component").then(
                (m) => m.ContractsComponent,
              ),
            title: "Contratos - RUTAPULSO",
          },
        ],
      },
      {
        path: "finance",
        canActivate: [roleGuard],
        data: {
          roles: ["ACCOUNTANT", "FINANCE_MANAGER", "ADMIN", "SUPER_ADMIN"],
        },
        children: [
          {
            path: "",
            redirectTo: "payables",
            pathMatch: "full",
          },
          {
            path: "payables",
            loadComponent: () =>
              import("./features/finance/payables/payables.component").then(
                (m) => m.PayablesComponent,
              ),
            title: "Cuentas por Pagar - RUTAPULSO",
          },
          {
            path: "receivables",
            loadComponent: () =>
              import("./features/finance/receivables/receivables.component").then(
                (m) => m.ReceivablesComponent,
              ),
            title: "Cuentas por Cobrar - RUTAPULSO",
          },
          {
            path: "budget",
            loadComponent: () =>
              import("./features/finance/budget/budget.component").then(
                (m) => m.BudgetComponent,
              ),
            title: "Presupuestos - RUTAPULSO",
          },
          {
            path: "cashflow",
            loadComponent: () =>
              import("./features/finance/cashflow/cashflow.component").then(
                (m) => m.CashflowComponent,
              ),
            title: "Flujo de Caja - RUTAPULSO",
          },
          {
            path: "reconciliation",
            loadComponent: () =>
              import("./features/finance/reconciliation/reconciliation.component").then(
                (m) => m.ReconciliationComponent,
              ),
            title: "Conciliación - RUTAPULSO",
          },
        ],
      },
      {
        path: "communications",
        canActivate: [roleGuard],
        data: {
          roles: [
            "COMMUNICATIONS_MANAGER",
            "OPERATIONS",
            "ADMIN",
            "SUPER_ADMIN",
          ],
        },
        children: [
          {
            path: "",
            redirectTo: "inbox",
            pathMatch: "full",
          },
          {
            path: "inbox",
            loadComponent: () =>
              import("./features/communications/inbox/inbox.component").then(
                (m) => m.InboxComponent,
              ),
            title: "Bandeja Unificada - RUTAPULSO",
          },
          {
            path: "templates",
            loadComponent: () =>
              import("./features/communications/templates/templates.component").then(
                (m) => m.TemplatesComponent,
              ),
            title: "Plantillas - RUTAPULSO",
          },
          {
            path: "campaigns",
            loadComponent: () =>
              import("./features/communications/campaigns/campaigns.component").then(
                (m) => m.CampaignsComponent,
              ),
            title: "Campañas - RUTAPULSO",
          },
          {
            path: "settings",
            loadComponent: () =>
              import("./features/communications/settings/communications-settings.component").then(
                (m) => m.CommunicationsSettingsComponent,
              ),
            title: "Configuración Comunicaciones - RUTAPULSO",
          },
        ],
      },
      {
        path: "automation",
        canActivate: [roleGuard],
        data: {
          roles: ["AUTOMATION_MANAGER", "OPERATIONS", "ADMIN", "SUPER_ADMIN"],
        },
        children: [
          {
            path: "",
            redirectTo: "workflows",
            pathMatch: "full",
          },
          {
            path: "workflows",
            loadComponent: () =>
              import("./features/automation/workflows/workflows.component").then(
                (m) => m.WorkflowsComponent,
              ),
            title: "Workflows - RUTAPULSO",
          },
          {
            path: "executions",
            loadComponent: () =>
              import("./features/automation/executions/executions.component").then(
                (m) => m.ExecutionsComponent,
              ),
            title: "Ejecuciones - RUTAPULSO",
          },
          {
            path: "builder",
            loadComponent: () =>
              import("./features/automation/builder/builder.component").then(
                (m) => m.BuilderComponent,
              ),
            title: "Constructor - RUTAPULSO",
          },
        ],
      },
      {
        path: "admin",
        canActivate: [roleGuard],
        data: { roles: ["SUPER_ADMIN", "ADMIN"] },
        children: [
          {
            path: "",
            redirectTo: "tenants",
            pathMatch: "full",
          },
          {
            path: "tenants",
            loadComponent: () =>
              import("./features/admin/tenants/tenants.component").then(
                (m) => m.TenantsComponent,
              ),
            title: "Tenants - RUTAPULSO",
          },
          {
            path: "users",
            loadComponent: () =>
              import("./features/admin/users/users.component").then(
                (m) => m.UsersComponent,
              ),
            title: "Usuarios - RUTAPULSO",
          },
          {
            path: "roles",
            loadComponent: () =>
              import("./features/admin/roles/roles.component").then(
                (m) => m.RolesComponent,
              ),
            title: "Roles - RUTAPULSO",
          },
          {
            path: "audit",
            loadComponent: () =>
              import("./features/admin/audit/audit.component").then(
                (m) => m.AuditComponent,
              ),
            title: "Auditoría - RUTAPULSO",
          },
          {
            path: "settings",
            loadComponent: () =>
              import("./features/admin/settings/settings.component").then(
                (m) => m.SettingsComponent,
              ),
            title: "Configuración - RUTAPULSO",
          },
        ],
      },
      {
        path: "profile",
        loadComponent: () =>
          import("./features/profile/profile.component").then(
            (m) => m.ProfileComponent,
          ),
        title: "Mi Perfil - RUTAPULSO",
      },
      {
        path: "settings",
        loadComponent: () =>
          import("./features/settings/settings.component").then(
            (m) => m.SettingsComponent,
          ),
        title: "Configuración - RUTAPULSO",
      },
    ],
  },
  {
    path: "auth",
    children: [
      {
        path: "login",
        component: LoginComponent,
        title: "Iniciar Sesión - RUTAPULSO",
      },
      {
        path: "register",
        component: RegisterComponent,
        title: "Registro - RUTAPULSO",
      },
      {
        path: "callback",
        loadComponent: () =>
          import("./features/auth/callback/callback.component").then(
            (m) => m.CallbackComponent,
          ),
        title: "Autenticando... - RUTAPULSO",
      },
      {
        path: "forgot-password",
        loadComponent: () =>
          import("./features/auth/forgot-password/forgot-password.component").then(
            (m) => m.ForgotPasswordComponent,
          ),
        title: "Recuperar Contraseña - RUTAPULSO",
      },
      {
        path: "reset-password",
        loadComponent: () =>
          import("./features/auth/reset-password/reset-password.component").then(
            (m) => m.ResetPasswordComponent,
          ),
        title: "Restablecer Contraseña - RUTAPULSO",
      },
    ],
  },
  {
    path: "404",
    loadComponent: () =>
      import("./shared/components/not-found/not-found.component").then(
        (m) => m.NotFoundComponent,
      ),
    title: "Página No Encontrada - RUTAPULSO",
  },
  {
    path: "**",
    redirectTo: "404",
  },
];
