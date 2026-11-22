import { Component, ElementRef, EventEmitter, HostListener, Input, Output, ViewChild } from '@angular/core';

export interface UiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

@Component({
  selector: 'app-ui-select',
  template: `
    <div class="select-control">
      <button #trigger class="select-trigger" type="button" role="combobox" [id]="id"
        [attr.aria-label]="label" [attr.aria-haspopup]="'listbox'" [attr.aria-expanded]="open"
        [attr.aria-controls]="listboxId" [attr.aria-activedescendant]="open ? optionId(activeIndex) : null"
        (click)="toggle()" (keydown)="handleKeydown($event)">
        <span>{{ selectedLabel }}</span><i class="select-chevron" aria-hidden="true"></i>
      </button>
      @if (open) {
        <div class="select-menu" [id]="listboxId" role="listbox" [attr.aria-label]="label">
          @for (option of options; track option.value; let index = $index) {
            <div class="select-option" role="option" [id]="optionId(index)"
              [class.select-option-active]="index === activeIndex"
              [class.select-option-selected]="option.value === value"
              [attr.aria-selected]="option.value === value" [attr.aria-disabled]="option.disabled || null"
              (mouseenter)="setActiveOption(index)" (click)="choose(option)">
              <span>{{ option.label }}</span><span class="select-option-check" aria-hidden="true">✓</span>
            </div>
          }
        </div>
      }
    </div>
  `,
  styleUrl: './ui-select.component.scss'
})
export class UiSelectComponent {
  @Input({ required: true }) id = '';
  @Input({ required: true }) label = '';
  @Input() options: UiSelectOption[] = [];
  @Input() value = '';
  @Output() valueChange = new EventEmitter<string>();
  @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>;
  open = false;
  activeIndex = 0;

  constructor(private readonly element: ElementRef<HTMLElement>) {}

  get selectedLabel(): string {
    return this.options.find(option => option.value === this.value)?.label ?? '';
  }

  get listboxId(): string {
    return `${this.id}-options`;
  }

  optionId(index: number): string {
    return `${this.id}-option-${index}`;
  }

  toggle(): void {
    if (this.open) {
      this.close();
      return;
    }
    this.open = true;
    this.activeIndex = this.enabledIndexForValue();
  }

  choose(option: UiSelectOption): void {
    if (option.disabled) return;
    this.valueChange.emit(option.value);
    this.close();
    this.trigger?.nativeElement.focus();
  }

  setActiveOption(index: number): void {
    if (!this.options[index]?.disabled) this.activeIndex = index;
  }

  handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!this.open) {
        this.open = true;
        this.activeIndex = this.enabledIndexForValue();
      } else {
        this.moveActiveOption(event.key === 'ArrowDown' ? 1 : -1);
      }
      return;
    }
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      this.activeIndex = this.findEnabledIndex(event.key === 'Home' ? 1 : -1, event.key === 'Home' ? 0 : this.options.length - 1);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!this.open) this.toggle();
      else this.choose(this.options[this.activeIndex]);
      return;
    }
    if (event.key === 'Escape' && this.open) {
      event.preventDefault();
      this.close();
    }
    if (event.key === 'Tab') this.close();
  }

  @HostListener('document:click', ['$event'])
  closeWhenClickingOutside(event: MouseEvent): void {
    if (!this.element.nativeElement.contains(event.target as Node)) this.close();
  }

  private close(): void {
    this.open = false;
  }

  private enabledIndexForValue(): number {
    const selectedIndex = this.options.findIndex(option => option.value === this.value && !option.disabled);
    return selectedIndex >= 0 ? selectedIndex : this.findEnabledIndex(1, 0);
  }

  private moveActiveOption(direction: number): void {
    const nextIndex = this.findEnabledIndex(direction, this.activeIndex + direction);
    if (nextIndex >= 0) this.activeIndex = nextIndex;
  }

  private findEnabledIndex(direction: number, startIndex: number): number {
    for (let index = startIndex; index >= 0 && index < this.options.length; index += direction) {
      if (!this.options[index].disabled) return index;
    }
    return this.activeIndex;
  }
}
