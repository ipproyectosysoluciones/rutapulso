import { bootstrapApplication } from "@angular/platform-browser";
import {
  provideRouter,
  withComponentInputBinding,
  withViewTransitions,
} from "@angular/router";
import {
  provideHttpClient,
  withInterceptors,
  withFetch,
} from "@angular/common/http";
import { provideAnimations } from "@angular/platform-browser/animations";
import { provideServiceWorker } from "@angular/service-worker";
import {
  provideTanStackQuery,
  QueryClient,
} from "@tanstack/angular-query-experimental";
import { provideZoneChangeDetection } from "@angular/core";

import { AppComponent } from "./app/app.component";
import { routes } from "./app/app.routes";
import { httpInterceptors } from "./app/core/interceptors";
import { environment } from "./environments/environment";

// Initialize Query Client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30000, // 30 seconds
      gcTime: 300000, // 5 minutes
      retry: (failureCount, error: unknown) => {
        if (
          error instanceof Response &&
          error.status >= 400 &&
          error.status < 500
        ) {
          return false; // Don't retry client errors
        }
        return failureCount < 3;
      },
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: 0,
    },
  },
});

bootstrapApplication(AppComponent, {
  providers: [
    // Zone.js change detection with event coalescing (Angular 18+)
    provideZoneChangeDetection({ eventCoalescing: true }),

    // Router with TanStack Router integration
    provideRouter(routes, withComponentInputBinding(), withViewTransitions()),

    // HTTP Client with interceptors and fetch
    provideHttpClient(withInterceptors(httpInterceptors), withFetch()),

    // Animations
    provideAnimations(),

    // TanStack Query
    provideTanStackQuery(queryClient),

    // Service Worker (PWA)
    provideServiceWorker("ngsw-worker.js", {
      enabled: environment.production,
      registrationStrategy: "registerWhenStable:30000",
    }),
  ],
}).catch((err) => console.error("Bootstrap failed:", err));
