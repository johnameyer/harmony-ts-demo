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
      const fixture = TestBed.createComponent(AppComponent);
      await fixture.whenStable();
      expect(warmUp).not.toHaveBeenCalled();

      await vi.runAllTimersAsync();
      expect(warmUp).toHaveBeenCalledOnce();
    } finally {
      vi.useRealTimers();
    }
  });

  it('loads a sample into the form', () => {
    const app = TestBed.createComponent(AppComponent).componentInstance;

    app.selectSample({ value: '1' } as HTMLSelectElement);

    expect(app.params.getRawValue()).toEqual(expect.objectContaining({ key: 'Fm', numerals: 'i viio7 i iio6 i64 viio7/V i64 V7 i' }));
  });

  it('parses the form when submitting', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const solve = vi.spyOn(TestBed.inject(SolverService), 'solve').mockResolvedValue(undefined);

    fixture.componentInstance.params.patchValue({ key: 'Bm', numerals: ' V i', soprano: 'F#5 D5' });
    fixture.componentInstance.submit();

    expect(solve).toHaveBeenCalledWith(expect.objectContaining({ key: 'B', minor: '', numerals: [ 'i', 'V', 'i' ], soprano: [ 'F#5', 'D5' ] }));
  });

  it('lists solutions newest first, and deletes them', async () => {
    const fixture = TestBed.createComponent(AppComponent);
    const solver = TestBed.inject(SolverService);
    const first = solve(solveParams({ numerals: [ 'I', 'V', 'I' ] }));
    const second = solve(solveParams({ numerals: [ 'I', 'IV', 'I' ] }));
    vi.spyOn(solver, 'solve').mockResolvedValueOnce(first)
      .mockResolvedValueOnce(second);

    await fixture.componentInstance.submit();
    await fixture.componentInstance.submit();
    expect(fixture.componentInstance['results']()).toEqual([ second, first ]);

    fixture.componentInstance.delete(0);
    expect(fixture.componentInstance['results']()).toEqual([ first ]);
  });
});
