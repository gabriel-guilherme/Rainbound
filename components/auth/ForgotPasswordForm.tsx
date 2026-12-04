"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import { authClient, describeAuthError } from "@/lib/auth/client";

/*
 * Pede o link de redefinição. A resposta é a mesma com ou sem conta para o
 * e-mail, para não revelar quem está cadastrado.
 */
export default function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState("");
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();

    if (!email.includes("@")) {
      setError("Digite o e-mail da sua conta.");
      return;
    }

    setError("");
    setIsPending(true);

    const { error: authError } = await authClient.requestPasswordReset({
      email,
      redirectTo: "/redefinir-senha",
    });

    setIsPending(false);

    if (authError) {
      setError(describeAuthError(authError));
      return;
    }

    setSentTo(email);
  }

  if (sentTo) {
    return (
      <div className="flex flex-col gap-6">
        <p role="status" className="font-reading text-xl italic leading-relaxed text-contrast/75">
          Se houver uma conta com {sentTo}, o link para escolher uma nova senha já está a caminho. Ele vale por 1
          hora; confira também o spam.
        </p>

        <Link href="/login" className="text-[15px] text-danger underline-offset-4 hover:underline">
          Voltar para o login
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <p className="text-[15px] text-contrast/70">
          Digite o e-mail da sua conta e mandamos um link para você escolher uma senha nova.
        </p>

        <div className="flex flex-col">
          <label htmlFor="forgot-email" className={labelClass}>
            E-mail
          </label>
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            required
            className={`${fieldClass} h-12 text-base`}
          />
        </div>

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
          {isPending ? "Enviando..." : "Enviar link"}
        </button>
      </form>

      <p className="text-[15px] text-contrast/70">
        Lembrou?{" "}
        <Link href="/login" className="text-danger underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
