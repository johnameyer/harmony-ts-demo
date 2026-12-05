import { TestBed } from '@angular/core/testing';

import { AppComponent } from './app.component';
import { SolverService } from './solver/solver.service';

describe('AppComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ AppComponent ],
    });
  });

  it('loads a sample into the form', () => {
    const app = TestBed.createComponent(AppComponent).componentInstance;

    app.selectSample({ value: '1' } as HTMLSelectElement);

    expect(app.params.getRawValue()).toEqual(expect.objectContaining({ key: 'Fm', numerals: 'i viio7 i iio6 i64 viio7/V i64 V7 i' }));
  });

  it('parses the form when submitting', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const solve = vi.spyOn(TestBed.inject(SolverService), 'solve').mockImplementation(() => undefined);

    fixture.componentInstance.params.patchValue({ key: 'Bm', numerals: ' V i', soprano: 'F#5 D5' });
    fixture.componentInstance.submit();

    expect(solve).toHaveBeenCalledWith(expect.objectContaining({ key: 'B', minor: '', numerals: [ 'i', 'V', 'i' ], soprano: [ 'F#5', 'D5' ] }));
  });
});
