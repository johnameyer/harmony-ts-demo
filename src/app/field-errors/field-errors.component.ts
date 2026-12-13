import { Component, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';

/** A form field's validation errors, once the field has been touched (left, or the form submitted). */
@Component({
  selector: 'harmony-ts-demo-field-errors',
  template: `
    @if (field()().touched()) {
      @for (error of field()().errors(); track $index) {
        <p class="error" role="alert">{{ error.message }}</p>
      }
    }
  `,
  styles: `
    .error {
      color: #b00020;
      font-size: 10pt;
      margin: 0;
    }
  `,
})
export class FieldErrorsComponent {
  readonly field = input.required<FieldTree<string>>();
}
