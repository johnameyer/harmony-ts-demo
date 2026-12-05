import createVerovioModule from 'verovio/wasm';
import { VerovioToolkit } from 'verovio/esm';

// Only imported by the render worker, which is itself created lazily, so Verovio's ~7MB of wasm starts loading with it
const toolkit = createVerovioModule().then(module => {
  const tk = new VerovioToolkit(module);
  tk.setOptions({
    breaks: 'none',
    adjustPageHeight: true,
    adjustPageWidth: true,
    header: 'none',
    footer: 'none',
    scale: 55,
  });
  return tk;
});

export async function renderMei(mei: string): Promise<string> {
  const tk = await toolkit;
  if(!tk.loadData(mei)) {
    throw new Error('Verovio could not load MEI: ' + tk.getLog());
  }
  return tk.renderToSVG(1);
}
