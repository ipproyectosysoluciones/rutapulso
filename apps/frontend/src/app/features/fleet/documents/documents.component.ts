import { Component, signal, computed } from "@angular/core";
import {
  LucideAngularModule,
  Truck,
  Plus,
  Search,
  Filter,
  Calendar,
  Download,
  Eye,
  Edit,
  Trash2,
  FileText,
  AlertTriangle,
  CheckCircle,
  XCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  MoreVertical,
  Truck as TruckIcon,
  Settings,
  MapPin,
  Fuel,
  Wrench,
  Shield,
  User,
  Package,
  Tag,
  Car,
  Bus,
  Bike,
  Truck as Truck2,
  File,
  FileCheck,
  FileX,
  FileQuestion,
  AlertCircle,
  Clock,
  Calendar as CalendarIcon,
  Award,
  Shield as ShieldIcon,
  Key,
} from "lucide-angular";
import { CommonModule } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { CardComponent } from "../../../shared/components/ui/card/card.component";
import { ButtonComponent } from "../../../shared/components/ui/button/button.component";
import { InputComponent } from "../../../shared/components/ui/input/input.component";

type DocumentType =
  | "registration"
  | "insurance"
  | "inspection"
  | "license"
  | "adr"
  | "tacograph"
  | "medical"
  | "other";
type DocumentStatus =
  "valid" | "expiring_soon" | "expired" | "pending" | "rejected";

