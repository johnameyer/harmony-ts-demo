import { VerovioToolkit } from 'verovio/esm';

let toolkit: Promise<VerovioToolkit> | undefined;

export function loadVerovio() {
  // Verovio is ~7MB of embedded wasm, so it is lazily loaded, either once the page is idle or something needs rendering
  toolkit ??= (async () => {
    const { default: createVerovioModule } = await import('verovio/wasm');
    const tk = new VerovioToolkit(await createVerovioModule());
    tk.setOptions({
      breaks: 'none',
      adjustPageHeight: true,
      adjustPageWidth: true,
      header: 'none',
      footer: 'none',
      scale: 55,
    });
    return tk;
  })().catch(error => {
    // allow a later call to retry, e.g. after a failed download
    toolkit = undefined;
    throw error;
  });
  return toolkit;
}

export async function renderMei(mei: string): Promise<string> {
  const tk = await loadVerovio();
  if(!tk.loadData(mei)) {
    throw new Error('Verovio could not load MEI: ' + tk.getLog());
  }
  return tk.renderToSVG(1);
}
