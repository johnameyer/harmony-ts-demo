import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { SolverService } from './solver.service';

describe('SolverService', () => {
  let service: SolverService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SolverService);
  });

  it('solves on the main thread when web workers are unavailable', async () => {
    // jsdom has no Worker, so this exercises the fallback path
    const result = firstValueFrom(service.getResults());
    service.solve({ key: 'C', minor: undefined, numerals: [ 'I', 'V', 'I' ], soprano: [ '' ], bass: [ '' ], canModulate: false, useProgressions: false, spacing: '', search: 'default' });

    expect((await result).map(chord => chord.romanNumeral.name)).toEqual([ 'I', 'V', 'I' ]);
    expect(await firstValueFrom(service.isRunning())).toBe(false);
  });
});
