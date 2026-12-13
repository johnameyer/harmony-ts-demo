import { Component, inject, onIdle, signal } from '@angular/core';
import { form, FormField, FormRoot } from '@angular/forms/signals';
import { CompleteChord } from 'harmony-ts';

import { SolutionRendererComponent } from './solution-renderer/solution-renderer.component';
import { SolverService } from './solver/solver.service';
import { RendererService } from './renderer/renderer.service';

/** The solver parameters as entered in the form. */
interface Parameters {
  key: string;
  numerals: string;
  soprano: string;
  bass: string;
  spacing: string;
  useProgressions: boolean;
  canModulate: boolean;
  endCadence: string;
  search: string;
}

const DEFAULT_PARAMETERS: Parameters = {
  key: 'C',
  numerals: '',
  soprano: '',
  bass: '',
  spacing: '',
  useProgressions: false,
  canModulate: false,
  endCadence: '',
  search: 'default',
};

@Component({
  selector: 'harmony-ts-demo-root',
  templateUrl: './app.component.html',
  styleUrls: [ './app.component.scss' ],
  imports: [ SolutionRendererComponent, FormField, FormRoot ],
})
export class AppComponent {
  protected readonly parameters = signal({ ...DEFAULT_PARAMETERS });

  protected readonly params = form(this.parameters, { submission: { action: async () => this.solve() }});

  protected readonly samples: Partial<Parameters>[] = [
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

  /** Solutions so far, newest first. */
  protected readonly results = signal<CompleteChord[][]>([]);

  protected readonly solver = inject(SolverService);

  constructor() {
    // Load Verovio once the browser is idle, so the first solution doesn't wait on it
    const renderer = inject(RendererService);
    onIdle().then(() => renderer.warmUp());
  }

  loadSample(index: number) {
    this.parameters.set({ ...DEFAULT_PARAMETERS, ...this.samples[index] });
  }

  async solve() {
    const values = this.parameters();

    const numerals = values.numerals.split(' ');
    const soprano = values.soprano.split(' ');
    const bass = values.bass.split(' ');
    const [ key, minor ] = values.key.split('m');
    numerals[0] = numerals[0]?.length ? numerals[0] : (minor === undefined ? 'I' : 'i');

    const solution = await this.solver.solve({ ...values, numerals, soprano, bass, key, minor });
    if(solution) {
      this.results.update(results => [ solution, ...results ]);
    }
  }

  delete(index: number) {
    this.results.update(results => results.filter((_, i) => i !== index));
  }
}
