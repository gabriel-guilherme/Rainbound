"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import FormError from "@/components/common/FormError";
import { authClient, describeAuthError } from "@/lib/auth/client";
import { PASSWORD_MIN_LENGTH } from "@rainbound/core/auth/rules";
import { LEGAL_VERSION, MINIMUM_AGE } from "@rainbound/core/legal/info";
import {
  MAX_DISPLAY_NAME_LENGTH,
  parseDisplayName,
  USERNAME_PATTERN,
  USERNAME_RULE_MESSAGE,
} from "@rainbound/core/profile/rules";

/*
 * Pedido de acesso: cria a conta (status PENDING) e leva para a tela de
 * espera até o admin aprovar.
 */
export default function SignupForm() {
  const router = useRouter();

  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const username = String(form.get("username") ?? "").trim();
    const name = parseDisplayName(form.get("name") ?? "");
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    const acceptedTerms = form.get("terms") === "on";

    if (!USERNAME_PATTERN.test(username)) {
      setError(USERNAME_RULE_MESSAGE);
      return;
    }

    if (name === undefined) {
      setError(`O nome pode ter até ${MAX_DISPLAY_NAME_LENGTH} caracteres.`);
      return;
    }

    if (!email.includes("@")) {
      setError("Informe um e-mail válido.");
      return;
    }

    if (password.length < PASSWORD_MIN_LENGTH) {
      setError(`A senha deve ter pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`);
      return;
    }

    if (!acceptedTerms) {
      setError("Para criar a conta, confirme a idade e aceite os Termos e a Política de Privacidade.");
      return;
    }

    setError("");
    setIsPending(true);

    const { error: authError } = await authClient.signUp.email({
      email,
      password,
      /* Sem nome, o nome de usuário aparece no lugar. */
      name: name ?? username,
      username,
      termsVersion: LEGAL_VERSION,
      callbackURL: "/aguardando",
    });

    if (authError) {
      setError(describeAuthError(authError));
      setIsPending(false);
      return;
    }

    router.replace("/aguardando");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="font-reading text-lg italic text-contrast/70">
        Cada pessoa tem a própria estante. Depois de confirmar o e-mail, seu
        pedido fica em análise até ser aprovado.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <div className="flex flex-col">
          <label htmlFor="signup-username" className={labelClass}>
            Nome de usuário
          </label>
          <input
            id="signup-username"
            name="username"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            minLength={3}
            maxLength={20}
            required
            aria-describedby="signup-username-hint"
            className={`${fieldClass} h-12 text-base`}
          />
          <p id="signup-username-hint" className="mt-1.5 text-xs text-contrast/50">
            3 a 20 caracteres: letras sem acento, números e _.
          </p>
        </div>

        <div className="flex flex-col">
          <label htmlFor="signup-name" className={labelClass}>
            Nome de exibição <span className="normal-case tracking-normal text-contrast/50">(opcional)</span>
          </label>
          <input
            id="signup-name"
            name="name"
            type="text"
            autoComplete="nickname"
            maxLength={MAX_DISPLAY_NAME_LENGTH}
            aria-describedby="signup-name-hint"
            className={`${fieldClass} h-12 text-base`}
          />
          <p id="signup-name-hint" className="mt-1.5 text-xs text-contrast/50">
            Como você aparece para os outros. Dá para mudar depois nas Configurações.
          </p>
        </div>

        <div className="flex flex-col">
          <label htmlFor="signup-email" className={labelClass}>
            E-mail
          </label>
          <input
            id="signup-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className={`${fieldClass} h-12 text-base`}
          />
        </div>

        <div className="flex flex-col">
          <label htmlFor="signup-password" className={labelClass}>
            Senha
          </label>
          <input
            id="signup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={PASSWORD_MIN_LENGTH}
            required
            aria-describedby="signup-password-hint"
            className={`${fieldClass} h-12 text-base`}
          />
          <p id="signup-password-hint" className="mt-1.5 text-xs text-contrast/50">
            Pelo menos {PASSWORD_MIN_LENGTH} caracteres.
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-contrast/75">
          <input
            name="terms"
            type="checkbox"
            required
            className="mt-1 check check-danger"
          />
          <span>
            Tenho {MINIMUM_AGE} anos ou mais e aceito os{" "}
            <Link href="/termos" target="_blank" className="text-danger underline-offset-4 hover:underline">
              Termos de Uso
            </Link>{" "}
            e a{" "}
            <Link href="/privacidade" target="_blank" className="text-danger underline-offset-4 hover:underline">
              Política de Privacidade
            </Link>
            .
          </span>
        </label>

        <FormError message={error} />

        <button
          type="submit"
          disabled={isPending}
          className="btn-shelf mt-1 h-13 bg-danger text-primary shadow-hard hover:bg-contrast disabled:cursor-wait disabled:opacity-60"
        >
          {isPending ? "Enviando..." : "Pedir acesso"}
        </button>
      </form>

      <p className="text-[15px] text-contrast/70">
        Já tem conta?{" "}
        <Link href="/login" className="text-danger underline-offset-4 hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  );
}
