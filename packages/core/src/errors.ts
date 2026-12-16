/*
 * Erros de regra que quem chama traduz: a API vira status HTTP
 * (apps/api/src/http/errors.ts); o Next, a mensagem ou a página de erro.
 */

/* O recurso não existe ou não é de quem pediu (mesma resposta: não revela qual). */
export class NotFoundError extends Error {}

/*
 * Pedido que a regra recusa, com mensagem que pode ir para a pessoa
 * (formato não suportado, arquivo grande demais...). A API responde 400.
 */
export class RuleError extends Error {}
