import Link from "next/link";

const MODES = [
  { id: "obra", label: "Obra", href: "/library/new?modo=obra" },
  { id: "serie", label: "Série", href: "/library/new?modo=serie" },
] as const;

export default function AddModeTabs({ current }: { current: (typeof MODES)[number]["id"] }) {
  return (
    <nav aria-label="O que adicionar" className="mb-6 grid w-full grid-cols-2 gap-0.5 border border-contrast/15 bg-darkest p-0.5 sm:mb-0 sm:inline-flex sm:w-auto">
      {MODES.map((mode) => (
        <Link
          key={mode.id}
          href={mode.href}
          aria-current={mode.id === current ? "page" : undefined}
          className={`px-3 py-2 text-center text-sm transition-colors ${
            mode.id === current ? "bg-contrast font-semibold text-primary" : "text-contrast/70 hover:text-contrast"
          }`}
        >
          {mode.label}
        </Link>
      ))}
    </nav>
  );
}
