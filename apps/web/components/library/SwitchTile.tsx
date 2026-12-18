/*
 * Chave liga/desliga em bloco (gaveta de filtros do celular): o nome e,
 * embaixo, "Ligado" ou "Desligado"; ligado, ganha a borda e o fundo verdes.
 */
export default function SwitchTile({
  label,
  checked,
  onChange,
  busy = false,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  busy?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-busy={busy}
      onClick={() => onChange(!checked)}
      className={`flex h-14 cursor-pointer flex-col items-start justify-center gap-0.5 px-3 text-left text-sm font-semibold transition-colors ${
        checked ? "bg-interaction/25 text-contrast ring-2 ring-inset ring-interaction" : "bg-contrast/6 text-contrast hover:bg-contrast/10"
      }`}
    >
      {label}
      <span className={`text-xs font-normal ${checked ? "text-status-read" : "text-contrast/60"}`}>
        {checked ? "Ligado" : "Desligado"}
      </span>
    </button>
  );
}
