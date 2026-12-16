"use client";

import { useState } from "react";

import { authClient, describeAuthError } from "@/lib/auth/client";

/*
 * Reenvia o link de confirmação do e-mail. `callbackURL`: para onde o link
 * leva depois de confirmar. Com `onSent`, quem usa mostra o aviso de enviado
 * (e o botão some); sem ele, o aviso fica no lugar do botão.
 */
export default function ResendVerificationButton({
  email,
  callbackURL,
  className = "btn-shelf btn-outline",
  label = "Reenviar o link",
  onSent,
}: {
  email: string;
  callbackURL: string;
  className?: string;
  label?: string;
  onSent?: () => void;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function resend() {
    setState("sending");
    setError("");

    const { error: authError } = await authClient.sendVerificationEmail({ email, callbackURL });

    if (authError) {
      setError(describeAuthError(authError));
      setState("idle");
      return;
    }

    setState("sent");
    onSent?.();
  }

  if (state === "sent") {
    if (onSent) return null;

    return (
      <p role="status" className="text-sm text-contrast/75">
        Link enviado para {email}. Confira também o spam.
      </p>
    );
  }

  return (
    <span className="flex flex-col gap-1.5">
      <button type="button" onClick={resend} disabled={state === "sending"} className={`${className} disabled:cursor-wait disabled:opacity-60`}>
        {state === "sending" ? "Enviando..." : label}
      </button>
      {error && (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
    </span>
  );
}
