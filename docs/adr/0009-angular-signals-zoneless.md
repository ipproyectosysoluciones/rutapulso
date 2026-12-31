---
title: 0009 — Angular 18+ con Señales y Zoneless
owner: platform-team
sources:
  - apps/frontend/
  - apps/frontend/src/app/
verified: 9f56310
status: accepted
---

# 0009. Angular 18+ con Señales y Zoneless

- **Status:** accepted
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Frontend Architect, Frontend Engineers
- **Affects:** apps/frontend

## Context

Angular 18 introduce cambios fundamentales que alinean con arquitectura moderna reactiva:

- **Signals (Estables):** Reactividad fine-grained, no Zone.js, change detection optimizada
- **Zoneless (Experimental/Preview):** Elimina Zone.js completamente, reduce bundle ~30KB, performance SSR/CSR
- **Standalone Components (Estables):** Sin NgModules, tree-shaking real, lazy loading nativo
- **Control Flow Syntax (Estable):** `@if`, `@for`, `@switch` en templates, type-safe
- **Hydration (Estable):** SSR + client hydration sin flicker
- **Server-Side Rendering (SSR) mejorado:** Streaming, i18n, security headers

Stack anterior evaluado: **Angular 17 + Zone.js + RxJS + NgModules** - change detection coarse, bundle grande, mental model complejo.

Alternativas: **React 19 + TanStack Query**, **Vue 3 + Pinia**, **Svelte 5 + Runes** - todas viables pero equipo conoce Angular, migración incremental posible.

## Decision

**We will adopt Angular 18+ with Signals, Zoneless (when stable), Standalone Components, and new Control Flow Syntax as the frontend standard.**

### Stack Frontend

| Capa | Tecnología | Versión | Justificación |
|------|------------|---------|---------------|
| **Framework** | Angular | 18+ | Signals, Zoneless, Standalone, Control Flow |
| **State (Server)** | TanStack Query | 5+ | Cache inteligente, optimistic updates, offline-first |
| **State (UI Global)** | Signals + Zustand | - | Reactividad fine-grained, simple, TypeScript |
| **Routing** | TanStack Router | 1+ | Type-safe, file-based, data loading, lazy |
| **UI Components** | Angular Material (Headless) + Tailwind CSS 4 | Latest | Design system coherente, utility-first |
| **Forms** | Angular Reactive Forms + Zod | - | Validación type-safe, schema-driven |
| **PWA/Offline** | @angular/service-worker + Workbox + IndexedDB (Dexie) | - | Offline-first nativo |
| **Mobile** | Capacitor 6 | - | iOS/Android desde mismo codebase |
| **Desktop** | Tauri 2 | - | Alternativa nativa (Rust + WebView) |
| **Testing** | Vitest (Unit) + Playwright (E2E) | - | Fast, TypeScript, moderno |
| **Build** | esbuild/Vite | - | Fast, esbuild-based |

### Implementación Clave

#### 1. Configuración Zoneless (apps/frontend/src/main.ts)

```typescript
// apps/frontend/src/main.ts
import { bootstrapApplication } from '@angular/platform-browser';
import { provideZoneChangeDetection } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import { provideTanStackQuery } from '@tanstack/angular-query-experimental';
import { provideState } from '@ngrx/signals';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';
import { authInterceptor } from './app/core/interceptors/auth.interceptor';
import { errorInterceptor } from './app/core/interceptors/error.interceptor';
import { environment } from './environments/environment';

bootstrapApplication(AppComponent, {
  providers: [
    // Zoneless change detection (Angular 18+)
    provideZoneChangeDetection({ eventCoalescing: true }),
    
    // Router con component input binding
    provideRouter(routes, withComponentInputBinding()),
    
    // HTTP con fetch + interceptors
    provideHttpClient(
      withFetch(),
      withInterceptors([authInterceptor, errorInterceptor]),
    ),
    
    // TanStack Query para server state
    provideTanStackQuery({
      queryClientConfig: {
        defaultOptions: {
          queries: {
            staleTime: 5 * 60 * 1000,
            gcTime: 30 * 60 * 1000,
            retry: 2,
            refetchOnWindowFocus: false,
          },
        },
      },
    }),
    
    // Global UI State (Signals + Zustand)
    provideState({ name: 'ui', reducer: uiReducer }),
    
    // Environment
    { provide: 'ENVIRONMENT', useValue: environment },
  ],
}).catch(err => console.error(err));
```

