/* O primeiro elemento visível marcado com `data-tour="<target>"` (há marcas repetidas, ex.: celular e computador). */
export function findTourTarget(target: string): HTMLElement | null {
  for (const element of document.querySelectorAll<HTMLElement>(`[data-tour="${target}"]`)) {
    const rect = element.getBoundingClientRect();

    if (rect.width > 0 && rect.height > 0) return element;
  }

  return null;
}

/* Uma janela (<dialog> aberto) na frente: o tutorial espera ela fechar. */
export function isDialogOpen() {
  return document.querySelector("dialog[open], [aria-modal='true']") !== null;
}

/* Dentro de algo fixo (o menu do topo): rolar até ele não adianta, volta ao topo. */
export function isInFixedLayer(element: HTMLElement) {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    if (getComputedStyle(node).position === "fixed") return true;
  }

  return false;
}
