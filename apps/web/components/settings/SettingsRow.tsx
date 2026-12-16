import type { ReactNode } from "react";

type SettingsRowProps = {
  label: string;
  hint?: string;
  /* Controle à direita (no celular, embaixo). */
  children: ReactNode;
};

export default function SettingsRow({ label, hint, children }: SettingsRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-6">
      <div className="min-w-0">
        <p className="text-contrast">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-contrast/70">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
