import { TestBed } from '@angular/core/testing';

import { SolutionRendererComponent } from './solution-renderer.component';
import { solve } from '../solver/solve';

describe('SolutionRendererComponent', () => {
  it('renders the solution as a score', () => {
    const fixture = TestBed.createComponent(SolutionRendererComponent);
    fixture.componentRef.setInput('result', solve({ key: 'C', minor: undefined, numerals: [ 'I', 'V', 'I' ], soprano: [], bass: [], canModulate: false, useProgressions: false, spacing: '', search: 'default' }));
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('svg')).toBeTruthy();
  });
});