interface VehicleDocument {
  id: string;
  vehicleId: string;
  vehiclePlate: string;
  type: DocumentType;
  title: string;
  documentNumber: string;
  issuingAuthority: string;
  issueDate: string;
  expiryDate: string;
  status: DocumentStatus;
  fileUrl?: string;
  notes: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

@Component({
  selector: "rtp-fleet-documents",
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
            <lucide-icon [img]="FileTextIcon" class="w-6 h-6 text-navy-950" />
          </div>
          <div>
            <h1
              class="font-display font-bold text-2xl text-navy-950 dark:text-white"
            >
              Documentos de Vehículos
            </h1>
            <p class="text-navy-600 dark:text-navy-400">
              Gestiona documentación y vencimientos
            </p>
          </div>
        </div>
        <rtp-button variant="primary" (click)="openCreateDocumentModal()">
          <lucide-icon [img]="PlusIcon" class="w-4 h-4" />
          Nuevo documento
        </rtp-button>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="FileTextIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Total documentos
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ documents().length }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-green-100 dark:bg-green-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="FileCheckIcon"
                class="w-6 h-6 text-green-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Válidos</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ validCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center"
            >
              <lucide-icon
                [img]="FileQuestionIcon"
                class="w-6 h-6 text-amber-600"
              />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">
                Por vencer (30d)
              </p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ expiringSoonCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
        <rtp-card variant="outlined" class="p-4">
          <div class="flex items-center gap-4">
            <div
              class="w-12 h-12 rounded-lg bg-red-100 dark:bg-red-900/30 flex items-center justify-center"
            >
              <lucide-icon [img]="FileXIcon" class="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p class="text-sm text-navy-500 dark:text-navy-400">Vencidos</p>
              <p
                class="font-display font-bold text-2xl text-navy-950 dark:text-white"
              >
                {{ expiredCount() }}
              </p>
            </div>
          </div>
        </rtp-card>
      </div>

      <rtp-card variant="outlined" class="mb-6">
        <div class="p-6">
          <div class="flex flex-col md:flex-row gap-4">
            <rtp-input
              placeholder="Buscar documentos..."
              [leadingIcon]="SearchIcon"
              [(ngModel)]="searchTerm"
              (ngModelChange)="filterDocuments()"
              class="flex-1"
            />
            <div class="flex flex-wrap gap-2">
              <select
                class="input"
                [(ngModel)]="statusFilter"
                (ngModelChange)="filterDocuments()"
              >
                <option value="">Todos los estados</option>
                <option value="valid">Válidos</option>
                <option value="expiring_soon">Por vencer</option>
                <option value="expired">Vencidos</option>
                <option value="pending">Pendientes</option>
                <option value="rejected">Rechazados</option>
              </select>
              <select
                class="input"
                [(ngModel)]="typeFilter"
                (ngModelChange)="filterDocuments()"
              >
                <option value="">Todos los tipos</option>
                <option value="registration">Permiso circulación</option>
                <option value="insurance">Seguro</option>
                <option value="inspection">ITV</option>
                <option value="license">Licencia transporte</option>
                <option value="adr">Certificado ADR</option>
                <option value="tacograph">Tarjeta tacógrafo</option>
                <option value="medical">Certificado médico</option>
                <option value="other">Otros</option>
              </select>
            </div>
          </div>
        </div>
      </rtp-card>

      <rtp-card variant="outlined">
        <div class="overflow-x-auto">
          <table class="table">
            <thead>
              <tr>
                <th>Documento</th>
                <th>Vehículo</th>
                <th>Tipo</th>
                <th>Número</th>
                <th>Emisor</th>
                <th>Emisión</th>
                <th>Vencimiento</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (doc of paginatedDocuments(); track doc.id) {
                <tr>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ doc.title }}
                    </p>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ doc.id }}
                    </p>
                  </td>
                  <td>
                    <p class="font-medium text-navy-900 dark:text-white">
                      {{ doc.vehiclePlate }}
                    </p>
                    <p class="text-sm text-navy-500 dark:text-navy-400">
                      {{ doc.vehicleId }}
                    </p>
                  </td>
                  <td>
                    <span class="badge" [class]="getTypeBadgeClass(doc.type)">
                      {{ getTypeLabel(doc.type) }}
                    </span>
                  </td>
                  <td class="font-mono">{{ doc.documentNumber }}</td>
                  <td>{{ doc.issuingAuthority }}</td>
                  <td class="whitespace-nowrap">
                    {{ formatDate(doc.issueDate) }}
                  </td>
                  <td
                    class="whitespace-nowrap"
                    [class.text-red-600]="isExpiringSoon(doc)"
                    [class.text-red-900]="isExpired(doc)"
                  >
                    {{ formatDate(doc.expiryDate) }}
                    @if (isExpiringSoon(doc)) {
                      <lucide-icon
                        [img]="AlertCircleIcon"
                        class="w-3 h-3 inline ml-1 text-amber-500"
                      />
                    }
                    @if (isExpired(doc)) {
                      <lucide-icon
                        [img]="AlertCircleIcon"
                        class="w-3 h-3 inline ml-1 text-red-500"
                      />
                    }
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class]="getStatusBadgeClass(doc.status)"
                    >
                      {{ getStatusLabel(doc.status) }}
                    </span>
                  </td>
                  <td>
                    <div class="flex items-center gap-1">
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="viewDocument(doc)"
                      >
                        <lucide-icon [img]="EyeIcon" class="w-4 h-4" />
                      </rtp-button>
                      <rtp-button
                        variant="ghost"
                        size="sm"
                        (click)="editDocument(doc)"
                      >
                        <lucide-icon [img]="EditIcon" class="w-4 h-4" />
                      </rtp-button>
                      @if (doc.fileUrl) {
                        <rtp-button
                          variant="ghost"
                          size="sm"
                          (click)="downloadDocument(doc)"
                        >
                          <lucide-icon [img]="DownloadIcon" class="w-4 h-4" />
                        </rtp-button>
                      }
                    </div>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td
                    colspan="9"
                    class="text-center py-8 text-navy-500 dark:text-navy-400"
                  >
                    <lucide-icon
                      [img]="FileTextIcon"
                      class="w-12 h-12 mx-auto mb-2 text-navy-300 dark:text-navy-600"
                    />
                    <p>No se encontraron documentos</p>
                    @if (searchTerm() || statusFilter() || typeFilter()) {
                      <p class="text-sm mt-1">Intenta ajustar los filtros</p>
                    }
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>

        @if (totalPages() > 1) {
          <div
            class="p-4 border-t border-navy-200 dark:border-navy-700 flex items-center justify-between"
          >
            <p class="text-sm text-navy-600 dark:text-navy-400">
              Mostrando {{ (currentPage() - 1) * pageSize + 1 }} -
              {{
                Math.min(currentPage() * pageSize, filteredDocuments().length)
              }}
              de {{ filteredDocuments().length }}
            </p>
            <div class="flex gap-2">
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="prevPage()"
                [disabled]="currentPage() === 1"
              >
                <lucide-icon [img]="ChevronLeftIcon" class="w-4 h-4" />
              </rtp-button>
              <rtp-button
                variant="ghost"
                size="sm"
                (click)="nextPage()"
                [disabled]="currentPage() === totalPages()"
              >
                <lucide-icon [img]="ChevronRightIcon" class="w-4 h-4" />
              </rtp-button>
            </div>
          </div>
        }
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
export class DocumentsComponent {
  readonly TruckIcon = Truck;
  readonly PlusIcon = Plus;
  readonly SearchIcon = Search;
  readonly FilterIcon = Filter;
  readonly CalendarIcon = Calendar;
  readonly DownloadIcon = Download;
  readonly EyeIcon = Eye;
  readonly EditIcon = Edit;
  readonly Trash2Icon = Trash2;
  readonly FileTextIcon = FileText;
  readonly AlertTriangleIcon = AlertTriangle;
  readonly CheckCircleIcon = CheckCircle;
  readonly XCircleIcon = XCircle;
  readonly RefreshIcon = RefreshCw;
  readonly ChevronLeftIcon = ChevronLeft;
  readonly ChevronRightIcon = ChevronRight;
  readonly MoreVerticalIcon = MoreVertical;
  readonly SettingsIcon = Settings;
  readonly MapPinIcon = MapPin;
  readonly FuelIcon = Fuel;
  readonly WrenchIcon = Wrench;
  readonly ShieldIcon = Shield;
  readonly UserIcon = User;
  readonly PackageIcon = Package;
  readonly TagIcon = Tag;
  readonly CarIcon = Car;
  readonly BusIcon = Bus;
  readonly BikeIcon = Bike;
  readonly Truck2Icon = Truck2;
  readonly FileIcon = File;
  readonly FileCheckIcon = FileCheck;
  readonly FileXIcon = FileX;
  readonly FileQuestionIcon = FileQuestion;
  readonly AlertCircleIcon = AlertCircle;
  readonly ClockIcon = Clock;
  readonly CalendarIcon2 = CalendarIcon;
  readonly AwardIcon = Award;
  readonly ShieldIcon2 = ShieldIcon;
  readonly KeyIcon = Key;

