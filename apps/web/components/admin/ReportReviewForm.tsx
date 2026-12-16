"use client";

import { useActionState } from "react";

import { reviewReport, type ReportReviewState } from "@/app/(main)/admin/actions";
import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import FormError from "@/components/common/FormError";
import { SubmitButton } from "@/components/common/SubmitButton";
import SelectMenu from "@/components/common/SelectMenu";
import { ReportStatus } from "@rainbound/db/enums";
import { MAX_ADMIN_NOTE, REPORT_STATUS_LABEL } from "@rainbound/core/reports/rules";

/* Decisão de uma denúncia no admin: status, conta responsável e anotação. */
export default function ReportReviewForm({
  reportId,
  notified,
  status,
  target,
  adminNote,
}: {
  reportId: number;
  /* Quem denunciou já recebeu a decisão por e-mail. */
  notified: boolean;
  status: ReportStatus;
  target: string | null;
  adminNote: string | null;
}) {
  const [state, action] = useActionState<ReportReviewState, FormData>(reviewReport.bind(null, reportId), {});

  return (
    <form action={action} className="mt-4 grid gap-3 border-t border-contrast/10 pt-4 sm:grid-cols-[10rem_minmax(0,1fr)]">
      <div className="flex flex-col">
        <label htmlFor={`report-${reportId}-status`} className={labelClass}>
          Status
        </label>
        <SelectMenu
          id={`report-${reportId}-status`}
          name="status"
          options={Object.values(ReportStatus).map((value) => ({ value, label: REPORT_STATUS_LABEL[value] }))}
          defaultValue={status}
          wrapperClassName="flex w-full"
          className={`${fieldClass} h-10`}
        />
      </div>

      <div className="flex flex-col">
        <label htmlFor={`report-${reportId}-target`} className={labelClass}>
          Conta responsável <span className="normal-case tracking-normal text-contrast/50">(reincidência)</span>
        </label>
        <input
          id={`report-${reportId}-target`}
          name="target"
          type="text"
          defaultValue={target ? `@${target}` : ""}
          placeholder="@usuario"
          autoCapitalize="none"
          spellCheck={false}
          className={`${fieldClass} h-10`}
        />
      </div>

      <div className="flex flex-col sm:col-span-2">
        <label htmlFor={`report-${reportId}-note`} className={labelClass}>
          Anotação
        </label>
        <textarea
          id={`report-${reportId}-note`}
          name="adminNote"
          defaultValue={adminNote ?? ""}
          maxLength={MAX_ADMIN_NOTE}
          rows={2}
          placeholder="O que foi feito (arquivo removido, conta avisada...)"
          className={fieldClass}
        />
      </div>

      {!notified && (
        <p className="text-xs text-contrast/55 sm:col-span-2">
          Ao salvar como Resolvida ou Descartada, quem denunciou recebe um e-mail com a decisão (uma vez só).
        </p>
      )}

      <div className="flex items-center gap-4 sm:col-span-2">
        <SubmitButton className="">Salvar</SubmitButton>
        {state.saved && !state.error && <span className="text-sm text-contrast/60">Salvo.</span>}
        <FormError message={state.error} size="xs" />
      </div>
    </form>
  );
}
