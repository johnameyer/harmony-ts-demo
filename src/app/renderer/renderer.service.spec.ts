import { TestBed } from '@angular/core/testing';

import { RendererService } from './renderer.service';

describe('RendererService', () => {
  let workers: FakeWorker[];

  // jsdom has no Worker, and Verovio couldn't run in it anyway
  class FakeWorker {
    onmessage: ((event: { data: unknown }) => void) | undefined;

    onerror: ((event: { message: string }) => void) | undefined;

    posted: { id: number, mei: string, width: number }[] = [];

    terminated = false;

    constructor() {
      workers.push(this);
    }

    postMessage(message: { id: number, mei: string, width: number }) {
      this.posted.push(message);
    }

    terminate() {
      this.terminated = true;
    }
  }

  beforeEach(() => {
    workers = [];
    vi.stubGlobal('Worker', FakeWorker);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('starts its worker when warmed up, and reuses it', async () => {
    const service = TestBed.inject(RendererService);
    service.warmUp();
    expect(workers).toHaveLength(1);

    const svg = service.render('<mei/>', 500);
    const [ request ] = workers[0].posted;
    expect(request).toEqual(expect.objectContaining({ mei: '<mei/>', width: 500 }));
    workers[0].onmessage?.({ data: { id: request.id, svg: '<svg/>' }});

    await expect(svg).resolves.toBe('<svg/>');
    expect(workers).toHaveLength(1);
  });

  it('fails waiting renders and starts a fresh worker when Verovio cannot load', async () => {
    const service = TestBed.inject(RendererService);
    const first = service.render('<mei/>', 500);
    const second = service.render('<mei/>', 500);

    workers[0].onmessage?.({ data: { id: workers[0].posted[0].id, error: 'Could not load Verovio: boom', fatal: true }});

    await expect(first).rejects.toBe('Could not load Verovio: boom');
    await expect(second).rejects.toBe('Could not load Verovio: boom');
    expect(workers[0].terminated).toBe(true);

    service.render('<mei/>', 500);
    expect(workers).toHaveLength(2);
  });

  it('does nothing when warmed up without web workers', () => {
    vi.stubGlobal('Worker', undefined);

    expect(() => TestBed.inject(RendererService).warmUp()).not.toThrow();
  });
});
