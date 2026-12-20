/*
 * Monta as páginas da WebView do leitor (EPUB e PDF, em reader-web/) num
 * HTML só cada, com o motor embutido (epub-ts, pdf.js e o worker dele): o
 * leitor abre sem internet e não depende do site. O resultado vai para
 * lib/reader/web/generated.ts (não versionado), importado por
 * components/reader/engines/WebEngine.tsx. Roda antes do start, do lint e
 * dos tipos do app (package.json).
 */
import { build } from "esbuild";
import { mkdirSync, renameSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire(import.meta.url);
const outFile = join(root, "lib", "reader", "web", "generated.ts");

/* Safari do iOS 16.4 em diante (o pdf.js 5 precisa de recursos recentes). */
const TARGET = ["safari16.4"];

async function bundle(options) {
  const result = await build({ bundle: true, write: false, minify: true, format: "iife", target: TARGET, logLevel: "warning", legalComments: "none", ...options });

  /* Dentro de <script>, um "</script" no código fecharia a tag. */
  return result.outputFiles[0].text.replaceAll("</script", "<\\/script");
}

const BASE_CSS = `
html, body { margin: 0; height: 100%; overflow: hidden; -webkit-text-size-adjust: 100%; -webkit-tap-highlight-color: transparent; }
`;

const EPUB_CSS = `
#viewer { height: 100%; margin: 0 auto; }
`;

const PDF_CSS = `
#viewer { position: fixed; inset: 0; overflow: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; }
#viewer::-webkit-scrollbar { display: none; }
#viewer.paged { display: flex; }
.spread { display: flex; margin: auto; padding: 12px; }
#viewer.scrolled { display: flex; flex-direction: column; align-items: center; padding: 12px 0; box-sizing: border-box; }
.slot { flex: none; }
canvas.page { display: block; box-shadow: 0 2px 10px rgb(0 0 0 / 0.25); }
`;

function page({ title, css, script, zoomable }) {
  const viewport = zoomable ? "width=device-width, initial-scale=1, maximum-scale=4, user-scalable=yes" : "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no";

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="${viewport}"><title>${title}</title><style>${BASE_CSS}${css}</style></head><body><div id="viewer"></div><script>${script}</script></body></html>`;
}

const worker = await bundle({ entryPoints: [require.resolve("pdfjs-dist/build/pdf.worker.mjs")] });
const epub = await bundle({ entryPoints: [join(root, "reader-web", "epub.ts")] });
const pdf = await bundle({ entryPoints: [join(root, "reader-web", "pdf.ts")], define: { __PDF_WORKER__: JSON.stringify(worker) } });

const output = `/* Gerado por scripts/build-reader-web.mjs: não editar (e não versionado). */
export const EPUB_HTML = ${JSON.stringify(page({ title: "EPUB", css: EPUB_CSS, script: epub, zoomable: false }))};
export const PDF_HTML = ${JSON.stringify(page({ title: "PDF", css: PDF_CSS, script: pdf, zoomable: true }))};
`;

/* Grava num temporário e troca: o lint e os tipos podem rodar ao mesmo tempo. */
mkdirSync(dirname(outFile), { recursive: true });

const temporary = `${outFile}.${process.pid}.tmp`;

writeFileSync(temporary, output);
renameSync(temporary, outFile);

console.log(`Páginas do leitor: EPUB ${(output.indexOf("export const PDF_HTML") / 1024).toFixed(0)} KB, total ${(output.length / 1024).toFixed(0)} KB.`);
