import { Injectable, signal } from '@angular/core';
import { CompleteChord } from 'harmony-ts';

import { deserializeSolution, Params } from './solve';

/** Solves progressions in a web worker, so that a long search doesn't freeze the page. */
@Injectable({
  providedIn: 'root',
})
export class SolverService {

  private readonly runningState = signal(false);

  private readonly errorState = signal('');

  /** Whether a solve is in progress. */
  readonly running = this.runningState.asReadonly();

  /** Why the last solve didn't produce a solution, if it didn't. */
  readonly error = this.errorState.asReadonly();

  private worker: Worker | undefined;

  private pending: ((solution: CompleteChord[] | undefined) => void) | undefined;

  /** Solves the progression, resolving with the solution, or undefined if there isn't one or it was stopped. */
  solve(params: Params): Promise<CompleteChord[] | undefined> {
    // only one solve at a time
    this.stop();
    this.runningState.set(true);
    this.errorState.set('');
    return new Promise(resolve => {
      this.pending = resolve;
      this.getWorker().postMessage(params);
    });
  }

  /** Stops the solve in progress. The worker can't be interrupted mid-search, so it is replaced. */
  stop() {
    if(this.pending) {
      this.discardWorker();
      this.finish(undefined, '');
    }
  }

  private getWorker() {
    if(!this.worker) {
      this.worker = new Worker(new URL('../app.worker', import.meta.url), { type: 'module', name: 'solver' });
      this.worker.onmessage = ({ data }) => {
        if(data.error) {
          this.finish(undefined, 'Error: ' + data.error);
        } else if(!data.solution) {
          this.finish(undefined, 'Could not find solution');
        } else {
          this.finish(deserializeSolution(data.solution), '');
        }
      };
      // the worker couldn't load
      this.worker.onerror = event => {
        this.discardWorker();
        this.finish(undefined, 'Error: ' + (event.message || 'could not start the solver'));
      };
    }
    return this.worker;
  }

  private discardWorker() {
    this.worker?.terminate();
    this.worker = undefined;
  }

  private finish(solution: CompleteChord[] | undefined, error: string) {
    this.runningState.set(false);
    this.errorState.set(error);
    const resolve = this.pending;
    this.pending = undefined;
    resolve?.(solution);
  }
}
