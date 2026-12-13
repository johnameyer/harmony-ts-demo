import { TestBed } from '@angular/core/testing';

import { SolverService } from './solver.service';
import { serializeSolution, solve } from './solve';
import { solveParams } from './testing';

describe('SolverService', () => {
  let workers: FakeWorker[];
  let service: SolverService;

  // jsdom has no Worker
  class FakeWorker {
    onmessage: ((event: { data: unknown }) => void) | undefined;

    onerror: ((event: { message: string }) => void) | undefined;

    posted: unknown[] = [];

    terminated = false;

    constructor() {
      workers.push(this);
    }

    postMessage(message: unknown) {
      this.posted.push(message);
    }

    terminate() {
      this.terminated = true;
    }

    reply(data: unknown) {
      this.onmessage?.({ data });
    }
  }

  beforeEach(() => {
    workers = [];
    vi.stubGlobal('Worker', FakeWorker);
    service = TestBed.inject(SolverService);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('solves in a worker, and is running until it replies', async () => {
    const params = solveParams({ numerals: [ 'I', 'V', 'I' ] });
    const solution = service.solve(params);

    expect(service.running()).toBe(true);
    expect(workers[0].posted).toEqual([ params ]);

    workers[0].reply({ solution: serializeSolution(solve(params)) });

    expect((await solution)?.map(chord => chord.romanNumeral.name)).toEqual([ 'I', 'V', 'I' ]);
    expect(service.running()).toBe(false);
    expect(service.error()).toBe('');
  });

  it('reuses its worker for the next solve', async () => {
    const first = service.solve(solveParams());
    workers[0].reply({ solution: [] });
    await first;

    service.solve(solveParams());
    expect(workers).toHaveLength(1);
  });

  it('reports when there is no solution, or solving failed', async () => {
    const none = service.solve(solveParams());
    workers[0].reply({ solution: undefined });
    expect(await none).toBeUndefined();
    expect(service.error()).toBe('Could not find solution');

    const failed = service.solve(solveParams());
    workers[0].reply({ error: 'Invalid roman numeral' });
    expect(await failed).toBeUndefined();
    expect(service.error()).toBe('Error: Invalid roman numeral');
  });

  it('stops by replacing the worker', async () => {
    const solution = service.solve(solveParams());
    service.stop();

    expect(await solution).toBeUndefined();
    expect(workers[0].terminated).toBe(true);
    expect(service.running()).toBe(false);
    expect(service.error()).toBe('');

    service.solve(solveParams());
    expect(workers).toHaveLength(2);
  });
});
