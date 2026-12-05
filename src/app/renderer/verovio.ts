import createVerovioModule from 'verovio/wasm';
import { VerovioToolkit } from 'verovio/esm';

const SCALE = 55;

// Only imported by the render worker, which is itself created lazily, so Verovio's ~7MB of wasm starts loading with it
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

/** Renders MEI as SVG, wrapping onto new systems to fit within `width` pixels. */
export async function renderMei(mei: string, width: number): Promise<string> {
  const tk = await toolkit;
  // pageWidth is in Verovio's units, before scaling
  tk.setOptions({ pageWidth: Math.round(width * 100 / SCALE) });
  if(!tk.loadData(mei)) {
    throw new Error('Verovio could not load MEI: ' + tk.getLog());
  }
  return tk.renderToSVG(1);
}
