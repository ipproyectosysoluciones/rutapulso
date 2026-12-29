import { inject } from "@angular/core";
import {
  CanActivateFn,
  Router,
  RouterStateSnapshot,
  UrlTree,
  ActivatedRouteSnapshot,
} from "@angular/router";
import { AuthService } from "../services/auth.service";
import { UserRole } from "../models/user.model";

export const roleGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
): boolean | UrlTree => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(["/auth/login"], {
      queryParams: { redirect: router.url },
    });
  }

  // Get required roles from route data
  const requiredRoles = route.data?.["roles"] as UserRole[] | undefined;

  if (!requiredRoles || requiredRoles.length === 0) {
    return true; // No role restriction
  }

  const userRole = authService.currentUser()?.role;
  if (!userRole) {
    return router.createUrlTree(["/403"]);
  }

  // Check if user has any of the required roles
  const hasRequiredRole = requiredRoles.some((role) =>
    authService.hasRole(role),
  );

  if (!hasRequiredRole) {
    return router.createUrlTree(["/403"]);
  }

  return true;
};

export const permissionGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
): boolean | UrlTree => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return router.createUrlTree(["/auth/login"], {
      queryParams: { redirect: router.url },
    });
  }

  // Get required permissions from route data
  const requiredPermissions = route.data?.["permissions"] as
    string[] | undefined;

  if (!requiredPermissions || requiredPermissions.length === 0) {
    return true; // No permission restriction
  }

  const hasPermission = requiredPermissions.some((p) =>
    authService.hasPermission(p),
  );

  if (!hasPermission) {
    return router.createUrlTree(["/403"]);
  }

  return true;
};

// Combined guard for routes that need both role and permission
export const authRolePermissionGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot,
  state: RouterStateSnapshot,
) => {
  const authGuardResult = roleGuard(route, state);
  if (authGuardResult !== true) {
    return authGuardResult;
  }
  return permissionGuard(route, state);
};
