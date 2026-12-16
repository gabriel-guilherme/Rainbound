import { runInBackground } from "../runtime";

/*
 * Envio de e-mail pela API da Brevo (sem pacote: um POST). O remetente
 * (EMAIL_FROM) precisa estar verificado no painel da Brevo. Sem
 * BREVO_API_KEY (dev), a mensagem vai para o terminal, com os links.
 */

export type EmailMessage = {
  to: string;
  subject: string;
  /* Versão em texto puro: leitores de e-mail sem HTML e o log do dev. */
  text: string;
  html: string;
};

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

export async function sendEmail(message: EmailMessage) {
  const apiKey = process.env.BREVO_API_KEY;
  const from = process.env.EMAIL_FROM;

  if (!apiKey || !from) {
    console.info(`[e-mail] Para: ${message.to}\nAssunto: ${message.subject}\n\n${message.text}\n`);
    return;
  }

  const response = await fetch(BREVO_URL, {
    method: "POST",
    headers: { "api-key": apiKey, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      sender: { name: "Rainbound", email: from },
      to: [{ email: message.to }],
      subject: message.subject,
      textContent: message.text,
      htmlContent: message.html,
    }),
  });

  if (!response.ok) {
    throw new Error(`Brevo respondeu ${response.status}: ${await response.text()}`);
  }
}

/*
 * Envia depois de a resposta sair: quem pede não espera a Brevo, e o tempo
 * de resposta não revela se o e-mail existe. Falha só vai para o log.
 */
export function sendEmailLater(message: EmailMessage) {
  runInBackground(() =>
    sendEmail(message).catch((error) => {
      console.error("[e-mail] Falha ao enviar:", error);
    }),
  );
}
