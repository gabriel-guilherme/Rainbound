/*
 * Link para o login que volta para `next` depois de entrar (o login só
 * aceita caminhos internos: safeNext). Compartilhado: serve a botões do
 * cliente nas páginas abertas a visitantes.
 */
export function loginHref(next: string) {
  return `/login?next=${encodeURIComponent(next)}`;
}
