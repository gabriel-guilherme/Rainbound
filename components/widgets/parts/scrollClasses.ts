/*
 * Rolagem dos widgets com mais itens do que cabem: a versão lado a lado
 * rola para baixo a partir de uma altura; a larga, para o lado. A barra
 * fina fica à vista para mostrar que há mais.
 */

/* Lista vertical (versão lado a lado). `pr-1`: a barra não encosta no conteúdo. */
export const VERTICAL_SCROLL = "max-h-80 overflow-y-auto overscroll-y-contain pr-1 scrollbar-thin";

/* Fileira (versão larga). `pt-1`: espaço para a capa subir no hover sem ser cortada. */
export const HORIZONTAL_SCROLL = "-mx-1 flex overflow-x-auto overscroll-x-contain px-1 pt-1 pb-2 scrollbar-thin";
