import { Component, ChangeDetectionStrategy, inject, onIdle } from '@angular/core';
import { SolutionRendererComponent } from './solution-renderer/solution-renderer.component';
import { FormGroup, FormControl, ReactiveFormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { SolverService } from './solver/solver.service';
import { RendererService } from './renderer/renderer.service';
import { AsyncPipe } from '@angular/common';
import { CompleteChord } from 'harmony-ts';

@Component({
  selector: 'harmony-ts-demo-root',
  templateUrl: './app.component.html',
  styleUrls: [ './app.component.scss' ],
  // eslint-disable-next-line @angular-eslint/prefer-on-push-component-change-detection -- results arrive from a worker callback; needs signals before OnPush
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [ SolutionRendererComponent, ReactiveFormsModule, AsyncPipe ],
})
export class AppComponent {
  params = new FormGroup({
    key: new FormControl('C', { nonNullable: true }),
    numerals: new FormControl('', { nonNullable: true }),
    soprano: new FormControl('', { nonNullable: true }),
    bass: new FormControl('', { nonNullable: true }),
    spacing: new FormControl('', { nonNullable: true }),
    useProgressions: new FormControl(false, { nonNullable: true }),
    canModulate: new FormControl(false, { nonNullable: true }),
    endCadence: new FormControl('', { nonNullable: true }),
    search: new FormControl('default', { nonNullable: true }),
  });
  
  samples: (typeof this.params['value'])[] = [
    { key: 'D', numerals: 'I vi I6 viio65/ii ii ii65 I64 V7 I' }, 
    { key: 'Fm', numerals: 'i viio7 i iio6 i64 viio7/V i64 V7 i' },
    { key: 'Bbm', numerals: 'i ii042 V65 i iv6 V IV6 V65 i' },
    { key: 'Db', numerals: 'I IV65 viio iii65 vi ii65 I64 V I' },
    { key: 'Dm', numerals: 'i iv43 VII7 III43 VI7 ii043 V7 VI viio7/V i64 V7 i' },
    { key: 'C#', numerals: 'I IV6 V6 I iii IV V42 I6 V7/ii ii V I' },
    { key: 'G', numerals: 'I IV I6 viio6 I ii6 I64 V V42 I6 vi ii65 V V65/V V V', spacing: 'G4 D4 B3 G2' },
    { key: 'Bm', numerals: 'i viio65 i6 iv i ii042 V6 i i6 V65/iv iv V65/V i64 V7 i' },
    { key: 'Dm', numerals: 'i iv65 VII III65 VI ii065 i64 V' }, // sequence
    { key: 'C#m', numerals: 'i v6 VI III6 iv viio7/V i64 V' }, // sequence
  ];
  
  selectSample(element: HTMLSelectElement) {
    this.params.reset();
    this.params.patchValue(this.samples[element.value]);

    return false;
  }
  
  protected noWebworker = typeof Worker === 'undefined';

  results: CompleteChord[][] = [];

  protected solver = inject(SolverService);

  constructor() {
    this.solver.getResults().pipe(takeUntilDestroyed())
      .forEach(result => this.results = [ result, ...this.results ]);

    // Load Verovio once the browser is idle, so the first solution doesn't wait on it
    const renderer = inject(RendererService);
    onIdle().then(() => renderer.warmUp());
  }

  submit() {
    const values = this.params.getRawValue();
    
    const numerals = values.numerals.split(' ');
    const soprano = values.soprano.split(' ');
    const bass = values.bass.split(' ');
    const [ key, minor ] = values.key.split('m');
    numerals[0] = numerals[0]?.length ? numerals[0] : (minor === undefined ? 'I' : 'i');
    
    this.solver.solve({ ...values, numerals, soprano, bass, key, minor });
    
    return false;
  }
  
  stop() {
    this.solver.stop();
    return false;
  }

  delete(index: number) {
    this.results.splice(index, 1);
  }
}
