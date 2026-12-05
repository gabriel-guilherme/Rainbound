"use client";

import { useActionState, useState } from "react";

import { submitReport, type ReportFormState } from "@/app/(main)/denunciar/actions";
import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import FormError from "@/components/common/FormError";
import { SubmitButton } from "@/components/common/SubmitButton";
import { ReportKind } from "@/generated/prisma/enums";
import {
  MAX_REPORT_DESCRIPTION,
  MAX_REPORT_NAME,
  MAX_REPORT_URL,
  REPORT_KIND_OPTIONS,
} from "@/lib/reports/rules";

/*
 * Formulário de denúncia. Logado, nome e e-mail vêm da conta; visitante
 * informa os dois (é por eles que a resposta chega).
 */
export default function ReportForm({ account, initialUrl }: { account: string | null; initialUrl: string }) {
  const [state, action] = useActionState<ReportFormState, FormData>(submitReport, {});
  const [kind, setKind] = useState<ReportKind | null>(null);

  if (state.sent) {
    return (
      <div role="status" className="border-l-[6px] border-interaction bg-primary px-5 py-4">
        <p className="font-semibold text-contrast">Denúncia recebida.</p>
        <p className="mt-1 text-contrast/70">
          Ela será analisada e, se precisar, entraremos em contato pelo e-mail informado. Obrigado por avisar.
        </p>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-2">
        <legend className={labelClass}>Tipo</legend>
        {REPORT_KIND_OPTIONS.map((option) => (
          <label
            key={option.value}
            className="flex cursor-pointer items-start gap-3 border border-contrast/15 bg-darkest px-4 py-3 transition-colors hover:border-contrast/30 has-checked:border-interaction"
          >
            <input
              type="radio"
              name="kind"
              value={option.value}
              required
              onChange={() => setKind(option.value)}
              className="mt-1 size-4 shrink-0 accent-interaction"
            />
            <span>
              <span className="block font-medium text-contrast">{option.label}</span>
              <span className="block text-sm text-contrast/60">{option.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="flex flex-col">
        <label htmlFor="report-url" className={labelClass}>
          Endereço do conteúdo <span className="normal-case tracking-normal text-contrast/50">(se houver)</span>
        </label>
        <input
          id="report-url"
          name="url"
          type="text"
          inputMode="url"
          defaultValue={initialUrl}
          maxLength={MAX_REPORT_URL}
          placeholder="https://… (perfil, atividade, obra do Explorar)"
          className={`${fieldClass} h-12`}
        />
      </div>

      <div className="flex flex-col">
        <label htmlFor="report-description" className={labelClass}>
          O que aconteceu
        </label>
        <textarea
          id="report-description"
          name="description"
          required
          minLength={10}
          maxLength={MAX_REPORT_DESCRIPTION}
          rows={6}
          aria-describedby="report-description-hint"
          className={fieldClass}
        />
        <p id="report-description-hint" className="mt-1.5 text-xs text-contrast/50">
          {kind === ReportKind.COPYRIGHT
            ? "Diga qual é a obra, quem é o titular dos direitos e onde ela aparece sem autorização."
            : "Descreva o problema com o máximo de detalhes que puder."}
        </p>
      </div>

      {kind === ReportKind.COPYRIGHT && (
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-contrast/80">
          <input name="rightsHolder" type="checkbox" required className="mt-1 size-4 shrink-0 accent-interaction" />
          <span>
            Declaro, de boa-fé, que sou o titular dos direitos desta obra ou estou autorizado a agir em nome
            dele, e que as informações desta denúncia são verdadeiras.
          </span>
        </label>
      )}

      {account ? (
        <p className="text-sm text-contrast/60">
          Enviando como <strong className="text-contrast">@{account}</strong>; a resposta vai para o e-mail da sua conta.
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col">
            <label htmlFor="report-name" className={labelClass}>
              Seu nome
            </label>
            <input id="report-name" name="name" type="text" autoComplete="name" required maxLength={MAX_REPORT_NAME} className={`${fieldClass} h-12`} />
          </div>
          <div className="flex flex-col">
            <label htmlFor="report-email" className={labelClass}>
              Seu e-mail
            </label>
            <input id="report-email" name="email" type="email" autoComplete="email" required className={`${fieldClass} h-12`} />
          </div>
        </div>
      )}

      {/* Isca para robôs: escondida de pessoas e leitores de tela. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />

      <FormError message={state.error} />

      <SubmitButton pendingLabel="Enviando..." className="self-start">
        Enviar denúncia
      </SubmitButton>
    </form>
  );
}
