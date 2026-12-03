"use client";

import { useState, type FormEvent } from "react";

import { fieldClass } from "@/components/common/fieldStyles";
import { authClient, describeAuthError } from "@/lib/auth/client";

type EmailFormProps = {
  email: string;
  /* Com o e-mail atual confirmado, ele autoriza a troca antes do novo. */
  isVerified: boolean;
};

/*
 * Trocar o e-mail: o endereço só muda depois do clique no link enviado
 * (lib/auth/server.ts → changeEmail).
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
          <p className="mt-0.5 truncate text-xs text-contrast/70">{email}</p>
        </div>

        {!isOpen && (
          <button
            type="button"
            onClick={() => {
              setIsOpen(true);
              setMessage(null);
            }}
            className="btn-shelf cursor-pointer text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
          >
            Trocar e-mail
          </button>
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
              className="btn-shelf cursor-pointer text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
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
