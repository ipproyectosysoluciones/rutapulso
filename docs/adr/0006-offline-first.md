---
title: 0006 — Offline-first con TanStack Query + IndexedDB
owner: platform-team
sources:
  - apps/frontend/src/app/
  - packages/design-tokens/
verified: 9f56310
status: accepted
---

# 0006. Offline-first con TanStack Query + IndexedDB

- **Status:** accepted
- **Date:** 2026-01-15
- **Deciders:** Tech Lead, Frontend Architect, Mobile Engineer
- **Affects:** apps/frontend, packages/design-tokens, mobile apps (Capacitor/Tauri)

## Context

RUTAPULSO es usado por **conductores en ruta** y **mecánicos en talleres** donde la conectividad es intermitente:

- **Conductores:** Rutas interurbanas, túneles, zonas rurales sin cobertura 4G/5G
- **Mecánicos:** Talleres subterráneos, hangares con mala señal
- **Operaciones críticas offline:**
  - Checklists de mantenimiento (firma conductor + mecánico + fotos)
  - Registro de tanqueos (volumen, precio, odómetro, fotos ticket)
  - Lecturas de presión neumáticos (TPMS manual + medidor calibrado)
  - Reportes de incidentes/novelades (fotos, GPS, descripción)
  - Órdenes de trabajo asignadas (ver detalles, actualizar estado)

Requisitos:
- **Datos disponibles offline:** Últimas 50 OTs asignadas, 20 checklists, catálogo repuestos, catálogo vehículos
- **Mutaciones offline:** Crear/actualizar entidades locales, cola de sincronización
- **Sincronización automática:** Al recuperar conexión, background sync
- **Resolución conflictos:** Last-write-wins + merge semántico para dominio
- **Indicador UI:** Estado conexión, pendientes de sync, último sync

## Decision

**We will implement offline-first architecture using TanStack Query v5 + IndexedDB (Dexie.js) with a mutation queue and background sync.**

### Arquitectura

```mermaid
flowchart TB
    subgraph Online["Online Mode"]
        UI["UI Components\n(Angular Signals)"]
        TQ["TanStack Query\n(Server State Cache)"]
        API["API Client\n(Axios/Fetch)"]
        SYNC["Sync Engine\n(Background)"]
    end
    
    subgraph Offline["Offline Mode"]
        UI2["UI Components\n(Angular Signals)"]
        IDB["IndexedDB\n(Dexie.js)"]
        QUEUE["Mutation Queue\n(Outbox Pattern)"]
        CACHE["Offline Cache\n(Query Data)"]
    end
    
    subgraph Shared["Shared"]
        TYPES["TypeScript Types\n(Shared Package)"]
        VALIDATION["Zod Schemas\n(Client + Server)"]
        CONFLICT["Conflict Resolution\n(LWW + Semantic Merge)"]
    end
    
    UI --> TQ
    TQ --> API
    API --> SYNC
    
    UI2 --> IDB
    IDB --> QUEUE
    IDB --> CACHE
    
    SYNC -.->|Online→Offline| IDB
    QUEUE -.->|Offline→Online| API
    SYNC -.->|Background Sync| QUEUE
    
    TQ -.->|Persist| CACHE
    API -.->|Hydrate| TQ
```

### Implementación Clave

#### 1. IndexedDB Schema (Dexie.js)

