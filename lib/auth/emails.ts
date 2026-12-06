import type { EmailMessage } from "@/lib/services/email";

/*
 * Textos dos e-mails da conta. Cada um sai em texto puro e em HTML simples
 * (tabela única, estilos inline: o que os leitores de e-mail aceitam).
 */

export function siteUrl(path = "/") {
  const base = (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/$/, "");

  return `${base}${path}`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

type EmailParts = {
  to: string;
  subject: string;
  /* Parágrafos antes do botão. */
  paragraphs: string[];
  action?: { label: string; url: string };
  /* Linha miúda no fim (validade do link, "se não foi você"...). */
  footnote?: string;
};

function buildEmail({ to, subject, paragraphs, action, footnote }: EmailParts): EmailMessage {
  const text = [
    ...paragraphs,
    ...(action ? [`${action.label}: ${action.url}`] : []),
    ...(footnote ? [footnote] : []),
    "— Rainbound",
  ].join("\n\n");

  const body = paragraphs
    .map((paragraph) => `<p style="margin:0 0 16px;line-height:1.5">${escapeHtml(paragraph)}</p>`)
    .join("");

  const button = action
    ? `<p style="margin:24px 0"><a href="${escapeHtml(action.url)}" style="display:inline-block;background:#d4a09a;color:#27191c;padding:12px 20px;font-weight:bold;text-decoration:none">${escapeHtml(action.label)}</a></p>
<p style="margin:0 0 16px;font-size:13px;color:#9aa39a;word-break:break-all">Se o botão não abrir, copie o endereço: ${escapeHtml(action.url)}</p>`
    : "";

  const small = footnote
    ? `<p style="margin:16px 0 0;font-size:13px;color:#9aa39a">${escapeHtml(footnote)}</p>`
    : "";

  const html = `<!DOCTYPE html><html lang="pt-BR"><body style="margin:0;background:#080c0d;padding:24px;font-family:Arial,sans-serif;color:#e0e4ce">
<table role="presentation" width="100%" style="max-width:520px;margin:0 auto;background:#27191c;padding:28px">
<tr><td>
<p style="margin:0 0 20px;font-size:22px;font-weight:bold;letter-spacing:2px">RAINBOUND</p>
${body}${button}${small}
</td></tr></table></body></html>`;

  return { to, subject, text, html };
}

export function resetPasswordEmail(to: string, name: string, url: string) {
  return buildEmail({
    to,
    subject: "Redefinir sua senha do Rainbound",
    paragraphs: [`Oi, ${name}.`, "Recebemos um pedido para trocar a senha da sua conta. Para escolher uma nova, use o botão abaixo."],
    action: { label: "Escolher nova senha", url },
    footnote: "O link vale por 1 hora. Se não foi você, ignore este e-mail: sua senha continua a mesma.",
  });
}

export function verifyNewEmailEmail(to: string, name: string, url: string) {
  return buildEmail({
    to,
    subject: "Confirme seu novo e-mail no Rainbound",
    paragraphs: [`Oi, ${name}.`, "Você pediu para usar este endereço na sua conta do Rainbound. Confirme para concluir a troca."],
    action: { label: "Confirmar e-mail", url },
    footnote: "O link vale por 1 hora. Se não foi você, ignore este e-mail: nada muda.",
  });
}

/* Conta com e-mail já confirmado: o endereço antigo autoriza a troca primeiro. */
export function confirmEmailChangeEmail(to: string, name: string, newEmail: string, url: string) {
  return buildEmail({
    to,
    subject: "Autorize a troca de e-mail no Rainbound",
    paragraphs: [
      `Oi, ${name}.`,
      `Pediram para trocar o e-mail da sua conta para ${newEmail}. Se foi você, autorize abaixo; depois, confirme também no endereço novo.`,
    ],
    action: { label: "Autorizar a troca", url },
    footnote: "Se não foi você, ignore este e-mail e troque sua senha.",
  });
}

export function accessApprovedEmail(to: string, name: string) {
  return buildEmail({
    to,
    subject: "Seu acesso ao Rainbound foi aprovado",
    paragraphs: [`Oi, ${name}.`, "Seu pedido de acesso foi aprovado. Sua estante já está esperando."],
    action: { label: "Entrar", url: siteUrl("/login") },
  });
}

export function newAccessRequestEmail(to: string, username: string, email: string) {
  return buildEmail({
    to,
    subject: `Novo pedido de acesso: @${username}`,
    paragraphs: [`@${username} (${email}) pediu acesso ao Rainbound.`],
    action: { label: "Ver pedidos", url: siteUrl("/admin") },
  });
}

export function newReportEmail(to: string, kind: string, reporter: string, url: string | null, description: string) {
  return buildEmail({
    to,
    subject: `Nova denúncia: ${kind}`,
    paragraphs: [
      `${reporter} enviou uma denúncia (${kind}).`,
      ...(url ? [`Endereço: ${url}`] : []),
      description.length > 600 ? `${description.slice(0, 600)}…` : description,
    ],
    action: { label: "Ver denúncias", url: siteUrl("/admin?aba=denuncias") },
  });
}

export function newBugReportEmail(to: string, reporter: string, url: string | null, description: string) {
  return buildEmail({
    to,
    subject: "Novo relato de bug",
    paragraphs: [
      `${reporter} relatou um bug.`,
      ...(url ? [`Página: ${url}`] : []),
      description.length > 600 ? `${description.slice(0, 600)}…` : description,
    ],
    action: { label: "Ver relatos", url: siteUrl("/admin?aba=denuncias") },
  });
}

export function bugFixedEmail(to: string, name: string) {
  return buildEmail({
    to,
    subject: "O bug que você relatou no Rainbound foi resolvido",
    paragraphs: [`Oi, ${name}.`, "O problema que você relatou foi resolvido. Obrigado por avisar!"],
  });
}

/*
 * Resposta a quem denunciou, quando o admin decide (uma vez por denúncia).
 * Não diz o que foi removido nem quem era o responsável.
 */
export function reportDecisionEmail(to: string, name: string, resolved: boolean) {
  return buildEmail({
    to,
    subject: "Sua denúncia no Rainbound foi analisada",
    paragraphs: resolved
      ? [`Oi, ${name}.`, "Analisamos a denúncia que você enviou e tomamos as medidas cabíveis. Obrigado por avisar."]
      : [
          `Oi, ${name}.`,
          "Analisamos a denúncia que você enviou e não encontramos violação dos Termos de Uso.",
          "Se tiver mais informações, responda este e-mail.",
        ],
  });
}

export function confirmAccountEmail(to: string, name: string, url: string) {
  return buildEmail({
    to,
    subject: "Confirme seu e-mail no Rainbound",
    paragraphs: [`Oi, ${name}.`, "Para terminar o cadastro no Rainbound, confirme que este e-mail é seu."],
    action: { label: "Confirmar e-mail", url },
    footnote: "O link vale por 1 hora; se vencer, peça outro no site. Se não foi você, ignore este e-mail.",
  });
}
