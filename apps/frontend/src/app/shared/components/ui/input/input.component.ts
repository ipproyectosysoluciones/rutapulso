import {
  Component,
  input,
  model,
  output,
  signal,
  computed,
  forwardRef,
  HostBinding,
} from "@angular/core";
import { CommonModule } from "@angular/common";
import {
  ControlValueAccessor,
  NG_VALUE_ACCESSOR,
  FormsModule,
} from "@angular/forms";
import { LucideAngularModule } from "lucide-angular";
import { clsx } from "clsx";

@Component({
  selector: "rtp-input",
  standalone: true,
  imports: [CommonModule, FormsModule, LucideAngularModule],
  template: `
    <div class="w-full">
      @if (label()) {
        <label [for]="inputId()" class="label">{{ label() }}</label>
      }

      <div class="relative">
        @if (leadingIcon()) {
          <div
            class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-navy-400"
          >
            <lucide-icon
              [img]="leadingIcon()"
              class="w-5 h-5"
              aria-hidden="true"
            />
          </div>
        }

        <input
          [id]="inputId()"
          [type]="type()"
          [placeholder]="placeholder()"
          [disabled]="disabled()"
          [readonly]="readonly()"
          [required]="required()"
          [value]="value()"
          [class]="inputClasses()"
          [attr.aria-describedby]="describedBy()"
          [attr.aria-invalid]="error() ? 'true' : 'false'"
          [attr.aria-required]="required()"
          (input)="onInput($event)"
          (blur)="onBlur()"
          (focus)="onFocus()"
          (keydown.enter)="onEnter($event)"
        />

        @if (trailingIcon()) {
          <div
            class="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-navy-400"
          >
            <lucide-icon
              [img]="trailingIcon()"
              class="w-5 h-5"
              aria-hidden="true"
            />
          </div>
        }

        @if (showClear() && value() && !disabled() && !readonly()) {
          <button
            type="button"
            class="absolute inset-y-0 right-0 pr-3 flex items-center text-navy-400 hover:text-navy-600 transition-colors"
            (click)="clear()"
            aria-label="Limpiar"
          >
            <lucide-icon [img]="XIcon" class="w-5 h-5" />
          </button>
        }
      </div>

      @if (hint()) {
        <p class="mt-1.5 text-sm text-navy-500" [id]="hintId()">{{ hint() }}</p>
      }

      @if (error()) {
        <p
          class="mt-1.5 text-sm text-error-600 dark:text-error-400 flex items-center gap-1"
          [id]="errorId()"
          role="alert"
        >
          <lucide-icon [img]="AlertCircleIcon" class="w-4 h-4 flex-shrink-0" />
          {{ error() }}
        </p>
      }

      @if (counter() !== null) {
        <p class="mt-1.5 text-sm text-navy-400 text-right">
          {{ counter() }}/{{ maxLength() }}
        </p>
      }
    </div>
  `,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true,
    },
  ],
  styles: [
    `
      :host {
        display: block;
        width: 100%;
      }
    `,
  ],
})
export class InputComponent implements ControlValueAccessor {
  // Inputs
  label = input<string>("");
  placeholder = input<string>("");
  type = input<
    "text" | "email" | "password" | "number" | "tel" | "url" | "search"
  >("text");
  disabled = model(false); // model() so ControlValueAccessor.setDisabledState can write to it
  readonly = input(false);
  required = input(false);
  error = input<string | null>(null);
  hint = input<string>("");
  maxLength = input<number | null>(null);
  showClear = input(false);
  leadingIcon = input<any>(null);
  trailingIcon = input<any>(null);
  autocomplete = input<string>("off");
  inputId = input<string>(
    `input-${Math.random().toString(36).substring(2, 9)}`,
  );

  // Outputs
  valueChange = output<string>();
  blur = output<void>();
  focus = output<void>();
  enter = output<void>();

  // Internal state
  private _value = signal("");
  private _touched = false;
  private _focused = signal(false);

  // ControlValueAccessor callbacks
  private onChange = (value: string) => {};
  private onTouched = () => {};

  // Computed
  value = computed(() => this._value());

  inputClasses = computed(() => {
    const base =
      "w-full transition-all duration-fast bg-white dark:bg-navy-800 text-navy-900 dark:text-white placeholder-navy-400";
    const padding = this.leadingIcon() ? "pl-10" : "pl-3";
    const trailingPadding =
      this.trailingIcon() || this.showClear() ? "pr-10" : "pr-3";

    const stateClasses = this.error()
      ? "border-error-500 focus:ring-error-500/20 focus:border-error-500"
      : this._focused()
        ? "border-info-500 ring-2 ring-info-500/20"
        : "border-navy-300 dark:border-navy-600 hover:border-navy-400 dark:hover:border-navy-500";

    const disabledClasses =
      this.disabled() || this.readonly()
        ? "bg-navy-100 dark:bg-navy-900 text-navy-500 dark:text-navy-400 cursor-not-allowed"
        : "";

    return clsx(
      base,
      "rounded-sm border",
      "py-2.5",
      padding,
      trailingPadding,
      stateClasses,
      disabledClasses,
    );
  });

  describedBy = computed(() => {
    const ids: string[] = [];
    if (this.hint()) ids.push(this.hintId());
    if (this.error()) ids.push(this.errorId());
    return ids.length > 0 ? ids.join(" ") : undefined;
  });

  hintId = computed(() => `${this.inputId()}-hint`);
  errorId = computed(() => `${this.inputId()}-error`);

  counter = computed(() => {
    if (this.maxLength() === null) return null;
    return this._value().length;
  });

  // Event handlers
  onInput(event: Event) {
    const target = event.target as HTMLInputElement;
    this._value.set(target.value);
    this.onChange(target.value);
    this.valueChange.emit(target.value);
  }

  onBlur() {
    if (!this._touched) {
      this._touched = true;
      this.onTouched();
    }
    this._focused.set(false);
    this.blur.emit();
  }

  onFocus() {
    this._focused.set(true);
    this.focus.emit();
  }

  onEnter(event: KeyboardEvent) {
    this.enter.emit();
  }

  clear() {
    this._value.set("");
    this.onChange("");
    this.valueChange.emit("");
  }

  // ControlValueAccessor implementation
  writeValue(value: string): void {
    this._value.set(value ?? "");
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled.set(isDisabled);
  }
}
