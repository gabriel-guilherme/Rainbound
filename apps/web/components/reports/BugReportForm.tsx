"use client";

import { useActionState, useEffect, useState } from "react";

import { submitBugReport, type BugReportFormState } from "@/app/(main)/relatar-bug/actions";
import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import FormError from "@/components/common/FormError";
import { SubmitButton } from "@/components/common/SubmitButton";
import { MAX_REPORT_DESCRIPTION, MAX_REPORT_URL } from "@rainbound/core/reports/rules";

function describeDevice() {
  return `${navigator.userAgent} · tela ${window.innerWidth}×${window.innerHeight}`;
}

/*
 * Formulário de relato de bug. A página onde estava vem do link do menu
 * (`?url=`); o navegador e a tela vão num campo escondido.
 */
export default function BugReportForm({ initialUrl }: { initialUrl: string }) {
  const [state, action] = useActionState<BugReportFormState, FormData>(submitBugReport, {});
  const [device, setDevice] = useState("");

  useEffect(() => {
    setDevice(describeDevice());
  }, []);

  if (state.sent) {
    return (
      <div role="status" className="border-l-[6px] border-interaction bg-primary px-5 py-4">
        <p className="font-semibold text-contrast">Relato recebido.</p>
        <p className="mt-1 text-contrast/70">
          Obrigado por avisar! Quando o problema for resolvido, você recebe um e-mail.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-6">
      <div className="flex flex-col">
        <label htmlFor="bug-url" className={labelClass}>
          Onde aconteceu <span className="normal-case tracking-normal text-contrast/50">(se souber)</span>
        </label>
        <input
          id="bug-url"
          name="url"
          type="text"
          defaultValue={initialUrl}
          maxLength={MAX_REPORT_URL}
          placeholder="Página ou endereço"
          className={`${fieldClass} h-12`}
        />
      </div>

      <div className="flex flex-col">
        <label htmlFor="bug-description" className={labelClass}>
          O que aconteceu
        </label>
        <textarea
          id="bug-description"
          name="description"
          required
          minLength={10}
          maxLength={MAX_REPORT_DESCRIPTION}
          rows={6}
          aria-describedby="bug-description-hint"
          className={fieldClass}
        />
        <p id="bug-description-hint" className="mt-1.5 text-xs text-contrast/50">
          O que você fez, o que esperava e o que aconteceu. Mensagens de erro ajudam muito.
        </p>
      </div>

      <input type="hidden" name="device" value={device} />

      <p className="text-sm text-contrast/60">
        Junto vão o navegador e o tamanho da tela, para ajudar a reproduzir o problema.
      </p>

      <FormError message={state.error} />

      <SubmitButton pendingLabel="Enviando..." className="self-start">
        Enviar relato
      </SubmitButton>
    </form>
  );
}
