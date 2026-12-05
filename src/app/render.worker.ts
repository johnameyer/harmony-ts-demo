/// <reference lib="webworker" />

import { loadVerovio, renderMei } from './renderer/verovio';

addEventListener('message', async ({ data }) => {
  if(data.warmUp) {
    // a failure here is retried, and reported, by the next render
    loadVerovio().catch(() => undefined);
    return;
  }
  try {
    postMessage({ id: data.id, svg: await renderMei(data.mei) });
  } catch (error) {
    postMessage({ id: data.id, error: String(error) });
  }
});
