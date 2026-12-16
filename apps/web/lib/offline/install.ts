/*
 * Instalar o Rainbound como app (só no navegador).
 *
 * - Chrome/Edge (Android e computador): o navegador avisa que dá para
 *   instalar com o evento `beforeinstallprompt`, que chega logo ao abrir a
 *   página; ele fica guardado aqui até a pessoa tocar em "Instalar app".
 * - iPhone/iPad: não há evento nem botão do navegador; o menu mostra como
 *   fazer pelo Compartilhar do Safari.
 */

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export type InstallMode = "prompt" | "ios" | null;

let deferredPrompt: InstallPromptEvent | null = null;
let installed = false;
let listening = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

/* Chamado uma vez ao abrir o site (ServiceWorkerProvider). */
export function listenForInstallPrompt() {
  if (listening || typeof window === "undefined") return;

  listening = true;

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as InstallPromptEvent;
    emit();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    installed = true;
    emit();
  });
}

export function subscribeInstall(listener: () => void) {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

/* Aberto como app instalado (tela cheia, sem a barra do navegador). */
export function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIos() {
  const { userAgent, maxTouchPoints } = navigator;

  /* iPad recente se apresenta como Mac, mas tem toque. */
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
}

/* Como dá para instalar agora (null: já instalado ou o navegador não oferece). */
export function getInstallMode(): InstallMode {
  if (installed || isStandalone()) return null;
  if (deferredPrompt) return "prompt";

  return isIos() ? "ios" : null;
}

/* Abre a confirmação do navegador. Devolve true se a pessoa instalou. */
export async function promptInstall() {
  const event = deferredPrompt;

  if (!event) return false;

  deferredPrompt = null;
  emit();

  await event.prompt();

  return (await event.userChoice).outcome === "accepted";
}
