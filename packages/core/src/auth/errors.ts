/*
 * Mensagens do Better Auth traduzidas para a interface (site e app mobile).
 * Puro: as páginas do servidor também leem o ?error= que volta dos links.
 */

const ERROR_MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "Usuário ou senha incorretos.",
  INVALID_USERNAME_OR_PASSWORD: "Usuário ou senha incorretos.",
  USER_ALREADY_EXISTS: "Já existe uma conta com este e-mail.",
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: "Já existe uma conta com este e-mail.",
  USERNAME_IS_ALREADY_TAKEN: "Este nome de usuário já está em uso.",
  USERNAME_TOO_SHORT: "O nome de usuário é curto demais.",
  USERNAME_TOO_LONG: "O nome de usuário é longo demais.",
  INVALID_USERNAME: "Use só letras sem acento, números e _ no nome de usuário.",
  INVALID_EMAIL: "E-mail inválido.",
  PASSWORD_TOO_SHORT: "A senha é curta demais.",
  PASSWORD_TOO_LONG: "A senha é longa demais.",
  INVALID_PASSWORD: "Senha incorreta.",
  INVALID_TOKEN: "Este link não vale mais. Peça um novo.",
  TOKEN_EXPIRED: "Este link venceu. Peça um novo.",
  CREDENTIAL_ACCOUNT_NOT_FOUND: "Esta conta não tem senha cadastrada.",
  SESSION_EXPIRED: "Sua sessão é antiga. Entre de novo e tente outra vez.",
  ADMIN_CANNOT_DELETE: "A conta do administrador não pode ser excluída por aqui.",
  TERMS_NOT_ACCEPTED: "Para criar a conta, confirme a idade e aceite os Termos e a Política de Privacidade.",
};

/* Erros que vêm sem código, só com a mensagem em inglês. */
const MESSAGE_ERRORS: Record<string, string> = {
  "Email is the same": "Este já é o seu e-mail.",
};

export function describeAuthError(
  error: { code?: string; status?: number; message?: string } | null | undefined,
) {
  if (error?.status === 429) {
    return "Muitas tentativas. Espere um pouco e tente de novo.";
  }

  return (
    (error?.code && ERROR_MESSAGES[error.code]) ||
    (error?.message && MESSAGE_ERRORS[error.message]) ||
    "Não foi possível concluir. Tente de novo."
  );
}

/* Código de erro que o Better Auth põe no endereço ao voltar de um link (?error=). */
export function describeLinkError(code: string) {
  return ERROR_MESSAGES[code] ?? "Este link não vale mais. Peça um novo.";
}
