import Link from "next/link";

import { LEGAL_LINKS, LEGAL_UPDATED_AT } from "@rainbound/core/legal/info";

/*
 * Moldura das páginas legais (Termos, Privacidade): título, data da versão,
 * texto corrido com os estilos de leitura e os links para as outras.
 */
export default function LegalPage({
  eyebrow,
  title,
  current,
  children,
}: {
  eyebrow: string;
  title: string;
  current: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto max-w-3xl px-5 pt-32 pb-24">
      <p className="eyebrow text-sm text-danger">{eyebrow}</p>
      <h1 className="title-shelf mt-3 text-5xl text-contrast sm:text-6xl">{title}</h1>
      <p className="mt-4 text-sm text-contrast/55">Atualizado em {LEGAL_UPDATED_AT}.</p>

      <div className="mt-10 flex flex-col gap-4 font-reading text-[1.08rem] leading-relaxed text-contrast/85 [&_a]:text-danger [&_a]:underline-offset-4 [&_a:hover]:underline [&_h2]:mt-8 [&_h2]:font-sans [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-contrast [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_strong]:text-contrast [&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2">
        {children}
      </div>

      <nav aria-label="Páginas legais" className="mt-16 flex flex-wrap gap-x-6 gap-y-2 border-t border-contrast/10 pt-6 text-sm">
        {LEGAL_LINKS.filter((link) => link.href !== current).map((link) => (
          <Link key={link.href} href={link.href} className="text-contrast/60 transition-colors hover:text-contrast">
            {link.label}
          </Link>
        ))}
      </nav>
    </article>
  );
}
