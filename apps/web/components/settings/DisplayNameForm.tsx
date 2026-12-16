"use client";

import { useState, useTransition } from "react";

import { updateDisplayName } from "@/app/profile/actions";
import { MAX_DISPLAY_NAME_LENGTH, parseDisplayName } from "@rainbound/core/profile/rules";

export default function DisplayNameForm({ name, username }: { name: string; username: string }) {
  const [input, setInput] = useState(name);
  const [saved, setSaved] = useState(name);
  const [message, setMessage] = useState<{ text: string; error: boolean } | null>(null);
  const [isPending, startTransition] = useTransition();

  const parsed = parseDisplayName(input);
  const isValid = parsed !== undefined;
  const changed = (parsed ?? username) !== saved;

  function save(event: React.FormEvent) {
    event.preventDefault();
    setMessage(null);

    startTransition(async () => {
      const result = await updateDisplayName(input);

      if (result.error || !result.name) {
        setMessage({ text: result.error ?? "Não deu para salvar o nome.", error: true });
        return;
      }

      setSaved(result.name);
      setInput(result.name);
      setMessage({ text: "Pronto: nome atualizado.", error: false });
    });
  }

  const hint = !isValid
    ? `O nome pode ter até ${MAX_DISPLAY_NAME_LENGTH} caracteres.`
    : parsed === null
      ? `Vazio, aparece o seu nome de usuário (${username}).`
      : "Aparece no seu perfil, nas listas de pessoas e na atividade, junto com o @.";

  return (
    <form onSubmit={save} className="flex flex-col gap-2 px-5 py-5 sm:px-6">
      <label htmlFor="settings-display-name" className="text-xs uppercase tracking-widest text-contrast/75">
        Nome de exibição
      </label>

      <div className="flex flex-wrap gap-3">
        <input
          id="settings-display-name"
          value={input}
          onChange={(event) => {
            setInput(event.target.value);
            setMessage(null);
          }}
          autoComplete="nickname"
          maxLength={MAX_DISPLAY_NAME_LENGTH + 10}
          aria-invalid={!isValid}
          aria-describedby="settings-display-name-hint"
          className="min-w-0 flex-[1_1_16rem] border border-contrast/20 bg-darkest px-3 py-2 text-contrast outline-none focus:border-interaction aria-invalid:border-danger"
        />

        <button
          type="submit"
          disabled={!changed || !isValid || isPending}
          className="btn-shelf bg-danger text-primary hover:bg-contrast disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? "Salvando..." : "Salvar"}
        </button>
      </div>

      <p
        id="settings-display-name-hint"
        role={message ? "status" : undefined}
        className={`text-xs ${!isValid || message?.error ? "text-danger" : "text-contrast/70"}`}
      >
        {message?.text ?? hint}
      </p>
    </form>
  );
}
