/*
 * Dados das páginas legais (Termos de Uso, Política de Privacidade,
 * denúncias). Fonte única: os textos, o rodapé e o cadastro leem daqui.
 * Arquivo puro: serve ao cliente e ao servidor.
 */

/* Responsável pelo tratamento dos dados (controlador, LGPD) e encarregado. */
export const LEGAL_CONTROLLER = "Gabriel Guilherme Cavalcanti da Costa";

/* Contato para dúvidas, pedidos da LGPD e notificações extrajudiciais. */
export const LEGAL_CONTACT_EMAIL = "rainbound.app@gmail.com";

/*
 * Versão dos Termos e da Política. Mudou o texto de forma relevante:
 * trocar a versão e a data; quem aceitou a anterior vê o aviso de novo.
 */
export const LEGAL_VERSION = "2026-12-05";
export const LEGAL_UPDATED_AT = "5 de dezembro de 2026";

/* Idade mínima para ter conta (Termos, cadastro). */
export const MINIMUM_AGE = 18;

/* Registros de acesso (Marco Civil, art. 15): guardados por 6 meses. */
export const ACCESS_LOG_RETENTION_DAYS = 183;

export const LEGAL_LINKS = [
  { href: "/termos", label: "Termos de Uso" },
  { href: "/privacidade", label: "Privacidade" },
  { href: "/denunciar", label: "Denunciar" },
] as const;

/* Fontes dos dados e capas da busca do cadastro (créditos no rodapé). */
export const DATA_SOURCES = [
  { name: "Open Library", href: "https://openlibrary.org" },
  { name: "AniList", href: "https://anilist.co" },
  { name: "Metron", href: "https://metron.cloud" },
] as const;