#### 2. Standalone Component con Signals (Ejemplo)

```typescript
// apps/frontend/src/app/features/maintenance/orders/order-kanban/order-kanban.component.ts
import { Component, signal, computed, effect, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { CdkDragDrop, DragDropModule, moveItemInArray, transferArrayItem } from '@angular/cdk/drag-drop';
import { MaintenanceOrderService } from '../../services/maintenance-order.service';
import { MaintenanceOrder, MaintenanceOrderStatus } from '@rutapulso/types';
import { OrderCardComponent } from '../order-card/order-card.component';
import { ToastService } from '../../../../shared/components/toaster/toaster.service';

@Component({
  selector: 'app-order-kanban',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    DragDropModule,
    OrderCardComponent,
  ],
  template: `
    <div class="kanban-board">
      @for (status of statuses; track status) {
        <section class="kanban-column" cdkDropList 
          [cdkDropListData]="ordersByStatus()[status]" 
          (cdkDropListDropped)="drop($event, status)"
          [id]="'column-' + status">
          <header class="column-header">
            <h3>{{ status }}</h3>
            <span class="badge">{{ ordersByStatus()[status]?.length || 0 }}</span>
          </header>
          
          <div class="orders-list" cdkDropList>
            @for (order of ordersByStatus()[status]; track order.id) {
              <app-order-card 
                [order]="order" 
                cdkDrag 
                (statusChange)="onStatusChange($event)"
                (edit)="editOrder($event)">
              </app-order-card>
            } @empty {
              <div class="empty-state">Sin órdenes</div>
            }
          </div>
        </section>
      }
    </div>
    
    @if (loading()) {
      <div class="loading-overlay">Cargando...</div>
    }
  `,
  styles: [`
    .kanban-board { display: flex; gap: 16px; overflow-x: auto; padding: 16px; }
    .kanban-column { min-width: 320px; background: var(--color-slate-100); border-radius: 12px; }
    .column-header { display: flex; justify-content: space-between; padding: 12px 16px; font-weight: 600; }
    .orders-list { min-height: 200px; padding: 8px; }
    .empty-state { text-align: center; color: var(--color-slate-400); padding: 32px; }
  `],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderKanbanComponent implements OnInit {
  private orderService = inject(MaintenanceOrderService);
  private toast = inject(ToastService);
  
  // Signals para estado local
  loading = signal(true);
  orders = signal<MaintenanceOrder[]>([]);
  filter = signal<Partial<MaintenanceOrderFilter>>({});
  
  // Computed derivado
  statuses = ['SCHEDULED', 'ASSIGNED', 'IN_PROGRESS', 'IN_REVIEW', 'COMPLETED'] as const;
  
  ordersByStatus = computed(() => {
    const groups: Record<string, MaintenanceOrder[]> = {};
    for (const status of this.statuses) {
      groups[status] = [];
    }
    for (const order of this.orders()) {
      groups[order.status]?.push(order);
    }
    return groups;
  });
  
  // Computed para stats
  stats = computed(() => ({
    total: this.orders().length,
    overdue: this.orders().filter(o => o.scheduledAt && new Date(o.scheduledAt) < new Date() && o.status !== 'COMPLETED').length,
    byStatus: this.statuses.reduce((acc, s) => ({ ...acc, [s]: this.ordersByStatus()[s]?.length || 0 }), {}),
  }));
  
  constructor() {
    // Effect para cargar datos iniciales
    effect(() => {
      this.loadOrders();
    });
  }
  
  ngOnInit() {
    // Subscribe to real-time updates via TanStack Query
    this.orderService.getOrders$.subscribe(orders => {
      this.orders.set(orders);
      this.loading.set(false);
    });
  }
  
  async loadOrders() {
    this.loading.set(true);
    try {
      const orders = await this.orderService.getOrders(this.filter()).toPromise();
      this.orders.set(orders || []);
    } catch (error) {
      this.toast.error('Error cargando órdenes');
    } finally {
      this.loading.set(false);
    }
  }
  
  drop(event: CdkDragDrop<MaintenanceOrder[]>, targetStatus: MaintenanceOrderStatus) {
    if (event.previousContainer === event.container) {
      moveItemInArray(event.container.data, event.previousIndex, event.currentIndex);
    } else {
      const order = event.previousContainer.data[event.previousIndex];
      transferArrayItem(event.previousContainer.data, event.container.data, event.previousIndex, event.currentIndex);
      
      // Optimistic update + API call
      this.orderService.updateStatus(order.id, targetStatus).subscribe({
        error: (err) => {
          this.toast.error('Error actualizando estado');
          this.loadOrders(); // Rollback
        },
      });
    }
  }
  
  onStatusChange({ orderId, status }: { orderId: string; status: MaintenanceOrderStatus }) {
    this.orderService.updateStatus(orderId, status).subscribe({
      error: () => this.toast.error('Error actualizando estado'),
    });
  }
  
  editOrder(order: MaintenanceOrder) {
    // Navigate to edit page
  }
}
```

