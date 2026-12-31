import { HttpInterceptorFn } from "@angular/common/http";
import { inject } from "@angular/core";
import { AuthService } from "../services/auth.service";
import { environment } from "../../../environments/environment";
import { catchError, from, switchMap, throwError } from "rxjs";
import { Router } from "@angular/router";

// Auth Interceptor - Adds Authorization header
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  // Skip auth for public endpoints
  const publicUrls = [
    "/auth/login",
    "/auth/register",
    "/auth/refresh",
    "/auth/forgot-password",
    "/auth/reset-password",
    "/health",
  ];

  const isPublicUrl = publicUrls.some((url) => req.url.includes(url));

  if (isPublicUrl) {
    return next(req);
  }

  const token = authService.accessToken();
  if (token) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
        "X-Tenant-ID": getTenantId(),
      },
    });
    return next(authReq);
  }

  return next(req);
};

// Error Interceptor - Handles 401, 403, 500 errors
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);

  return next(req).pipe(
    catchError((error) => {
      if (error.status === 401) {
        // Token expired or invalid - try to refresh
        if (!req.url.includes("/auth/refresh")) {
          return from(authService.refreshAccessToken()).pipe(
            switchMap(() => {
              // Retry original request with new token
              const newToken = authService.accessToken();
              if (newToken) {
                const retryReq = req.clone({
                  setHeaders: {
                    Authorization: `Bearer ${newToken}`,
                    "X-Tenant-ID": getTenantId(),
                  },
                });
                return next(retryReq);
              }
              return throwError(() => error);
            }),
            catchError(() => {
              // Refresh failed - logout
              authService.logout();
              return throwError(() => error);
            }),
          );
        }
        // Refresh endpoint failed - logout
        authService.logout();
      } else if (error.status === 403) {
        // Forbidden - redirect to 403 page
        router.navigate(["/403"]);
      } else if (error.status === 0) {
        // Network error
        console.error("Network error:", error);
      } else if (error.status >= 500) {
        // Server error
        console.error("Server error:", error);
      }

      return throwError(() => error);
    }),
  );
};

// Request/Response Logging Interceptor (development only)
export const loggingInterceptor: HttpInterceptorFn = (req, next) => {
  const startTime = Date.now();

  if (!environment.production) {
    console.group(`🌐 HTTP ${req.method} ${req.url}`);
    console.log("Request:", {
      method: req.method,
      url: req.url,
      headers: req.headers
        .keys()
        .reduce((acc, key) => ({ ...acc, [key]: req.headers.get(key) }), {}),
      body: req.body,
    });
  }

  return next(req).pipe(
    catchError((error) => {
      if (!environment.production) {
        console.error("Error:", error);
        console.groupEnd();
      }
      throw error;
    }),
  );
};

// Tenant Interceptor - Adds tenant context
export const tenantInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);

  // Add tenant ID to all requests
  const tenantId = getTenantId();
  if (tenantId) {
    const tenantReq = req.clone({
      setHeaders: {
        "X-Tenant-ID": tenantId,
      },
    });
    return next(tenantReq);
  }

  return next(req);
};

// Correlation ID Interceptor - Adds correlation ID for tracing
export const correlationIdInterceptor: HttpInterceptorFn = (req, next) => {
  const correlationId = generateCorrelationId();

  const correlatedReq = req.clone({
    setHeaders: {
      "X-Correlation-ID": correlationId,
    },
  });

  return next(correlatedReq);
};

// Cache Interceptor - For GET requests
export const cacheInterceptor: HttpInterceptorFn = (req, next) => {
  // Only cache GET requests
  if (req.method !== "GET") {
    return next(req);
  }

  // Skip caching for certain endpoints
  const noCacheUrls = ["/auth/", "/realtime/", "/ws/"];
  if (noCacheUrls.some((url) => req.url.includes(url))) {
    return next(req);
  }

  return next(req);
};

// Combined interceptors array
export const httpInterceptors: HttpInterceptorFn[] = [
  correlationIdInterceptor,
  tenantInterceptor,
  authInterceptor,
  errorInterceptor,
  ...(environment.production ? [] : [loggingInterceptor]),
];

// Helper functions
function getTenantId(): string {
  // In a real app, this would come from auth service or URL
  // For now, return a default or extract from URL
  if (typeof window !== "undefined") {
    const path = window.location.pathname;
    const match = path.match(/^\/tenant\/([^/]+)/);
    if (match) return match[1];
  }
  return "default";
}

function generateCorrelationId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 15)}`;
}
