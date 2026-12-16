"use client";

import { useState, useTransition } from "react";

import { saveEnabledTutorials } from "@/app/preferences/actions";
import SettingSwitch from "@/components/common/SettingSwitch";
import { TUTORIAL_IDS, TUTORIALS, type TutorialId } from "@rainbound/core/tutorials/rules";

/*
 * Configurações → Tutoriais: cada tutorial ligado abre de novo na próxima
 * visita à página dele. Os vistos (concluídos ou pulados) ficam
 * desligados. Cada mudança salva na hora.
 */
export default function TutorialSettings({ seen }: { seen: TutorialId[] }) {
  const [enabled, setEnabled] = useState<TutorialId[]>(() => TUTORIAL_IDS.filter((id) => !seen.includes(id)));
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function save(next: TutorialId[]) {
    const previous = enabled;

    setEnabled(next);
    setError("");

    startTransition(async () => {
      try {
        await saveEnabledTutorials(next);
      } catch {
        setEnabled(previous);
        setError("Não foi possível salvar. Tente de novo.");
      }
    });
  }

  const allOn = enabled.length === TUTORIAL_IDS.length;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
        <p className="text-sm text-contrast/70">
          {enabled.length === 0
            ? "Nenhum tutorial ligado."
            : `${enabled.length} de ${TUTORIAL_IDS.length} ligados.`}
        </p>
        <button
          type="button"
          onClick={() => save(allOn ? [] : TUTORIAL_IDS)}
          disabled={isPending}
          className="btn-shelf btn-outline"
        >
          {allOn ? "Desligar todos" : "Ligar todos"}
        </button>
      </div>

      {TUTORIALS.map((tutorial) => {
        const checked = enabled.includes(tutorial.id);

        return (
          <div key={tutorial.id} className="flex flex-col gap-1 px-5 py-4 sm:px-6">
            <SettingSwitch
              label={tutorial.label}
              checked={checked}
              onChange={(next) =>
                save(next ? [...enabled, tutorial.id] : enabled.filter((id) => id !== tutorial.id))
              }
            />
            <p className="text-xs text-contrast/70">{tutorial.description}</p>
          </div>
        );
      })}

      {error && (
        <p role="alert" className="px-5 py-4 text-sm text-danger sm:px-6">
          {error}
        </p>
      )}
    </>
  );
}
