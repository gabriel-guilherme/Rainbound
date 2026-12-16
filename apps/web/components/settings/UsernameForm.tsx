"use client";

import { useState, useTransition } from "react";

import { updateUsername } from "@/app/profile/actions";
import { parseUsername, USERNAME_RULE_MESSAGE } from "@rainbound/core/profile/rules";

export default function UsernameForm({ username }: { username: string }) {
  const [input, setInput] = useState(username);
  const [saved, setSaved] = useState(username);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [isPending, startTransition] = useTransition();

  const isValid = parseUsername(input) !== undefined;
  const changed = input.trim() !== saved;

  function save(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);

    startTransition(async () => {
      const result = await updateUsername(input);

      if (result.error) {
        setMessage({ text: result.error, error: true });
        return;
      }

      const next = input.trim();
      setSaved(next);
      setInput(next);
      setMessage({ text: `Pronto: seu perfil agora fica em /u/${result.username}.`, error: false });
    });
  }

  const hint = !isValid
    ? USERNAME_RULE_MESSAGE
    : changed
      ? "Seu perfil muda de endereço e links antigos para ele param de funcionar. O login passa a ser com o nome novo."
      : `Também é o endereço do seu perfil (/u/${saved.toLowerCase()}) e o nome do login.`;

  return (
    <form onSubmit={save} className="flex flex-col gap-2 px-5 py-5 sm:px-6">
      <label htmlFor="settings-username" className="text-xs uppercase tracking-widest text-contrast/75">
        Nome de usuário
      </label>

      <div className="flex flex-wrap gap-3">
        <div className="flex min-w-0 flex-[1_1_16rem] items-center border border-contrast/20 bg-darkest focus-within:border-interaction has-aria-invalid:border-danger">
          <span aria-hidden="true" className="pl-3 text-contrast/50">@</span>
          <input
            id="settings-username"
            value={input}
            onChange={(event) => {
              setInput(event.target.value);
              setMessage(null);
            }}
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={20}
            aria-invalid={!isValid}
            aria-describedby="settings-username-hint"
            className="min-w-0 flex-1 bg-transparent py-2 pl-1 pr-3 text-contrast outline-none"
          />
        </div>

        <button
          type="submit"
          disabled={!changed || !isValid || isPending}
          className="btn-shelf bg-danger text-primary hover:bg-contrast disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? "Salvando..." : "Salvar"}
        </button>
      </div>

      <p
        id="settings-username-hint"
        role={message ? "status" : undefined}
        className={`text-xs ${!isValid || message?.error ? "text-danger" : "text-contrast/70"}`}
      >
        {message?.text ?? hint}
      </p>
    </form>
  );
}
