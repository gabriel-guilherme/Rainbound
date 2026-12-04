"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import { authClient, describeAuthError } from "@/lib/auth/client";
import { PASSWORD_MIN_LENGTH } from "@/lib/auth/rules";

/* Nova senha a partir do link do e-mail (o token vem no endereço). */
export default function ResetPasswordForm({ token }: { token: string }) {
  const router = useRouter();

  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirm = String(form.get("confirm") ?? "");

    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`A senha precisa ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`);
      return;
    }

    if (password !== confirm) {
      setError("As duas senhas não são iguais.");
      return;
    }

    setError("");
    setIsPending(true);

    const { error: authError } = await authClient.resetPassword({ newPassword: password, token });

    if (authError) {
      setError(describeAuthError(authError));
      setIsPending(false);
      return;
    }

    router.replace("/login?senha=redefinida");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col">
        <label htmlFor="reset-password" className={labelClass}>
          Nova senha
        </label>
        <input
          id="reset-password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={PASSWORD_MIN_LENGTH}
          required
          className={`${fieldClass} h-12 text-base`}
        />
      </div>

      <div className="flex flex-col">
        <label htmlFor="reset-confirm" className={labelClass}>
          Repita a senha
        </label>
        <input
          id="reset-confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          className={`${fieldClass} h-12 text-base`}
        />
      </div>

      <p className="text-xs text-contrast/60">
        Pelo menos {PASSWORD_MIN_LENGTH} caracteres. Ao salvar, você sai de todos os aparelhos e entra de novo com a senha nova.
      </p>

      {error && (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending}
        className="btn-shelf mt-1 h-13 bg-danger text-primary shadow-[6px_6px_0_var(--color-shadow)] hover:bg-contrast disabled:cursor-wait disabled:opacity-60"
      >
        {isPending ? "Salvando..." : "Salvar nova senha"}
      </button>
    </form>
  );
}
