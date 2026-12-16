import Link from "next/link";

export type SegmentedLink = { key: string; label: string; href: string; active: boolean };

/*
 * Escolha entre poucas opções que trocam a página pela URL, coladas numa
 * moldura (Explorar: obras ou séries, todo mundo ou só quem você segue).
 * No celular ocupa a largura toda, com as opções dividindo o espaço.
 */
export default function SegmentedLinks({ label, options }: { label: string; options: SegmentedLink[] }) {
  return (
    <nav aria-label={label} className="flex w-full shrink-0 ring-1 ring-inset ring-contrast/20 sm:w-auto">
      {options.map((option) => (
        <Link
          key={option.key}
          href={option.href}
          scroll={false}
          aria-current={option.active ? "page" : undefined}
          className={`flex min-h-11 flex-1 items-center justify-center px-4 text-sm transition-colors sm:flex-none ${
            option.active ? "bg-contrast font-semibold text-primary" : "text-contrast/80 hover:bg-primary hover:text-contrast"
          }`}
        >
          {option.label}
        </Link>
      ))}
    </nav>
  );
}
