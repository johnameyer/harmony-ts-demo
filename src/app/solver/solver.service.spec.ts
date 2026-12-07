import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';

import { SolverService } from './solver.service';
import { solveParams } from './testing';

describe('SolverService', () => {
  let service: SolverService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SolverService);
  });

  it('solves on the main thread when web workers are unavailable', async () => {
    // jsdom has no Worker, so this exercises the fallback path
    const result = firstValueFrom(service.getResults());
    service.solve(solveParams({ numerals: [ 'I', 'V', 'I' ] }));

    expect((await result).map(chord => chord.romanNumeral.name)).toEqual([ 'I', 'V', 'I' ]);
    expect(await firstValueFrom(service.isRunning())).toBe(false);
  });
});