#### 3. TanStack Query Integration

```typescript
// apps/frontend/src/app/features/maintenance/services/maintenance-order.service.ts
import { Injectable, inject } from '@angular/core';
import { queryClient } from '../../../../main';
import { useQuery, useMutation, useQueryClient } from '@tanstack/angular-query-experimental';
import { MaintenanceOrder, MaintenanceOrderFilter } from '@rutapulso/types';
import { ApiClient } from '../../../../core/api/api-client';

@Injectable({ providedIn: 'root' })
export class MaintenanceOrderService {
  private api = inject(ApiClient);
  private queryClient = inject(useQueryClient);
  
  // Query key factory
  private keys = {
    all: ['maintenanceOrders'] as const,
    lists: () => [...this.keys.all, 'list'] as const,
    list: (filter: MaintenanceOrderFilter) => [...this.keys.lists(), filter] as const,
    details: () => [...this.keys.all, 'detail'] as const,
    detail: (id: string) => [...this.keys.details(), id] as const,
  };
  
  // Observable para componentes que usan signals
  getOrders$ = this.queryClient.getQueryData(this.keys.lists()) as Observable<MaintenanceOrder[]>;
  
  // Fetch con TanStack Query
  getOrders(filter: MaintenanceOrderFilter) {
    return useQuery({
      queryKey: this.keys.list(filter),
      queryFn: () => this.api.get<MaintenanceOrder[]>('/maintenance/orders', { params: filter }),
      staleTime: 30000, // 30 seg
    });
  }
  
  getOrder(id: string) {
    return useQuery({
      queryKey: this.keys.detail(id),
      queryFn: () => this.api.get<MaintenanceOrder>(`/maintenance/orders/${id}`),
      enabled: !!id,
    });
  }
  
  // Mutations con optimistic updates
  createOrder(order: Partial<MaintenanceOrder>) {
    return useMutation({
      mutationFn: (data) => this.api.post<MaintenanceOrder>('/maintenance/orders', data),
      onMutate: async (newOrder) => {
        await this.queryClient.cancelQueries({ queryKey: this.keys.lists() });
        const previous = this.queryClient.getQueryData(this.keys.lists());
        
        this.queryClient.setQueryData(this.keys.lists(), (old: MaintenanceOrder[]) => [
          ...(old || []),
          { ...newOrder, id: 'temp-' + Date.now(), status: 'SCHEDULED' } as MaintenanceOrder,
        ]);
        
        return { previous };
      },
      onError: (err, newOrder, context) => {
        this.queryClient.setQueryData(this.keys.lists(), context?.previous);
      },
      onSettled: () => {
        this.queryClient.invalidateQueries({ queryKey: this.keys.lists() });
      },
    });
  }
  
  updateStatus(orderId: string, status: MaintenanceOrderStatus) {
    return useMutation({
      mutationFn: () => this.api.patch(`/maintenance/orders/${orderId}`, { status }),
      onMutate: async () => {
        await this.queryClient.cancelQueries({ queryKey: this.keys.lists() });
        const previous = this.queryClient.getQueryData(this.keys.lists());
        
        this.queryClient.setQueryData(this.keys.lists(), (old: MaintenanceOrder[]) =>
          old?.map(o => o.id === orderId ? { ...o, status } : o)
        );
        
        return { previous };
      },
      onError: (err, vars, context) => {
        this.queryClient.setQueryData(this.keys.lists(), context?.previous);
      },
      onSettled: () => {
        this.queryClient.invalidateQueries({ queryKey: this.keys.lists() });
        this.queryClient.invalidateQueries({ queryKey: this.keys.detail(orderId) });
      },
    });
  }
}
```

