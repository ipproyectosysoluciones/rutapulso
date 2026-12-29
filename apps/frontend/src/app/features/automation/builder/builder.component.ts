import { Component, signal, computed, inject } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Plus,
  Search,
  MoreVertical,
  Edit,
  Trash2,
  Zap,
  Settings,
  Save,
  Play,
  X,
  ChevronLeft,
  ChevronRight,
  PanelLeft,
  PanelRight,
  Grid,
  Layers,
  Link2,
  Trash,
  Copy,
  Undo,
  Redo,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type NodeType =
  "trigger" | "action" | "condition" | "delay" | "webhook" | "notification";

interface WorkflowNode {
  id: string;
  type: NodeType;
  label: string;
  position: { x: number; y: number };
  config: Record<string, any>;
}

interface Connection {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

@Component({
  selector: "rtp-automation-builder",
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
    <div class="h-screen bg-navy-50 dark:bg-navy-950 flex flex-col">
      <!-- Top Toolbar -->
      <header
        class="bg-white dark:bg-navy-900 border-b border-navy-200 dark:border-navy-700 px-4 py-3 flex items-center justify-between"
      >
        <div class="flex items-center gap-4">
          <a routerLink="/automation" class="flex items-center gap-3">
            <div
              class="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center"
            >
              <lucide-icon [img]="TruckIcon" class="w-5 h-5 text-navy-950" />
            </div>
            <span
              class="font-display font-bold text-lg text-navy-950 dark:text-white"
              >Constructor de Flujos</span
            >
          </a>
          <rtp-input
            placeholder="Nombre del flujo..."
            [(ngModel)]="workflowName"
            class="w-64"
          />
        </div>
        <div class="flex items-center gap-2">
          <rtp-button
            variant="ghost"
            size="sm"
            (click)="undo()"
            [disabled]="!canUndo()"
            title="Deshacer (Ctrl+Z)"
          >
            <lucide-icon [img]="UndoIcon" class="w-4 h-4" />
          </rtp-button>
          <rtp-button
            variant="ghost"
            size="sm"
            (click)="redo()"
            [disabled]="!canRedo()"
            title="Rehacer (Ctrl+Y)"
          >
            <lucide-icon [img]="RedoIcon" class="w-4 h-4" />
          </rtp-button>
          <div class="w-px h-6 bg-navy-200 dark:bg-navy-700 mx-2"></div>
          <rtp-button
            variant="ghost"
            size="sm"
            (click)="zoomOut()"
            title="Alejar"
          >
            <lucide-icon [img]="ZoomOutIcon" class="w-4 h-4" />
          </rtp-button>
          <span
            class="text-sm text-navy-600 dark:text-navy-400 w-16 text-center"
            >{{ zoomLevel() }}%</span
          >
          <rtp-button
            variant="ghost"
            size="sm"
            (click)="zoomIn()"
            title="Acercar"
          >
            <lucide-icon [img]="ZoomInIcon" class="w-4 h-4" />
          </rtp-button>
          <rtp-button
            variant="ghost"
            size="sm"
            (click)="resetZoom()"
            title="Ajustar"
          >
            <lucide-icon [img]="RotateCwIcon" class="w-4 h-4" />
          </rtp-button>
          <div class="w-px h-6 bg-navy-200 dark:bg-navy-700 mx-2"></div>
          <rtp-button variant="secondary" size="sm" (click)="saveWorkflow()">
            <lucide-icon [img]="SaveIcon" class="w-4 h-4" />
            Guardar
          </rtp-button>
          <rtp-button
            variant="primary"
            size="sm"
            (click)="testWorkflow()"
            [disabled]="nodes().length === 0"
          >
            <lucide-icon [img]="PlayIcon" class="w-4 h-4" />
            Probar
          </rtp-button>
        </div>
      </header>

      <!-- Main Canvas Area -->
      <div class="flex-1 flex overflow-hidden">
        <!-- Left Sidebar - Node Palette -->
        <aside
          class="w-72 bg-white dark:bg-navy-900 border-r border-navy-200 dark:border-navy-700 flex flex-col hidden lg:flex"
        >
          <div class="p-4 border-b border-navy-200 dark:border-navy-700">
            <h3
              class="font-display font-semibold text-navy-900 dark:text-white"
            >
              Nodos
            </h3>
            <p class="text-xs text-navy-500 dark:text-navy-400 mt-1">
              Arrastra al canvas
            </p>
          </div>
          <div class="flex-1 overflow-y-auto p-4 space-y-3">
            @for (category of nodeCategories(); track category.name) {
              <div>
                <h4
                  class="text-xs font-semibold text-navy-500 dark:text-navy-400 uppercase tracking-wider mb-2 px-2"
                >
                  {{ category.name }}
                </h4>
                @for (nodeType of category.nodes; track nodeType.type) {
                  <button
                    type="button"
                    class="w-full flex items-center gap-3 p-3 rounded-lg border border-navy-200 dark:border-navy-700 bg-navy-50 dark:bg-navy-800/50 hover:bg-amber-50 dark:hover:bg-amber-900/20 hover:border-amber-200 dark:hover:border-amber-800 transition-all duration-fast text-left group"
                    (click)="addNode(nodeType)"
                    [title]="'Añadir ' + nodeType.label"
                  >
                    <div
                      class="w-10 h-10 rounded-lg flex items-center justify-center"
                      [class]="getNodeTypeColor(nodeType.type)"
                    >
                      <lucide-icon
                        [img]="nodeType.icon"
                        class="w-5 h-5 text-white"
                      />
                    </div>
                    <div class="flex-1 min-w-0">
                      <p
                        class="font-medium text-navy-900 dark:text-white truncate"
                      >
                        {{ nodeType.label }}
                      </p>
                      <p
                        class="text-xs text-navy-500 dark:text-navy-400 truncate"
                      >
                        {{ nodeType.description }}
                      </p>
                    </div>
                  </button>
                }
              </div>
            }
          </div>
        </aside>

        <!-- Canvas -->
        <main
          class="flex-1 relative overflow-hidden"
          (click)="closeNodePanel()"
        >
          <div
            class="absolute inset-0"
            [style.transform]="
              'translate(' +
              panX() +
              'px, ' +
              panY() +
              'px) scale(' +
              zoomLevel() / 100 +
              ')'
            "
          >
            <!-- Grid Background -->
            <!-- Connections (SVG lines would go here) -->
            <svg
              class="absolute inset-0 pointer-events-none"
              [attr.viewBox]="'0 0 ' + canvasWidth + ' ' + canvasHeight"
            >
              @for (conn of connections(); track conn.id) {
                [attr.d]="getConnectionPath(conn)" stroke="#94A3B8"
                stroke-width="2" fill="none" stroke-dasharray="5,5"
                class="dark:stroke-navy-500"
                [attr.marker-end]="'url(#arrowhead)'" />
              }
              <defs>
                <marker
                  id="arrowhead"
                  markerWidth="10"
                  markerHeight="7"
                  refX="9"
                  refY="3.5"
                  orient="auto"
                >
                  <polygon
                    points="0 0, 10 3.5, 0 7"
                    fill="#94A3B8"
                    class="dark:fill-navy-500"
                  />
                </marker>
              </defs>
            </svg>

            <!-- Nodes -->
            @for (node of nodes(); track node.id) {
              <div
                class="absolute workflow-node"
                [style.left.px]="node.position.x"
                [style.top.px]="node.position.y"
                [style.z-index]="selectedNode()?.id === node.id ? 100 : 10"
                [class.selected]="selectedNode()?.id === node.id"
                (click)="selectNode(node)"
                (mousedown)="startDrag(node, $event)"
              >
                <div class="node-header" [class]="getNodeTypeColor(node.type)">
                  <lucide-icon
                    [img]="getNodeTypeIcon(node.type)"
                    class="w-5 h-5"
                  />
                  <span class="font-medium">{{ node.label }}</span>
                  <button
                    class="ml-auto p-1 hover:bg-white/20 rounded"
                    (click)="deleteNode(node); $event.stopPropagation()"
                    aria-label="Eliminar nodo"
                  >
                    <lucide-icon [img]="TrashIcon" class="w-4 h-4" />
                  </button>
                </div>
                <div class="node-body p-3">
                  <div class="space-y-2">
                    @for (handle of getNodeHandles(node); track handle.id) {
                      <div
                        class="flex items-center gap-2"
                        [class.justify-end]="handle.position === 'right'"
                      >
                        @if (handle.position === "left") {
                          <div
                            class="w-3 h-3 rounded-full border-2 border-amber-500 bg-white dark:bg-navy-800 connection-handle"
                            [attr.data-handle-id]="handle.id"
                          ></div>
                        }
                        <span
                          class="text-xs text-navy-600 dark:text-navy-400"
                          >{{ handle.label }}</span
                        >
                        @if (handle.position === "right") {
                          <div
                            class="w-3 h-3 rounded-full border-2 border-amber-500 bg-white dark:bg-navy-800 connection-handle"
                            [attr.data-handle-id]="handle.id"
                          ></div>
                        }
                      </div>
                    }
                  </div>
                </div>
              </div>
            }

            <!-- Connection preview line -->
            @if (connectingSource()) {
              <svg
                class="absolute inset-0 pointer-events-none"
                [attr.viewBox]="'0 0 ' + canvasWidth + ' ' + canvasHeight"
              >
                <path
                  [attr.d]="getPreviewPath()"
                  stroke="#F59E0B"
                  stroke-width="2"
                  fill="none"
                  stroke-dasharray="5,5"
                  stroke-linecap="round"
                />
              </svg>
            }
          </div>

          <!-- Mini-map placeholder -->
          <div
            class="absolute bottom-4 right-4 w-48 h-32 bg-white dark:bg-navy-800 border border-navy-200 dark:border-navy-700 rounded-lg shadow-lg p-2 hidden lg:block"
          >
            <div
              class="w-full h-full bg-navy-50 dark:bg-navy-900 rounded border border-navy-200 dark:border-navy-700 relative overflow-hidden"
            >
              @for (node of nodes(); track node.id) {
                <div
                  class="absolute w-2 h-2 rounded"
                  [style.background-color]="getNodeTypeColorHex(node.type)"
                  [style.left.%]="(node.position.x / canvasWidth) * 100"
                  [style.top.%]="(node.position.y / canvasHeight) * 100"
                ></div>
              }
              <div
                class="absolute w-8 h-6 border-2 border-amber-500"
                [style.left.%]="(panX() / canvasWidth) * 100"
                [style.top.%]="(panY() / canvasHeight) * 100"
              ></div>
            </div>
          </div>
        </main>

        <!-- Right Sidebar - Node Config -->
        <aside
          class="w-80 bg-white dark:bg-navy-900 border-l border-navy-200 dark:border-navy-700 flex flex-col hidden xl:flex"
          [class.translate-x-full]="!selectedNode()"
        >
          <div
            class="p-4 border-b border-navy-200 dark:border-navy-700 flex items-center justify-between"
          >
            <h3
              class="font-display font-semibold text-navy-900 dark:text-white"
            >
              Configuración
            </h3>
            <button class="btn btn-ghost btn-sm" (click)="closeNodePanel()">
              <lucide-icon [img]="XIcon" class="w-4 h-4" />
            </button>
          </div>
          @if (selectedNode()) {
            <div class="flex-1 overflow-y-auto p-4 space-y-4">
              <div>
                <label class="label">ID del nodo</label>
                <code
                  class="text-xs text-navy-500 dark:text-navy-400 bg-navy-100 dark:bg-navy-800 px-2 py-1 rounded font-mono"
                  >{{ selectedNode()!.id }}</code
                >
              </div>
              <div>
                <label class="label">Tipo</label>
                <span
                  class="badge"
                  [class]="getNodeTypeColor(selectedNode()!.type)"
                  >{{ getNodeTypeLabel(selectedNode()!.type) }}</span
                >
              </div>
              <div>
                <label class="label">Etiqueta</label>
                <input
                  type="text"
                  [(ngModel)]="selectedNode()!.label"
                  class="input"
                  placeholder="Etiqueta del nodo"
                />
              </div>
              <div class="pt-4 border-t border-navy-200 dark:border-navy-700">
                <h4 class="font-medium text-navy-900 dark:text-white mb-3">
                  Configuración
                </h4>
                @if (selectedNode()!.type === "trigger") {
                  <div class="space-y-3">
                    <label class="label">Tipo de trigger</label>
                    <select
                      [(ngModel)]="selectedNode()!.config.triggerType"
                      class="input"
                    >
                      <option value="scheduled">Programado</option>
                      <option value="event">Por evento</option>
                      <option value="manual">Manual</option>
                      <option value="webhook">Webhook</option>
                    </select>
                    @if (selectedNode()!.config.triggerType === "scheduled") {
                      <label class="label">Cron expression</label>
                      <input
                        type="text"
                        [(ngModel)]="selectedNode()!.config.cron"
                        class="input font-mono text-sm"
                        placeholder="0 6 * * 1"
                      />
                    }
                  </div>
                } @else if (selectedNode()!.type === "action") {
                  <div class="space-y-3">
                    <label class="label">Acción</label>
                    <select
                      [(ngModel)]="selectedNode()!.config.actionType"
                      class="input"
                    >
                      <option value="create_work_order">
                        Crear orden de trabajo
                      </option>
                      <option value="send_notification">
                        Enviar notificación
                      </option>
                      <option value="update_field">Actualizar campo</option>
                      <option value="http_request">Petición HTTP</option>
                      <option value="run_script">Ejecutar script</option>
                    </select>
                  </div>
                } @else if (selectedNode()!.type === "condition") {
                  <div class="space-y-3">
                    <label class="label">Condición</label>
                    <textarea
                      [(ngModel)]="selectedNode()!.config.expression"
                      class="input font-mono text-sm"
                      rows="3"
                      placeholder="vehicle.odometer > 50000"
                    ></textarea>
                  </div>
                } @else if (selectedNode()!.type === "delay") {
                  <div class="space-y-3">
                    <label class="label">Retraso (segundos)</label>
                    <input
                      type="number"
                      [(ngModel)]="selectedNode()!.config.seconds"
                      class="input"
                      min="1"
                    />
                  </div>
                }
              </div>
            </div>
          } @else {
            <div
              class="flex-1 flex items-center justify-center text-navy-500 dark:text-navy-400"
            >
              <p class="text-center">Selecciona un nodo para configurarlo</p>
            </div>
          }
        </aside>
      </div>
    </div>
  `,
  styles: [
    `
      :host {
        display: block;
        height: 100vh;
      }
      .workflow-node {
        min-width: 200px;
        max-width: 280px;
        background: white;
        dark: bg-navy-800;
        border: 1px solid #e2e8f0;
        dark: border-navy-700;
        border-radius: 8px;
        box-shadow:
          0 4px 6px -1px rgba(0, 0, 0, 0.1),
          0 2px 4px -1px rgba(0, 0, 0, 0.06);
        dark: shadow-lg;
        transition:
          box-shadow 0.2s,
          transform 0.1s;
      }
      .workflow-node:hover {
        box-shadow:
          0 10px 15px -3px rgba(0, 0, 0, 0.1),
          0 4px 6px -2px rgba(0, 0, 0, 0.05);
      }
      .workflow-node.selected {
        border-color: #f59e0b;
        box-shadow:
          0 0 0 2px #f59e0b,
          0 10px 15px -3px rgba(0, 0, 0, 0.1);
      }
      .node-header {
        padding: 12px;
        color: white;
        border-radius: 7px 7px 0 0;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .node-body {
        background: #f8fafc;
        dark: bg-navy-900;
        border-radius: 0 0 7px 7px;
      }
      .connection-handle {
        cursor: crosshair;
        transition:
          transform 0.1s,
          background-color 0.1s;
      }
      .connection-handle:hover {
        transform: scale(1.5);
        background-color: #f59e0b;
      }
      .bg-trigger {
        background-color: #3b82f6;
      }
      .bg-action {
        background-color: #10b981;
      }
      .bg-condition {
        background-color: #f59e0b;
      }
      .bg-delay {
        background-color: #8b5cf6;
      }
      .bg-webhook {
        background-color: #ec4899;
      }
      .bg-notification {
        background-color: #06b6d4;
      }
    `,
  ],
})
export class BuilderComponent {
  readonly TruckIcon = Truck;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly MoreVerticalIcon = MoreVertical;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;
  readonly ZapIcon = Zap;
  readonly SettingsIcon = Settings;
  readonly SaveIcon = Save;
  readonly PlayIcon = Play;
  readonly XIcon = X;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly PanelLeftIcon = PanelLeft;
  readonly PanelRightIcon = PanelRight;
  readonly GridIcon = Grid;
  readonly LayersIcon = Layers;
  readonly Link2Icon = Link2;
  readonly TrashIcon = Trash;
  readonly CopyIcon = Copy;
  readonly UndoIcon = Undo;
  readonly RedoIcon = Redo;
  readonly ZoomInIcon = ZoomIn;
  readonly ZoomOutIcon = ZoomOut;
  readonly RotateCwIcon = RotateCw;
  readonly DownloadIcon = Download;
  readonly UploadIcon = Upload;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;

  workflowName = signal("Nuevo flujo");
  zoomLevel = signal(100);
  panX = signal(0);
  panY = signal(0);
  selectedNode = signal<WorkflowNode | null>(null);
  connectingSource = signal<{ nodeId: string; handleId: string } | null>(null);
  canvasWidth = 4000;
  canvasHeight = 3000;

  history = signal<WorkflowNode[][]>([]);
  historyIndex = signal(-1);

  nodes = signal<WorkflowNode[]>([
    {
      id: "node-1",
      type: "trigger",
      label: "Cada lunes 6:00",
      position: { x: 200, y: 200 },
      config: { triggerType: "scheduled", cron: "0 6 * * 1" },
    },
    {
      id: "node-2",
      type: "action",
      label: "Crear OT mantenimiento",
      position: { x: 500, y: 200 },
      config: { actionType: "create_work_order" },
    },
    {
      id: "node-3",
      type: "condition",
      label: "¿Kilometraje > 50k?",
      position: { x: 500, y: 400 },
      config: { expression: "vehicle.odometer > 50000" },
    },
    {
      id: "node-4",
      type: "action",
      label: "Notificar a gestor",
      position: { x: 800, y: 200 },
      config: { actionType: "send_notification" },
    },
    {
      id: "node-5",
      type: "delay",
      label: "Esperar 1 hora",
      position: { x: 800, y: 400 },
      config: { seconds: 3600 },
    },
  ]);

  connections = signal<Connection[]>([
    { id: "conn-1", source: "node-1", target: "node-2" },
    { id: "conn-2", source: "node-2", target: "node-3" },
    { id: "conn-3", source: "node-3", target: "node-4", sourceHandle: "true" },
    { id: "conn-4", source: "node-3", target: "node-5", sourceHandle: "false" },
  ]);

  // Grid pattern for canvas background
  gridPattern = computed(() => {
    const svg = `<svg width="60" height="60" viewBox="0 0 60 60" xmlns="http://www.w3.org/2000/svg"><g fill="none" fill-rule="evenodd"><g fill="#94A3B8" fill-opacity="0.1"><path d="M60 30H0M30 60V0"/></g></g></svg>`;
    return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  });

  nodeCategories = computed(() => [
    {
      name: "Triggers",
      nodes: [
        {
          type: "trigger" as NodeType,
          label: "Programado",
          desc: "Ejecuta en intervalos regulares (cron)",
          icon: Zap,
          description: "Trigger programado",
        },
        {
          type: "trigger" as NodeType,
          label: "Por evento",
          desc: "Reacciona a eventos del sistema",
          icon: Zap,
          description: "Trigger por evento",
        },
        {
          type: "trigger" as NodeType,
          label: "Webhook",
          desc: "Recibe peticiones HTTP externas",
          icon: Link2,
          description: "Trigger webhook",
        },
        {
          type: "trigger" as NodeType,
          label: "Manual",
          desc: "Ejecución bajo demanda",
          icon: Play,
          description: "Trigger manual",
        },
      ],
    },
    {
      name: "Acciones",
      nodes: [
        {
          type: "action" as NodeType,
          label: "Crear OT",
          desc: "Genera orden de trabajo",
          icon: Zap,
          description: "Acción crear OT",
        },
        {
          type: "action" as NodeType,
          label: "Notificación",
          desc: "Envía email/push/SMS",
          icon: Zap,
          description: "Acción notificar",
        },
        {
          type: "action" as NodeType,
          label: "Actualizar campo",
          desc: "Modifica valor en BD",
          icon: Zap,
          description: "Acción actualizar",
        },
        {
          type: "action" as NodeType,
          label: "Petición HTTP",
          desc: "Llama API externa",
          icon: Link2,
          description: "Acción HTTP",
        },
        {
          type: "action" as NodeType,
          label: "Ejecutar script",
          desc: "Código personalizado",
          icon: Settings,
          description: "Acción script",
        },
      ],
    },
    {
      name: "Lógica",
      nodes: [
        {
          type: "condition" as NodeType,
          label: "Condición",
          desc: "Rama SI/NO",
          icon: Zap,
          description: "Nodo condición",
        },
        {
          type: "delay" as NodeType,
          label: "Retraso",
          desc: "Pausa la ejecución",
          icon: ChevronRight,
          description: "Nodo retraso",
        },
      ],
    },
  ]);

  canUndo = computed(() => this.historyIndex() > 0);
  canRedo = computed(() => this.historyIndex() < this.history().length - 1);

  undo() {
    if (this.canUndo()) {
      this.historyIndex.update((i) => i - 1);
      this.nodes.set(
        JSON.parse(JSON.stringify(this.history()[this.historyIndex()])),
      );
    }
  }

  redo() {
    if (this.canRedo()) {
      this.historyIndex.update((i) => i + 1);
      this.nodes.set(
        JSON.parse(JSON.stringify(this.history()[this.historyIndex()])),
      );
    }
  }

  saveToHistory() {
    const current = JSON.parse(JSON.stringify(this.nodes()));
    this.history.update((h) => [
      ...h.slice(0, this.historyIndex() + 1),
      current,
    ]);
    this.historyIndex.update((i) => i + 1);
    if (this.history().length > 50) {
      this.history.update((h) => h.slice(-50));
      this.historyIndex.update((i) => Math.min(i, 49));
    }
  }

  zoomIn() {
    this.zoomLevel.update((z) => Math.min(z + 25, 200));
  }

  zoomOut() {
    this.zoomLevel.update((z) => Math.max(z - 25, 25));
  }

  resetZoom() {
    this.zoomLevel.set(100);
    this.panX.set(0);
    this.panY.set(0);
  }

  selectNode(node: WorkflowNode) {
    this.selectedNode.set(node);
    this.connectingSource.set(null);
  }

  closeNodePanel() {
    this.selectedNode.set(null);
    this.connectingSource.set(null);
  }

  addNode(nodeType: any) {
    const newNode: WorkflowNode = {
      id: `node-${Date.now()}`,
      type: nodeType.type,
      label: nodeType.label,
      position: { x: 200 + Math.random() * 400, y: 200 + Math.random() * 300 },
      config: this.getDefaultConfig(nodeType.type),
    };
    this.saveToHistory();
    this.nodes.update((n) => [...n, newNode]);
    this.selectNode(newNode);
  }

  getDefaultConfig(type: NodeType): Record<string, any> {
    const defaults: Record<NodeType, Record<string, any>> = {
      trigger: { triggerType: "scheduled", cron: "0 6 * * 1" },
      action: { actionType: "create_work_order" },
      condition: { expression: "" },
      delay: { seconds: 60 },
      webhook: { path: "/webhook", method: "POST" },
      notification: { channel: "email", template: "" },
    };
    return defaults[type] || {};
  }

  getNodeTypeIcon(type: NodeType) {
    const icons: Record<NodeType, any> = {
      trigger: this.ZapIcon,
      action: this.ZapIcon,
      condition: this.ZapIcon,
      delay: this.ChevronRightIcon,
      webhook: this.Link2Icon,
      notification: this.ZapIcon,
    };
    return icons[type] || this.ZapIcon;
  }

  getNodeTypeLabel(type: NodeType): string {
    const labels: Record<NodeType, string> = {
      trigger: "Trigger",
      action: "Acción",
      condition: "Condición",
      delay: "Retraso",
      webhook: "Webhook",
      notification: "Notificación",
    };
    return labels[type];
  }

  getNodeTypeColor(type: NodeType): string {
    const colors: Record<NodeType, string> = {
      trigger: "bg-trigger",
      action: "bg-action",
      condition: "bg-condition",
      delay: "bg-delay",
      webhook: "bg-webhook",
      notification: "bg-notification",
    };
    return colors[type] || "bg-trigger";
  }

  getNodeTypeColorHex(type: NodeType): string {
    const colors: Record<NodeType, string> = {
      trigger: "#3B82F6",
      action: "#10B981",
      condition: "#F59E0B",
      delay: "#8B5CF6",
      webhook: "#EC4899",
      notification: "#06B6D4",
    };
    return colors[type] || "#3B82F6";
  }

  getNodeHandles(node: WorkflowNode) {
    const handles = [];
    if (node.type !== "trigger") {
      handles.push({ id: "input", label: "Entrada", position: "left" });
    }
    if (
      node.type !== "action" ||
      node.config.actionType !== "send_notification"
    ) {
      handles.push({ id: "output", label: "Salida", position: "right" });
    }
    if (node.type === "condition") {
      handles.push({ id: "true", label: "Verdadero", position: "right" });
      handles.push({ id: "false", label: "Falso", position: "right" });
    }
    return handles;
  }

  startDrag(node: WorkflowNode, event: MouseEvent) {
    event.stopPropagation();
    const startX = event.clientX;
    const startY = event.clientY;
    const startNodeX = node.position.x;
    const startNodeY = node.position.y;

    const onMouseMove = (e: MouseEvent) => {
      const dx = (e.clientX - startX) / (this.zoomLevel() / 100);
      const dy = (e.clientY - startY) / (this.zoomLevel() / 100);
      this.nodes.update((nodes) =>
        nodes.map((n) =>
          n.id === node.id
            ? { ...n, position: { x: startNodeX + dx, y: startNodeY + dy } }
            : n,
        ),
      );
    };

    const onMouseUp = () => {
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      this.saveToHistory();
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
  }

  deleteNode(node: WorkflowNode) {
    this.saveToHistory();
    this.nodes.update((n) => n.filter((n) => n.id !== node.id));
    this.connections.update((c) =>
      c.filter((c) => c.source !== node.id && c.target !== node.id),
    );
    if (this.selectedNode()?.id === node.id) {
      this.selectedNode.set(null);
    }
  }

  getConnectionPath(conn: Connection): string {
    const sourceNode = this.nodes().find((n) => n.id === conn.source);
    const targetNode = this.nodes().find((n) => n.id === conn.target);
    if (!sourceNode || !targetNode) return "";

    const sx = sourceNode.position.x + 200;
    const sy = sourceNode.position.y + 40;
    const tx = targetNode.position.x;
    const ty = targetNode.position.y + 40;

    const midX = (sx + tx) / 2;
    return `M ${sx} ${sy} C ${midX} ${sy}, ${midX} ${ty}, ${tx} ${ty}`;
  }

  getPreviewPath(): string {
    if (!this.connectingSource()) return "";
    return "";
  }

  saveWorkflow() {
    this.saveToHistory();
    console.log("Save workflow", {
      name: this.workflowName(),
      nodes: this.nodes(),
      connections: this.connections(),
    });
  }

  testWorkflow() {
    console.log("Test workflow", this.nodes());
  }
}
