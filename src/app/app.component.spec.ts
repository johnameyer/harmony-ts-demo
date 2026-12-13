import { TestBed } from '@angular/core/testing';

import { AppComponent } from './app.component';
import { SolverService } from './solver/solver.service';
import { RendererService } from './renderer/renderer.service';
import { solve } from './solver/solve';
import { solveParams } from './solver/testing';

describe('AppComponent', () => {
  let warmUp: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    // Verovio runs in a web worker, which jsdom doesn't have
    warmUp = vi.fn();
    TestBed.configureTestingModule({
      imports: [ AppComponent ],
      providers: [{ provide: RendererService, useValue: { warmUp }}],
    });
  });

  it('starts loading Verovio once the page is idle', async () => {
    vi.useFakeTimers();
    try {
      TestBed.createComponent(AppComponent);
      expect(warmUp).not.toHaveBeenCalled();

      await vi.runAllTimersAsync();
      expect(warmUp).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it('loads a sample into the form', () => {
    const app = TestBed.createComponent(AppComponent).componentInstance;
    app['parameters'].update(parameters => ({ ...parameters, soprano: 'C5' }));

    app.loadSample(1);

    // replacing what was entered, not merging with it
    expect(app['parameters']()).toEqual(expect.objectContaining({ key: 'Fm', numerals: 'i viio7 i iio6 i64 viio7/V i64 V7 i', soprano: '' }));
  });

  it('parses the parameters when solving', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const solve = vi.spyOn(TestBed.inject(SolverService), 'solve').mockResolvedValue(undefined);

    fixture.componentInstance['parameters'].update(parameters => ({ ...parameters, key: 'Bm', numerals: ' V i', soprano: 'F#5 D5' }));
    fixture.componentInstance.solve();

    expect(solve).toHaveBeenCalledWith(expect.objectContaining({ key: 'B', minor: '', numerals: [ 'i', 'V', 'i' ], soprano: [ 'F#5', 'D5' ] }));
  });

  it('lists solutions newest first, and deletes them', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const solver = TestBed.inject(SolverService);
    const first = solve(solveParams({ numerals: [ 'I', 'V', 'I' ] }));
    const second = solve(solveParams({ numerals: [ 'I', 'IV', 'I' ] }));
    vi.spyOn(solver, 'solve').mockResolvedValueOnce(first)
      .mockResolvedValueOnce(second);

    await fixture.componentInstance.solve();
    await fixture.componentInstance.solve();
    expect(fixture.componentInstance['results']()).toEqual([ second, first ]);

    fixture.componentInstance.delete(0);
    expect(fixture.componentInstance['results']()).toEqual([ first ]);
  });

  it('validates the parameters with harmony-ts', () => {
    const app = TestBed.createComponent(AppComponent).componentInstance;
    const errors = (field: 'key' | 'numerals' | 'soprano' | 'bass' | 'spacing') => app['params'][field]()
      .errors()
      .map(error => error.message);
    const enter = (values: object) => app['parameters'].update(parameters => ({ ...parameters, ...values }));

    enter({ key: 'H', numerals: 'I X', soprano: 'C5 Q', bass: 'C B', spacing: 'C5 G4' });
    expect(errors('key')).toEqual([ 'Enter a key, like C, Bb or F#m' ]);
    // numerals can only be checked once there's a key
    expect(errors('numerals')).toEqual([]);
    expect(errors('soprano')).toEqual([ '"Q" isn\'t a note, like E, F# or Bb4' ]);
    expect(errors('bass')).toEqual([]);
    expect(errors('spacing')).toEqual([ 'Spacing needs four notes with octaves, like C5 G4 E4 C4' ]);

    enter({ key: 'Bbm' });
    expect(errors('key')).toEqual([]);
    expect(errors('numerals')).toEqual([ '"X" isn\'t a roman numeral, like I, ii65 or V7/V' ]);

    enter({ numerals: 'i V65/iv iv', soprano: '', spacing: 'F5 Db5 Bb4 Bb2' });
    expect(app['params']().valid()).toBe(true);
  });
});

