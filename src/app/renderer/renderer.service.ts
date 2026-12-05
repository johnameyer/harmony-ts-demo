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

  /** Starts loading Verovio ahead of the first render. */
  warmUp() {
    this.getWorker().postMessage({ warmUp: true });
  }

  render(mei: string): Promise<string> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.getWorker().postMessage({ id, mei });
    });
  }

  private getWorker() {
    if(!this.worker) {
      this.worker = new Worker(new URL('../render.worker', import.meta.url), { type: 'module' });
      this.worker.onmessage = ({ data }) => {
        const request = this.pending.get(data.id);
        this.pending.delete(data.id);
        if(data.error) {
          request?.reject(data.error);
        } else {
          request?.resolve(data.svg);
        }
      };
    }
    return this.worker;
  }
}
