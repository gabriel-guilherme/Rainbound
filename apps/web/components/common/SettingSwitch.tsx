import type { ReactNode } from "react";

type SettingSwitchProps = {
  label: string;
  icon?: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

/* Chave liga/desliga. */
export default function SettingSwitch({
  label,
  icon,
  checked,
  onChange,
}: SettingSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex h-10 w-full cursor-pointer items-center justify-between gap-3 text-sm text-contrast/85 transition-colors hover:text-contrast"
    >
      <span className="flex items-center gap-2">
        {icon && (
          <span aria-hidden="true" className="text-contrast/60">
            {icon}
          </span>
        )}
        {label}
      </span>

      <span
        aria-hidden="true"
        className={[
          "flex h-6 w-11 shrink-0 items-center border-2 p-0.5 transition-colors duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
          checked ? "border-interaction bg-interaction" : "border-contrast/50 bg-contrast/15",
        ].join(" ")}
      >
        <span
          className={[
            "size-4 transition-[translate,background-color] duration-250 ease-[cubic-bezier(0.2,0.8,0.2,1)] motion-reduce:transition-none",
            checked ? "translate-x-5 bg-primary" : "bg-contrast",
          ].join(" ")}
        />
      </span>
    </button>
  );
}