  searchTerm = signal("");
  statusFilter = signal<
    "valid" | "expiring_soon" | "expired" | "pending" | "rejected" | ""
  >("");
  typeFilter = signal<
    | "registration"
    | "insurance"
    | "inspection"
    | "license"
    | "adr"
    | "tacograph"
    | "medical"
    | "other"
    | ""
  >("");
  currentPage = signal(1);
  pageSize = 10;

  documents = signal<VehicleDocument[]>([
    {
      id: "DOC-001",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      type: "registration",
      title: "Permiso de Circulación",
      documentNumber: "PC-2022-123456",
      issuingAuthority: "Jefatura Tráfico Madrid",
      issueDate: "2022-03-15",
      expiryDate: "2032-03-15",
      status: "valid",
      fileUrl: "/docs/VEH-001_registration.pdf",
      notes: "Original en vehículo",
      createdBy: "ADM-001",
      createdAt: "2022-03-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "DOC-002",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      type: "insurance",
      title: "Seguro Obligatorio",
      documentNumber: "POL-2024-789012",
      issuingAuthority: "Mapfre",
      issueDate: "2024-03-15",
      expiryDate: "2025-03-15",
      status: "expiring_soon",
      fileUrl: "/docs/VEH-001_insurance.pdf",
      notes: "Renovación anual",
      createdBy: "ADM-001",
      createdAt: "2024-03-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "DOC-003",
      vehicleId: "VEH-001",
      vehiclePlate: "ABC-1234",
      type: "inspection",
      title: "ITV",
      documentNumber: "ITV-2024-345678",
      issuingAuthority: "ITV Madrid Norte",
      issueDate: "2024-09-15",
      expiryDate: "2025-09-15",
      status: "valid",
      fileUrl: "/docs/VEH-001_itv.pdf",
      notes: "Favorable",
      createdBy: "ADM-001",
      createdAt: "2024-09-15",
      updatedAt: "2024-12-10",
    },
    {
      id: "DOC-004",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      type: "registration",
      title: "Permiso de Circulación",
      documentNumber: "PC-2023-234567",
      issuingAuthority: "Jefatura Tráfico Sevilla",
      issueDate: "2023-01-20",
      expiryDate: "2033-01-20",
      status: "valid",
      notes: "",
      createdBy: "ADM-001",
      createdAt: "2023-01-20",
      updatedAt: "2024-12-12",
    },
    {
      id: "DOC-005",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      type: "insurance",
      title: "Seguro Obligatorio",
      documentNumber: "POL-2024-890123",
      issuingAuthority: "Allianz",
      issueDate: "2024-01-20",
      expiryDate: "2025-01-20",
      status: "expiring_soon",
      notes: "Incluye mercancías peligrosas",
      createdBy: "ADM-001",
      createdAt: "2024-01-20",
      updatedAt: "2024-12-12",
    },
    {
      id: "DOC-006",
      vehicleId: "VEH-002",
      vehiclePlate: "XYZ-789",
      type: "adr",
      title: "Certificado ADR",
      documentNumber: "ADR-2023-456789",
      issuingAuthority: "Dirección General Transporte",
      issueDate: "2023-08-15",
      expiryDate: "2025-08-15",
      status: "valid",
      notes: "Clase 1-9 excepto 7",
      createdBy: "ADM-001",
      createdAt: "2023-08-15",
      updatedAt: "2024-12-12",
    },
    {
      id: "DOC-007",
      vehicleId: "VEH-003",
      vehiclePlate: "FLT-005",
      type: "inspection",
      title: "ITV",
      documentNumber: "ITV-2023-567890",
      issuingAuthority: "ITV Madrid Sur",
      issueDate: "2023-12-20",
      expiryDate: "2024-12-20",
      status: "expired",
      notes: "Pendiente renovación",
      createdBy: "ADM-001",
      createdAt: "2023-12-20",
      updatedAt: "2024-12-15",
    },
    {
      id: "DOC-008",
      vehicleId: "VEH-004",
      vehiclePlate: "TRK-222",
      type: "registration",
      title: "Permiso de Circulación",
      documentNumber: "PC-2022-345678",
      issuingAuthority: "Jefatura Tráfico Barcelona",
      issueDate: "2022-09-05",
      expiryDate: "2032-09-05",
      status: "valid",
      notes: "",
      createdBy: "ADM-001",
      createdAt: "2022-09-05",
      updatedAt: "2024-12-10",
    },
  ]);