```typescript
// apps/frontend/src/app/core/offline/db.ts
import { Dexie, Table } from 'dexie';
import { MaintenanceOrder, Checklist, FuelEntry, TirePressure, IncidentReport } from '@rutapulso/types';

export class OfflineDB extends Dexie {
  // Entidades principales
  maintenanceOrders!: Table<MaintenanceOrder>;
  checklists!: Table<Checklist>;
  fuelEntries!: Table<FuelEntry>;
  tirePressures!: Table<TirePressure>;
  incidentReports!: Table<IncidentReport>;
  
  // Catálogos (read-only offline)
  vehicles!: Table<Vehicle>;
  parts!: Table<Part>;
  workshops!: Table<Workshop>;
  drivers!: Table<Driver>;
  
  // Sync queue (outbox pattern)
  syncQueue!: Table<SyncQueueItem>;
  
  // Metadata
  syncMetadata!: Table<SyncMetadata>;

  constructor() {
    super('rutapulso-offline');
    this.version(1).stores({
      maintenanceOrders: 'id, tenantId, vehicleId, status, assigneeId, updatedAt, *dirtyFields',
      checklists: 'id, tenantId, orderId, status, completedAt, *dirtyFields',
      fuelEntries: 'id, tenantId, vehicleId, driverId, createdAt, *dirtyFields',
      tirePressures: 'id, tenantId, tireId, vehicleId, createdAt, *dirtyFields',
      incidentReports: 'id, tenantId, vehicleId, driverId, severity, createdAt, *dirtyFields',
      
      vehicles: 'id, tenantId, plate, status, driverId, updatedAt',
      parts: 'id, tenantId, partNumber, category, criticality, updatedAt',
      workshops: 'id, tenantId, name, specialties, rating, updatedAt',
      drivers: 'id, tenantId, licenseNumber, status, updatedAt',
      
      syncQueue: 'id, entityType, entityId, operation, payload, timestamp, retryCount, status',
      syncMetadata: 'key, value',
    });
    
    // Hooks para timestamps automáticos
    this.maintenanceOrders.hook('creating', (primKey, obj, trans) => {
      obj.createdAt = new Date();
      obj.updatedAt = new Date();
      obj.dirtyFields = Object.keys(obj);
    });
    
    this.maintenanceOrders.hook('updating', (modifications, primKey, obj, trans) => {
      modifications.updatedAt = new Date();
      modifications.dirtyFields = Object.keys(modifications);
    });
  }
}

export const offlineDB = new OfflineDB();
```

#### 2. Mutation Queue (Outbox Pattern)

```typescript
// apps/frontend/src/app/core/offline/sync-queue.ts
interface SyncQueueItem {
  id?: number;
  entityType: 'maintenanceOrder' | 'checklist' | 'fuelEntry' | 'tirePressure' | 'incidentReport';
  entityId: string;
  operation: 'create' | 'update' | 'delete';
  payload: any; // Full entity para create/update, { id } para delete
  timestamp: Date;
  retryCount: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'conflict';
  error?: string;
  correlationId: string;
}

interface SyncMetadata {
  key: string;
  value: string;
  updatedAt: Date;
}

class SyncQueue {
  private db = offlineDB;
  private processing = false;
  private maxRetries = 5;
  private baseDelay = 1000; // 1s
  
  async enqueue(item: Omit<SyncQueueItem, 'id' | 'retryCount' | 'status' | 'correlationId'>) {
    const correlationId = crypto.randomUUID();
    await this.db.syncQueue.add({
      ...item,
      retryCount: 0,
      status: 'pending',
      correlationId,
    });
    
    // Trigger background sync if online
    if (navigator.onLine) {
      this.processQueue();
    }
  }
  
  async processQueue() {
    if (this.processing || !navigator.onLine) return;
    
    this.processing = true;
    
    try {
      const items = await this.db.syncQueue
        .where('status')
        .anyOf(['pending', 'failed'])
        .and(item => item.retryCount < this.maxRetries)
        .sortBy('timestamp');
      
      for (const item of items) {
        await this.processItem(item);
      }
    } finally {
      this.processing = false;
    }
  }
  
  private async processItem(item: SyncQueueItem) {
    await this.db.syncQueue.update(item.id!, { status: 'processing' });
    
    try {
      const result = await this.executeMutation(item);
      
      // Conflict resolution
      if (result.conflict) {
        const resolved = await this.resolveConflict(item, result.serverEntity);
        if (resolved) {
          await this.db.syncQueue.update(item.id!, { status: 'completed' });
          return;
        }
        await this.db.syncQueue.update(item.id!, { 
          status: 'conflict', 
          error: 'Conflict requires manual resolution' 
        });
        return;
      }
      
      await this.db.syncQueue.update(item.id!, { status: 'completed' });
      await this.updateLastSyncMetadata();
      
    } catch (error) {
      const newRetryCount = item.retryCount + 1;
      const delay = this.baseDelay * Math.pow(2, item.retryCount); // Exponential backoff
      
      await this.db.syncQueue.update(item.id!, {
        status: newRetryCount >= this.maxRetries ? 'failed' : 'pending',
        retryCount: newRetryCount,
        error: error.message,
      });
      
      // Schedule retry
      setTimeout(() => this.processQueue(), delay);
    }
  }
  
  private async executeMutation(item: SyncQueueItem): Promise<{ conflict: boolean; serverEntity?: any }> {
    const api = getApiClient();
    
    switch (item.operation) {
      case 'create':
        try {
          await api.post(`/${item.entityType}`, item.payload);
          return { conflict: false };
        } catch (err) {
          if (err.response?.status === 409) {
            return { conflict: true, serverEntity: err.response.data };
          }
          throw err;
        }
      case 'update':
        try {
          await api.put(`/${item.entityType}/${item.entityId}`, item.payload);
          return { conflict: false };
        } catch (err) {
          if (err.response?.status === 409) {
            return { conflict: true, serverEntity: err.response.data };
          }
          throw err;
        }
      case 'delete':
        await api.delete(`/${item.entityType}/${item.entityId}`);
        return { conflict: false };
    }
  }
  
  private async resolveConflict(local: SyncQueueItem, server: any): Promise<boolean> {
    // LWW para campos simples, merge semántico para dominio
    const strategy = getConflictStrategy(local.entityType);
    
    switch (strategy) {
      case 'lww':
        // Last-write-wins: comparar updatedAt
        if (new Date(server.updatedAt) > new Date(local.payload.updatedAt)) {
          // Server wins: actualizar cache local con server
          await offlineDB[local.entityType].put(server);
          return true;
        }
        // Local wins: reintentar update con server version como base
        local.payload = { ...server, ...local.payload };
        return false; // Re-process
        
      case 'semantic_merge':
        // Merge inteligente por dominio
        const merged = await semanticMerge(local.entityType, local.payload, server);
        local.payload = merged;
        return false; // Re-process with merged
        
      case 'manual':
        // Notificar usuario, guardar en conflict queue
        await notifyConflict(local, server);
        return false;
    }
  }
}

// Estrategias por entidad
function getConflictStrategy(entityType: string): 'lww' | 'semantic_merge' | 'manual' {
  switch (entityType) {
    case 'checklist':
    case 'fuelEntry':
    case 'tirePressure':
    case 'incidentReport':
      return 'semantic_merge'; // Datos de campo, merge por campo
    case 'maintenanceOrder':
      return 'manual'; // Estados complejos, requiere usuario
    default:
      return 'lww';
  }
}
```

