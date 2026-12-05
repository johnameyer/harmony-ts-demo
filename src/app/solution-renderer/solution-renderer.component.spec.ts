import { TestBed } from '@angular/core/testing';

import { SolutionRendererComponent } from './solution-renderer.component';
import { RendererService } from '../renderer/renderer.service';
import { solve } from '../solver/solve';

describe('SolutionRendererComponent', () => {
  it('renders the solution as a score', async () => {
    // Verovio runs in a web worker, which jsdom doesn't have
    const render = vi.fn(async (mei: string) => `<svg data-mei-length="${mei.length}"></svg>`);
    TestBed.configureTestingModule({ providers: [{ provide: RendererService, useValue: { render }}] });

    const fixture = TestBed.createComponent(SolutionRendererComponent);
    fixture.componentRef.setInput('result', solve({ key: 'C', minor: undefined, numerals: [ 'I', 'V', 'I' ], soprano: [], bass: [], canModulate: false, useProgressions: false, spacing: '', search: 'default' }));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(render).toHaveBeenCalledWith(expect.stringContaining('<mei'));
    expect(fixture.nativeElement.querySelector('.score svg')).toBeTruthy();
  });
});
