import { Component, Input } from '@angular/core';
import { AbstractControl } from '@angular/forms';

/** Says what is wrong with a form field once the user has left it. */
@Component({
  selector: 'app-field-error',
  standalone: true,
  template: `@if (field?.invalid && field?.touched) { <div class="field-error" role="alert">{{ message }}</div> }`
})
export class FieldErrorComponent {
  @Input({ required: true }) field: AbstractControl | null = null;
  @Input({ required: true }) label = '';
  /** Shown when the value has the wrong format */
  @Input() hint = '';

  get message(): string {
    const e = this.field?.errors ?? {};
    if (e['required']) return `${this.label} is required`;
    if (e['email']) return 'Enter a valid email address';
    if (e['minlength']) return `Use at least ${e['minlength'].requiredLength} characters`;
    if (e['maxlength']) return `Use at most ${e['maxlength'].requiredLength} characters`;
    if (e['min']) return `Must be ${e['min'].min} or more`;
    return this.hint || `Check the ${this.label.toLowerCase()}`;
  }
}
