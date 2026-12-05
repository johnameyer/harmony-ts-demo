import { TestBed } from '@angular/core/testing';

import { SolutionRendererComponent } from './solution-renderer.component';
import { RendererService } from '../renderer/renderer.service';
import { solve } from '../solver/solve';

describe('SolutionRendererComponent', () => {
  let render: ReturnType<typeof vi.fn>;
  let resize: (width: number) => void;

  beforeEach(() => {
    vi.useFakeTimers();

    // Verovio runs in a web worker, which jsdom doesn't have
    render = vi.fn(async (mei: string, width: number) => `<svg data-width="${width}"></svg>`);
    TestBed.configureTestingModule({ providers: [{ provide: RendererService, useValue: { render }}] });

    // jsdom doesn't lay anything out, so fake the container's width and its resize notifications
    let width = 600;
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width);
    vi.stubGlobal('ResizeObserver', class {
      constructor(private callback: () => void) {
        resize = newWidth => {
          width = newWidth;
          this.callback();
        };
      }

      observe() {
        this.callback();
      }

      disconnect() {
        // nothing to clean up
      }
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  const create = async () => {
    const fixture = TestBed.createComponent(SolutionRendererComponent);
    fixture.componentRef.setInput('result', solve({ key: 'C', minor: undefined, numerals: [ 'I', 'V', 'I' ], soprano: [], bass: [], canModulate: false, useProgressions: false, spacing: '', search: 'default' }));
    fixture.detectChanges();
    await vi.runAllTimersAsync();
    return fixture;
  };

  it('renders the solution to fit its container', async () => {
    const fixture = await create();

    expect(render).toHaveBeenCalledWith(expect.stringContaining('<mei'), 600);
    expect(fixture.nativeElement.querySelector('.solution-score svg').dataset.width).toBe('600');
  });

  it('re-renders once when resized, at the final width', async () => {
    const fixture = await create();

    resize(500);
    resize(400);
    await vi.runAllTimersAsync();

    expect(render).toHaveBeenCalledTimes(2);
    expect(fixture.nativeElement.querySelector('.solution-score svg').dataset.width).toBe('400');
  });
});
