"use client";

import { Sparkles } from "lucide-react";
import { useState, useTransition } from "react";

import { setNoteFeatured } from "@/app/(main)/library/[id]/noteActions";

/*
 * "Destacar no perfil" de uma anotação: põe ou tira do widget "Anotações
 * em destaque". Controlado por quem usa; volta atrás se der erro.
 */
export default function NoteFeatureToggle({
  noteId,
  featured,
  onChange,
}: {
  noteId: number;
  featured: boolean;
  onChange: (featured: boolean) => void;
}) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function toggle() {
    const next = !featured;

    onChange(next);
    setError("");

    startTransition(async () => {
      try {
        const result = await setNoteFeatured(noteId, next);

        if (result.error) {
          onChange(!next);
          setError(result.error);
        }
      } catch {
        onChange(!next);
        setError("Não foi possível salvar.");
      }
    });
  }

  return (
    <span className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        role="switch"
        aria-checked={featured}
        onClick={toggle}
        disabled={isPending}
        title={
          featured
            ? "Aparece no widget “Anotações em destaque” do seu perfil"
            : "Mostrar no widget “Anotações em destaque” do seu perfil"
        }
        className={`inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-medium transition-colors disabled:cursor-wait ${
          featured
            ? "bg-danger text-primary hover:bg-contrast"
            : "text-contrast/70 ring-1 ring-inset ring-contrast/25 hover:bg-contrast/10 hover:text-contrast"
        }`}
      >
        <Sparkles size={14} aria-hidden="true" />
        {featured ? "Em destaque no perfil" : "Destacar no perfil"}
      </button>

      {error && (
        <span role="alert" className="text-xs text-danger">
          {error}
        </span>
      )}
    </span>
  );
}
