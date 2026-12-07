/// <reference lib="webworker" />

import createVerovioModule from 'verovio/wasm';
import { VerovioToolkit } from 'verovio/esm';

const SCALE = 55;

// The worker is only created when rendering is needed (or the page is idle), so Verovio's ~7MB of wasm starts loading with it
const toolkit = createVerovioModule().then(module => {
  const tk = new VerovioToolkit(module);
  tk.setOptions({
    breaks: 'auto',
    // a single page as tall as needed, so every system is in one SVG
    pageHeight: 60000,
    adjustPageHeight: true,
    adjustPageWidth: true,
    header: 'none',
    footer: 'none',
    scale: SCALE,
  });
  return tk;
});

// Renders MEI as SVG, wrapping onto new systems to fit within the given width in pixels
addEventListener('message', async ({ data: { id, mei, width }}) => {
  let tk: VerovioToolkit;
  try {
    tk = await toolkit;
  } catch (error) {
    // Verovio couldn't start, so this worker can never render; the service replaces it
    postMessage({ id, error: 'Could not load Verovio: ' + error, fatal: true });
    return;
  }
  try {
    // pageWidth is in Verovio's units, before scaling
    tk.setOptions({ pageWidth: Math.round(width * 100 / SCALE) });
    if(!tk.loadData(mei)) {
      throw new Error('Verovio could not load MEI: ' + tk.getLog());
    }
    postMessage({ id, svg: tk.renderToSVG(1) });
  } catch (error) {
    postMessage({ id, error: String(error) });
  }
});
