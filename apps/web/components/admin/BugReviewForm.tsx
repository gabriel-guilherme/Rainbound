"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { reviewBugReport, type ReportReviewState } from "@/app/(main)/admin/actions";
import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import FormError from "@/components/common/FormError";
import { ReportStatus } from "@rainbound/db/enums";
import { MAX_ADMIN_NOTE } from "@rainbound/core/reports/rules";

/*
 * Revisão de um bug no admin: só a anotação e "Marcar como resolvido"
 * (ou "Reabrir"). Visto não tem botão: acontece ao abrir a aba.
 */
export default function BugReviewForm({
  reportId,
  notified,
  status,
  adminNote,
}: {
  reportId: number;
  /* Quem relatou já recebeu o e-mail de resolvido. */
  notified: boolean;
  status: ReportStatus;
  adminNote: string | null;
}) {
  const [state, action] = useActionState<ReportReviewState, FormData>(reviewBugReport.bind(null, reportId), {});
  const resolved = status !== ReportStatus.OPEN;

  return (
    <form action={action} className="mt-4 flex flex-col gap-3 border-t border-contrast/10 pt-4">
      <div className="flex flex-col">
        <label htmlFor={`bug-${reportId}-note`} className={labelClass}>
          Anotação
        </label>
        <textarea
          id={`bug-${reportId}-note`}
          name="adminNote"
          defaultValue={adminNote ?? ""}
          maxLength={MAX_ADMIN_NOTE}
          rows={2}
          placeholder="Causa, correção, commit..."
          className={fieldClass}
        />
      </div>

      {!resolved && !notified && (
        <p className="text-xs text-contrast/55">Ao marcar como resolvido, quem relatou recebe um e-mail (uma vez só).</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <BugSubmit status={resolved ? ReportStatus.OPEN : ReportStatus.RESOLVED} primary={!resolved}>
          {resolved ? "Reabrir" : "Marcar como resolvido"}
        </BugSubmit>
        <BugSubmit>Salvar anotação</BugSubmit>
        {state.saved && !state.error && <span className="text-sm text-contrast/60">Salvo.</span>}
        <FormError message={state.error} size="xs" />
      </div>
    </form>
  );
}

/* Botão de envio; com `status`, ele vai junto (o React manda o botão que enviou). */
function BugSubmit({
  status,
  primary = false,
  children,
}: {
  status?: ReportStatus;
  primary?: boolean;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      name={status ? "status" : undefined}
      value={status}
      disabled={pending}
      className={`btn-shelf disabled:cursor-wait disabled:opacity-60 ${
        primary ? "bg-danger text-primary hover:bg-contrast" : "btn-outline"
      }`}
    >
      {children}
    </button>
  );
}
