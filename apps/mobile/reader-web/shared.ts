import type { HostMessage, WebMessage } from "../lib/reader/webBridge";

/*
 * Peças comuns das páginas da WebView (EPUB e PDF): conversa com o app,
 * leitura do arquivo do livro e a zona do toque. Estas páginas não têm
 * React: são montadas pelo scripts/build-reader-web.mjs num HTML só.
 */

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (message: string) => void };
    __rainbound?: { receive: (message: HostMessage) => void };
  }
}

export function post(message: WebMessage) {
  window.ReactNativeWebView?.postMessage(JSON.stringify(message));
}

const listeners = new Set<(message: HostMessage) => void>();

window.__rainbound = { receive: (message) => listeners.forEach((listener) => listener(message)) };

export function onHostMessage(listener: (message: HostMessage) => void) {
  listeners.add(listener);
}

/* Erros soltos da página vão para o log do app (sem isso somem dentro da WebView). */
window.addEventListener("error", (event) => post({ type: "log", message: String(event.message) }));
window.addEventListener("unhandledrejection", (event) => post({ type: "log", message: String(event.reason) }));

/* Lê o arquivo do aparelho direto (a WebView abre com acesso à pasta do cache). */
function readDirect(url: string) {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const request = new XMLHttpRequest();

    request.open("GET", url);
    request.responseType = "arraybuffer";
    request.onload = () => (request.response && (request.status === 0 || request.status === 200) ? resolve(request.response as ArrayBuffer) : reject(new Error(`status ${request.status}`)));
    request.onerror = () => reject(new Error("sem acesso ao arquivo"));
    request.send();
  });
}

/* Plano B: o app lê o arquivo e manda em pedaços. */
function readFromHost() {
  return new Promise<ArrayBuffer>((resolve) => {
    const parts: Uint8Array[] = [];
    let size = 0;

    onHostMessage((message) => {
      if (message.type !== "fileChunk") return;

      const binary = atob(message.data);
      const part = new Uint8Array(binary.length);

      for (let index = 0; index < binary.length; index += 1) part[index] = binary.charCodeAt(index);

      parts.push(part);
      size += part.length;

      if (!message.done) return;

      const whole = new Uint8Array(size);
      let offset = 0;

      for (const chunk of parts) {
        whole.set(chunk, offset);
        offset += chunk.length;
      }

      resolve(whole.buffer);
    });

    post({ type: "needFile" });
  });
}

export async function loadBookFile(url: string) {
  try {
    return await readDirect(url);
  } catch (error) {
    post({ type: "log", message: `Leitura direta falhou (${String(error)}); pedindo ao app.` });
    return readFromHost();
  }
}

/* Mexidas no livro contam o tempo de leitura (no máximo um aviso a cada 2 s). */
let lastActivity = 0;

export function reportActivity() {
  const now = Date.now();

  if (now - lastActivity < 2000) return;

  lastActivity = now;
  post({ type: "activity" });
}
