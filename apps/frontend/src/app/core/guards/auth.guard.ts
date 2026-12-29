import { inject } from "@angular/core";
import { CanActivateFn, Router, UrlTree } from "@angular/router";
import { AuthService } from "../services/auth.service";

export const authGuard: CanActivateFn = (route, state): boolean | UrlTree => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isAuthenticated()) {
    // Check if token is expired and try to refresh
    if (authService.isTokenExpired()) {
      authService.refreshAccessToken().catch(() => {
        router.navigate(["/auth/login"], {
          queryParams: { redirect: state.url },
        });
      });
    }
    return true;
  }

  // Redirect to login with return URL
  return router.createUrlTree(["/auth/login"], {
    queryParams: { redirect: state.url },
  });
};

export const guestGuard: CanActivateFn = (route, state): boolean | UrlTree => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (!authService.isAuthenticated()) {
    return true;
  }

  // Redirect authenticated users to dashboard
  return router.createUrlTree(["/dashboard"]);
};