#### 3. TanStack Query Integration

```typescript
// apps/frontend/src/app/core/offline/tanstack-offline.ts
import { QueryClient, MutationCache, QueryCache } from '@tanstack/react-query';
import { offlineDB, SyncQueue } from './db';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 min
      gcTime: 30 * 60 * 1000,   // 30 min
      retry: (failureCount, error) => {
        if (!navigator.onLine) return false; // No retry offline
        return failureCount < 3;
      },
      networkMode: 'offlineFirst', // v5 feature
    },
    mutations: {
      networkMode: 'offlineFirst',
      onMutate: async (variables) => {
        // Optimistic update + queue for sync
        await SyncQueue.enqueue({
          entityType: variables.entityType,
          entityId: variables.id || crypto.randomUUID(),
          operation: variables.operation,
          payload: variables.payload,
          timestamp: new Date(),
        });
        
        // Update local cache immediately
        queryClient.setQueryData([variables.entityType, variables.id], variables.payload);
      },
      onError: (error, variables, context) => {
        // Rollback optimistic update
        queryClient.invalidateQueries({ queryKey: [variables.entityType] });
      },
      onSettled: (data, error, variables) => {
        // Trigger sync
        if (navigator.onLine) SyncQueue.processQueue();
      },
    },
  },
});

// Persist query cache to IndexedDB (optional, for faster startup)
import { persistQueryClient } from '@tanstack/query-sync-storage-persister';
import { createSyncStoragePersister } from '@tanstack/query-sync-storage-persister';

const persister = createSyncStoragePersister({
  storage: {
    getItem: async (key) => {
      const result = await offlineDB.syncMetadata.get(key);
      return result?.value ?? null;
    },
    setItem: async (key, value) => {
      await offlineDB.syncMetadata.put({ key, value, updatedAt: new Date() });
    },
    removeItem: async (key) => {
      await offlineDB.syncMetadata.delete(key);
    },
  },
  throttleTime: 1000 * 60 * 5, // 5 min
});

persistQueryClient({
  queryClient,
  persister,
  maxAge: 1000 * 60 * 60 * 24, // 24 hours
});
```

#### 4. Background Sync (Service Worker + Periodic Sync)

