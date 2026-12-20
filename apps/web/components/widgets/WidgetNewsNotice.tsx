"use client";

import { Sparkles, X } from "lucide-react";
import { useState, useTransition } from "react";

import { dismissWidgetNews } from "@/app/preferences/actions";
import { WIDGET_INFO } from "@rainbound/core/widgets/dashboardLayout";
import { WIDGET_NEWS } from "@rainbound/core/widgets/widgetNews";

/* Nomes citados no aviso; o resto vira "e mais N". */
const NAMED = 3;

/*
 * Aviso de widgets novos na home (core/widgets/widgetNews.ts), acima dos widgets.
 * "Entendi" esconde na hora e grava na conta: não volta em nenhum
 * aparelho até a próxima atualização.
 */
export default function WidgetNewsNotice() {
  const [isOpen, setIsOpen] = useState(true);
  const [, startTransition] = useTransition();

  if (!isOpen) return null;

  const names = WIDGET_NEWS.widgets.map((widget) => WIDGET_INFO[widget].label);
  const rest = names.length - NAMED;

  function dismiss() {
    setIsOpen(false);
    startTransition(() => dismissWidgetNews(WIDGET_NEWS.id));
  }

  return (
    <div role="status" className="flex items-start gap-3 border-l-4 border-danger bg-primary px-4 py-3">
      <Sparkles size={18} aria-hidden="true" className="mt-0.5 shrink-0 text-danger" />

      <p className="min-w-0 flex-1 text-sm text-contrast/85">
        <strong className="font-semibold text-contrast">
          {names.length === 1 ? "Widget novo" : `${names.length} widgets novos`}:
        </strong>{" "}
        {names.slice(0, NAMED).join(", ")}
        {rest > 0 && ` e mais ${rest}`}. Coloque pelo &quot;Editar widgets&quot; (os novos têm o selo
        &quot;Novo&quot;).
      </p>

      <button
        type="button"
        onClick={dismiss}
        aria-label="Dispensar aviso de widgets novos"
        title="Entendi"
        className="flex size-7 shrink-0 cursor-pointer items-center justify-center text-contrast/60 transition-colors hover:text-contrast"
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