#### 4. Control Flow Syntax en Templates

```html
<!-- Antes (Angular 17) -->
<div *ngIf="loading; else loaded">Loading...</div>
<ng-template #loaded>
  <div *ngFor="let order of orders; trackBy: trackById">
    <app-order-card [order]="order"></app-order-card>
  </div>
</ng-template>

<!-- Después (Angular 18+) -->
@if (loading()) {
  <div>Loading...</div>
} @else {
  @for (order of orders(); track order.id) {
    <app-order-card [order]="order" />
  } @empty {
    <div class="empty">No orders found</div>
  }
}

<!-- Switch example -->
@switch (order.status) {
  @case ('SCHEDULED') { <span class="badge scheduled">Programada</span> }
  @case ('ASSIGNED') { <span class="badge assigned">Asignada</span> }
  @case ('IN_PROGRESS') { <span class="badge progress">En Progreso</span> }
  @case ('COMPLETED') { <span class="badge completed">Completada</span> }
  @default { <span class="badge">Desconocido</span> }
}
```

## Alternatives Consideradas

| Option | Why Not |
|--------|---------|
| **React 19 + TanStack Query** | Equipo conoce Angular; migración costosa; Angular 18+ cierra gap de reactividad |
| **Vue 3 + Pinia** | Curva aprendizaje; ecosystem menor para enterprise; Angular Material + Tailwind maduro |
| **Svelte 5 + Runes** | Muy nuevo; ecosystem inmaduro; team sin experiencia; riesgo adopción |
| **Angular 17 + Zone.js + RxJS** | Zone.js overhead; change detection coarse; RxJS boilerplate; no signals native |

## Consequences

### Good
- **Performance:** Zoneless elimina Zone.js (~30KB), change detection fine-grained
- **Developer Experience:** Signals = reactividad simple, menos RxJS boilerplate
- **Bundle Size:** Menor bundle, tree-shaking real con standalone components
- **Type Safety:** Control flow syntax type-safe, Zod schemas para forms/validación
- **Modern Patterns:** Offline-first nativo, SSR streaming, hydration
- **Migration Path:** Angular 18+ soporta migración incremental (interop Zone.js/Signals)

### Bad
- **Zoneless Experimental:** Aún en preview (Angular 18), puede tener breaking changes
- **Learning Curve:** Signals + Zoneless = nuevo mental model para equipo
- **Ecosystem:** Algunas librerías terceros aún no compatibles con Zoneless
- **Testing:** Testing signals/zoneless requiere nuevos patterns (TestBed.configureTestingModule con provideExperimentalZonelessChangeDetection)

### Follow-ups
- [ ] Configurar **Zoneless en testing** (provideExperimentalZonelessChangeDetection)
- [ ] Migrar **RxJS subjects** a Signals donde aplique (UI state, local state)
- [ ] Configurar **SSR + Hydration** para landing pages SEO
- [ ] Integrar **Tailwind CSS 4** con design tokens (CSS variables)
- [ ] Documentar **Signals Best Practices** para equipo (derived signals, effects, cleanup)

## Related
- [ADR-0006](0006-offline-first.md): Offline-first con TanStack Query + IndexedDB
- [ADR-0010](0010-pnpm-turborepo.md): pnpm + Turborepo
- [Architecture - C4 Containers](../architecture/c4-containers.md)