```typescript
// apps/frontend/src/app/core/offline/background-sync.ts
// Register periodic sync (requires Service Worker)

export async function registerBackgroundSync() {
  if ('serviceWorker' in navigator && 'periodicSync' in registration) {
    const registration = await navigator.serviceWorker.ready;
    
    try {
      await registration.periodicSync.register('rutapulso-sync', {
        minInterval: 15 * 60 * 1000, // 15 min
      });
      console.log('Periodic sync registered');
    } catch (err) {
      console.warn('Periodic sync not supported:', err);
    }
  }
}

// Service Worker handler (public/sw.js)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'rutapulso-sync') {
    event.waitUntil(syncAll());
  }
});

async function syncAll() {
  const clients = await self.clients.matchAll();
  clients.forEach(client => client.postMessage({ type: 'SYNC_TRIGGER' }));
}

// Online/Offline detection
window.addEventListener('online', () => {
  SyncQueue.processQueue();
  queryClient.resumePausedMutations();
});

window.addEventListener('offline', () => {
  queryClient.pausePausedMutations();
});
```

#### 5. Conflict Resolution Semántica (Ejemplo Checklist)

```typescript
// apps/frontend/src/app/core/offline/conflict-resolution.ts
async function semanticMergeChecklist(local: Checklist, server: Checklist): Promise<Checklist> {
  // Merge por item: tomar el más reciente por item individual
  const mergedItems = local.items.map(localItem => {
    const serverItem = server.items.find(i => i.id === localItem.id);
    if (!serverItem) return localItem; // Nuevo item local
    
    // Comparar timestamps por item
    if (new Date(serverItem.updatedAt) > new Date(localItem.updatedAt)) {
      return serverItem; // Server más reciente
    }
    return localItem; // Local más reciente
  });
  
  // Firmas: ambas son válidas, mantener ambas
  const signatures = [...new Set([...local.signatures, ...server.signatures])];
  
  // Fotos: union de ambas (diferentes nombres de archivo)
  const photos = [...new Set([...local.photos, ...server.photos])];
  
  return {
    ...server, // Base server
    items: mergedItems,
    signatures,
    photos,
    updatedAt: new Date().toISOString(),
    synced: false,
  };
}
```

## Alternatives Considered

| Option | Why Not |
|--------|---------|
| **Solo Service Worker Cache (Workbox)** | Solo cachea GET; no maneja mutaciones offline; no cola de sincronización; no conflict resolution |
| **RxDB / PouchDB / CouchDB** | Overhead bundle size; sincronización compleja; CouchDB backend requerido; no TypeScript nativo |
| **Redux Persist / Zustand Persist** | Solo estado UI; no server state; no mutation queue; no background sync nativo |
| **Native Capacitor/Tauri SQLite** | Solo mobile/desktop; no web/PWA; duplicación lógica; Dexie.js funciona en todos |

## Consequences

### Good
- **True offline-first:** Usuario trabaja sin conexión, datos persisten localmente
- **Type-safe:** TypeScript end-to-end (shared types package)
- **TanStack Query v5:** `networkMode: 'offlineFirst'` nativo, cache persistente
- **Conflict resolution:** LWW + semantic merge + manual para casos complejos
- **Cross-platform:** Funciona en PWA, Capacitor (iOS/Android), Tauri (Desktop)
- **Observabilidad:** Métricas de sync queue, conflicts, lag

### Bad
- **Bundle size:** Dexie.js + TanStack Query + persistence ~50KB gzipped
- **Complexity:** Mutation queue, conflict resolution, background sync logic
- **Storage limits:** IndexedDB ~50-100MB por origen (suficiente para catálogos + queue)
- **Testing:** Requiere simular offline/online, network throttling

### Follow-ups
- [ ] Implementar **Background Sync API** (PeriodicSync + SyncManager) para PWA
- [ ] Configurar **Workbox** para precache app shell + runtime cache API
- [ ] Añadir **Compression** (lz-string) para catálogos grandes en IndexedDB
- [ ] Documentar **Conflict Resolution Procedures** para usuarios (manual resolution UI)
- [ ] Métricas: `offline_sync_queue_size`, `offline_conflicts_total`, `offline_last_sync_timestamp`

## Related
- [ADR-0009](0009-angular-signals-zoneless.md): Angular 18+ Signals + Zoneless
- [ADR-0010](0010-pnpm-turborepo.md): pnpm + Turborepo
- [Architecture - NFRs](../architecture/nfr.md)