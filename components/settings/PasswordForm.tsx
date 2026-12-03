"use client";

import { useState, type FormEvent } from "react";

import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import { authClient, describeAuthError } from "@/lib/auth/client";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/rules";

/* Trocar a senha sabendo a atual; esquecida, o caminho é o "Esqueci a senha" do login. */
export default function PasswordForm() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const currentPassword = String(form.get("current") ?? "");
    const newPassword = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    if (!currentPassword) {
      setMessage({ text: "Digite a senha atual.", error: true });
      return;
    }

    if (newPassword.length < PASSWORD_MIN_LENGTH) {
      setMessage({ text: `A senha nova precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`, error: true });
      return;
    }

    if (newPassword !== confirm) {
      setMessage({ text: "As duas senhas novas não são iguais.", error: true });
      return;
    }

    setIsPending(true);
    setMessage(null);

    const { error } = await authClient.changePassword({
      currentPassword,
      newPassword,
      revokeOtherSessions: form.get("signOutOthers") === "on",
    });

    setIsPending(false);

    if (error) {
      setMessage({ text: describeAuthError(error), error: true });
      return;
    }

    setIsOpen(false);
    setMessage({ text: "Senha trocada.", error: false });
  }

  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <p className="text-contrast">Senha</p>
          <p className="mt-0.5 text-xs text-contrast/70">Esqueceu? Saia e use “Esqueci a senha” no login.</p>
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
            Trocar senha
          </button>
        )}
      </div>

      {isOpen && (
        <form onSubmit={handleSubmit} className="flex max-w-md flex-col gap-3" noValidate>
          <div className="flex flex-col">
            <label htmlFor="settings-current-password" className={labelClass}>
              Senha atual
            </label>
            <input
              id="settings-current-password"
              name="current"
              type="password"
              autoComplete="current-password"
              autoFocus
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col">
            <label htmlFor="settings-new-password" className={labelClass}>
              Senha nova
            </label>
            <input
              id="settings-new-password"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={PASSWORD_MIN_LENGTH}
              className={fieldClass}
            />
          </div>

          <div className="flex flex-col">
            <label htmlFor="settings-confirm-password" className={labelClass}>
              Repita a senha nova
            </label>
            <input
              id="settings-confirm-password"
              name="confirm"
              type="password"
              autoComplete="new-password"
              className={fieldClass}
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-contrast/80">
            <input type="checkbox" name="signOutOthers" defaultChecked className="size-4 cursor-pointer accent-interaction" />
            Sair dos outros aparelhos
          </label>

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
              {isPending ? "Salvando..." : "Salvar senha"}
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
