import { VerovioToolkit } from 'verovio/esm';

let toolkit: Promise<VerovioToolkit> | undefined;

function getToolkit() {
  // Verovio is ~7MB of embedded wasm, so it is lazily loaded once something needs rendering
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
  })();
  return toolkit;
}

export async function renderMei(mei: string): Promise<string> {
  const tk = await getToolkit();
  if(!tk.loadData(mei)) {
    throw new Error('Verovio could not load MEI: ' + tk.getLog());
  }
  return tk.renderToSVG(1);
}
