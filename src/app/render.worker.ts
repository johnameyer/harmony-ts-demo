/// <reference lib="webworker" />

import { renderMei } from './renderer/verovio';

addEventListener('message', async ({ data }) => {
  try {
    postMessage({ id: data.id, svg: await renderMei(data.mei, data.width) });
  } catch (error) {
    postMessage({ id: data.id, error: String(error) });
  }
});
