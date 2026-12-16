"use client";

type SegmentedControlProps<T extends string> = {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
};

export default function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: SegmentedControlProps<T>) {
  return (
    <div role="radiogroup" aria-label={label} className="flex h-[38px] gap-0.5 border border-contrast/15 bg-darkest p-0.5">
      {options.map((option) => {
        const isCurrent = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={isCurrent}
            onClick={() => onChange(option.value)}
            className={`flex cursor-pointer items-center px-3 text-sm transition-colors ${
              isCurrent ? "bg-contrast text-primary" : "text-contrast/60 hover:text-contrast"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
