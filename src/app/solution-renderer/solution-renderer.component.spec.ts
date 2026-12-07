import { TestBed } from '@angular/core/testing';

import { SolutionRendererComponent } from './solution-renderer.component';
import { RendererService } from '../renderer/renderer.service';
import { solve } from '../solver/solve';
import { solveParams } from '../solver/testing';
import { PlayerService } from './player.service';

describe('SolutionRendererComponent', () => {
  let render: ReturnType<typeof vi.fn>;
  let player: { load: ReturnType<typeof vi.fn>, play: ReturnType<typeof vi.fn>, releaseAll: ReturnType<typeof vi.fn> };
  let resize: (width: number) => void;

  beforeEach(() => {
    vi.useFakeTimers();

    // Verovio runs in a web worker, which jsdom doesn't have
    render = vi.fn(async (mei: string, width: number) => `<svg data-width="${width}"></svg>`);
    // and Tone.js can't play audio in it
    player = { load: vi.fn(async () => undefined), play: vi.fn(), releaseAll: vi.fn() };
    TestBed.configureTestingModule({ providers: [
      { provide: RendererService, useValue: { render }},
      { provide: PlayerService, useValue: player },
    ] });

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
    fixture.componentRef.setInput('result', solve(solveParams({ numerals: [ 'I', 'V', 'I' ] })));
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

  it('re-renders when the solution changes', async () => {
    const fixture = await create();

    fixture.componentRef.setInput('result', solve(solveParams({ numerals: [ 'I', 'IV', 'V', 'I' ] })));
    fixture.detectChanges();
    await vi.runAllTimersAsync();

    expect(render).toHaveBeenCalledTimes(2);
    expect(render.mock.calls[1][0].match(/<note /g)).toHaveLength(16);
  });

  describe('playback', () => {
    const highlighted = (fixture: { nativeElement: HTMLElement }) => fixture.nativeElement.querySelectorAll('.playing').length;

    beforeEach(() => {
      // render real-looking notes so highlighting has something to find
      render.mockImplementation(async (mei: string) => `<svg>${[ ...mei.matchAll(/xml:id="([^"]+)"/g) ].map(([ , id ]) => `<g class="note" id="${id}"></g>`).join('')}</svg>`);
    });

    it('plays and highlights each chord in turn, then stops', async () => {
      const fixture = await create();

      fixture.componentInstance.play();
      await vi.advanceTimersByTimeAsync(0);
      expect(player.play).toHaveBeenCalledTimes(1);
      expect(highlighted(fixture)).toBe(4);

      await vi.advanceTimersByTimeAsync(3000);
      expect(player.play).toHaveBeenCalledTimes(3);
      expect(highlighted(fixture)).toBe(0);
    });

    it('restarts rather than overlapping when played again', async () => {
      const fixture = await create();

      fixture.componentInstance.play();
      await vi.advanceTimersByTimeAsync(1000);
      fixture.componentInstance.play();
      await vi.advanceTimersByTimeAsync(5000);

      // two chords from the first play, then all three from the restart
      expect(player.play).toHaveBeenCalledTimes(5);
      expect(highlighted(fixture)).toBe(0);
    });

    it('keeps a playback error when the score is re-rendered', async () => {
      player.load.mockRejectedValue('offline');
      const fixture = await create();

      fixture.componentInstance.play();
      await vi.runAllTimersAsync();
      resize(400);
      await vi.runAllTimersAsync();
      fixture.detectChanges();

      expect(render).toHaveBeenCalledTimes(2);
      expect(fixture.nativeElement.textContent).toContain('Could not load sounds: offline');
    });

    it('stops when the solution is removed', async () => {
      const fixture = await create();

      fixture.componentInstance.play();
      await vi.advanceTimersByTimeAsync(0);
      fixture.destroy();
      await vi.advanceTimersByTimeAsync(5000);

      expect(player.play).toHaveBeenCalledTimes(1);
      expect(player.releaseAll).toHaveBeenCalledTimes(2);
    });
  });
});
