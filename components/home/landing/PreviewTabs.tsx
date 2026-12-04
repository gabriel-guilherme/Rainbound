"use client";

/*
 * Abas das prévias interativas da home de visitante (Explorar, Início),
 * no visual das abas do app: a atual com fundo, as outras apagadas.
 */
export default function PreviewTabs<T extends string>({
  label,
  tabs,
  current,
  onChange,
}: {
  label: string;
  tabs: readonly T[];
  current: T;
  onChange: (tab: T) => void;
}) {
  return (
    <div role="tablist" aria-label={label} className="scrollbar-none flex gap-1 overflow-x-auto">
      {tabs.map((tab) => {
        const selected = tab === current;

        return (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab)}
            className={`shrink-0 cursor-pointer px-3 py-1.5 font-display text-base font-bold uppercase tracking-wide transition-colors ${
              selected ? "bg-primary text-contrast" : "text-contrast/50 hover:text-contrast"
            }`}
          >
            {tab}
          </button>
        );
      })}
    </div>
  );
}
