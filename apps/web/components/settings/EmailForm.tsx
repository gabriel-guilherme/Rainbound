"use client";

import { useState, type FormEvent } from "react";

import ResendVerificationButton from "@/components/auth/ResendVerificationButton";
import NotificationBadge from "@/components/common/NotificationBadge";
import { fieldClass } from "@/components/common/fieldStyles";
import { authClient, describeAuthError } from "@/lib/auth/client";

type EmailFormProps = {
  email: string;
  /* Com o e-mail atual confirmado, ele autoriza a troca antes do novo. */
  isVerified: boolean;
};

/*
 * Trocar o e-mail: o endereço só muda depois do clique no link enviado
 * (core/auth/server/auth.ts → changeEmail).
 */
export default function EmailForm({ email, isVerified }: EmailFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const newEmail = String(new FormData(event.currentTarget).get("email") ?? "").trim();

    if (!newEmail.includes("@")) {
      setMessage({ text: "Digite o e-mail novo.", error: true });
      return;
    }

    setIsPending(true);
    setMessage(null);

    const { error } = await authClient.changeEmail({
      newEmail,
      callbackURL: "/configuracoes?aba=conta&email=confirmado",
    });

    setIsPending(false);

    if (error) {
      setMessage({ text: describeAuthError(error), error: true });
      return;
    }

    setIsOpen(false);
    setMessage({
      text: isVerified
        ? `Mandamos um link para ${email} autorizar a troca; depois, confirme também em ${newEmail}. Os links valem 1 hora.`
        : `Mandamos um link para ${newEmail}. O e-mail só muda depois que você clicar nele (vale 1 hora).`,
      error: false,
    });
  }

  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-contrast">E-mail</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-contrast/70">
            <span className="truncate">{email}</span>
            {!isVerified && (
              <span className="inline-flex items-center gap-1.5 font-semibold text-danger">
                <NotificationBadge />
                E-mail não verificado
              </span>
            )}
          </p>
        </div>

        {!isOpen && (
          <div className="flex flex-wrap items-start gap-2">
            {!isVerified && (
              <ResendVerificationButton
                email={email}
                callbackURL="/configuracoes?aba=conta&email=verificado"
                label="Verificar e-mail"
                className="btn-shelf bg-danger text-primary hover:bg-contrast"
                onSent={() =>
                  setMessage({ text: `Mandamos um link de confirmação para ${email}. Confira também o spam.`, error: false })
                }
              />
            )}
            <button
              type="button"
              onClick={() => {
                setIsOpen(true);
                setMessage(null);
              }}
              className="btn-shelf btn-outline"
            >
              Trocar e-mail
            </button>
          </div>
        )}
      </div>

      {isOpen && (
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-3" noValidate>
          <label htmlFor="settings-email" className="sr-only">
            E-mail novo
          </label>
          <input
            id="settings-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="E-mail novo"
            autoFocus
            className={`${fieldClass} min-w-0 flex-[1_1_16rem]`}
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="btn-shelf btn-outline"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="btn-shelf bg-danger text-primary hover:bg-contrast disabled:cursor-wait disabled:opacity-60"
            >
              {isPending ? "Enviando..." : "Enviar link"}
            </button>
          </div>
        </form>
      )}

      {message && (
        <p role={message.error ? "alert" : "status"} className={`text-xs ${message.error ? "text-danger" : "text-contrast/70"}`}>
          {message.text}
        </p>
      )}
    </div>
  );
}
