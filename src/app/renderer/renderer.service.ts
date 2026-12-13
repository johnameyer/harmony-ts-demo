import { Injectable } from '@angular/core';

/**
 * Renders MEI to SVG with Verovio in a long-lived web worker, so it is only loaded once
 * (unlike the solver worker, which is replaced whenever a solve is stopped).
 */
@Injectable({
  providedIn: 'root',
})
export class RendererService {

  private worker: Worker | undefined;

  private nextId = 0;

  private pending = new Map<number, { resolve: (svg: string) => void, reject: (error: string) => void }>();

  /** Starts loading Verovio ahead of the first render, which happens as soon as the worker starts. */
  warmUp() {
    if(typeof Worker !== 'undefined') {
      this.getWorker();
    }
  }

  /** Renders MEI as SVG, wrapping to fit within `width` pixels. */
  render(mei: string, width: number): Promise<string> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.getWorker().postMessage({ id, mei, width });
    });
  }

  private getWorker() {
    if(!this.worker) {
      this.worker = new Worker(new URL('./renderer.worker', import.meta.url), { type: 'module', name: 'renderer' });
      this.worker.onmessage = ({ data }) => {
        if(data.fatal) {
          this.discardWorker(data.error);
          return;
        }
        const request = this.pending.get(data.id);
        this.pending.delete(data.id);
        if(data.error) {
          request?.reject(data.error);
        } else {
          request?.resolve(data.svg);
        }
      };
      // The worker couldn't load, e.g. Verovio failed to download
      this.worker.onerror = event => this.discardWorker(event.message || 'Could not load the renderer');
    }
    return this.worker;
  }

  /** Fails everything waiting on a worker that can't render, so the next render starts a fresh one. */
  private discardWorker(reason: string) {
    this.worker?.terminate();
    this.worker = undefined;
    for(const request of this.pending.values()) {
      request.reject(reason);
    }
    this.pending.clear();
  }
}