  filteredDocuments = computed(() => {
    let result = this.documents();
    const term = this.searchTerm().toLowerCase();
    const status = this.statusFilter();
    const type = this.typeFilter();

    if (term) {
      result = result.filter(
        (d: any) =>
          d.title.toLowerCase().includes(term) ||
          d.vehiclePlate.toLowerCase().includes(term) ||
          d.documentNumber.toLowerCase().includes(term) ||
          d.id.toLowerCase().includes(term),
      );
    }
    if (status) {
      result = result.filter((d: any) => d.status === status);
    }
    if (type) {
      result = result.filter((d: any) => d.type === type);
    }

    return result.sort(
      (a: any, b: any) =>
        new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime(),
    );
  });

  paginatedDocuments = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize;
    return this.filteredDocuments().slice(start, start + this.pageSize);
  });

  totalPages = computed(() =>
    Math.ceil(this.filteredDocuments().length / this.pageSize),
  );

  validCount = computed(
    () => this.documents().filter((d: any) => d.status === "valid").length,
  );
  expiringSoonCount = computed(
    () =>
      this.documents().filter((d: any) => d.status === "expiring_soon").length,
  );
  expiredCount = computed(
    () => this.documents().filter((d: any) => d.status === "expired").length,
  );

  filterDocuments() {
    this.currentPage.set(1);
  }

  prevPage() {
    if (this.currentPage() > 1) this.currentPage.update((p: number) => p - 1);
  }

  nextPage() {
    if (this.currentPage() < this.totalPages())
      this.currentPage.update((p: number) => p + 1);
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

  isExpiringSoon(doc: VehicleDocument): boolean {
    const now = new Date();
    const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    return (
      new Date(doc.expiryDate) <= in30Days && new Date(doc.expiryDate) >= now
    );
  }

  isExpired(doc: VehicleDocument): boolean {
    return new Date(doc.expiryDate) < new Date();
  }

  getTypeBadgeClass(type: string): string {
    const classes: Record<string, string> = {
      registration: "badge-info",
      insurance: "badge-success",
      inspection: "badge-warning",
      license: "badge-info",
      adr: "badge-error",
      tacograph: "badge-neutral",
      medical: "badge-success",
      other: "badge-neutral",
    };
    return classes[type] || "badge-neutral";
  }

  getTypeLabel(type: string): string {
    const labels: Record<string, string> = {
      registration: "Permiso circulación",
      insurance: "Seguro",
      inspection: "ITV",
      license: "Licencia transporte",
      adr: "ADR",
      tacograph: "Tacógrafo",
      medical: "Médico",
      other: "Otros",
    };
    return labels[type] || type;
  }

  getStatusBadgeClass(status: string): string {
    const classes: Record<string, string> = {
      valid: "badge-success",
      expiring_soon: "badge-warning",
      expired: "badge-error",
      pending: "badge-info",
      rejected: "badge-error",
    };
    return classes[status] || "badge-neutral";
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      valid: "Válido",
      expiring_soon: "Por vencer",
      expired: "Vencido",
      pending: "Pendiente",
      rejected: "Rechazado",
    };
    return labels[status] || status;
  }

  viewDocument(doc: any) {
    console.log("View document", doc);
  }

  editDocument(doc: any) {
    console.log("Edit document", doc);
  }

  downloadDocument(doc: any) {
    console.log("Download document", doc);
  }

  openCreateDocumentModal() {
    console.log("Open create document modal");
  }
}
