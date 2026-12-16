import Link from "next/link";

import { DATA_SOURCES, LEGAL_LINKS } from "@rainbound/core/legal/info";

export default function Footer() {
  return (
    <footer className="font-sans relative overflow-hidden bg-primary px-6 py-20 text-contrast sm:px-10 lg:px-16 xl:px-24">
      <div className="mx-auto flex min-h-[70vh] w-full max-w-7xl flex-col items-center justify-center text-center">
        {/* Marca */}
        <div className="flex flex-col items-center gap-5">
          <Link
            href="/"
            className="title-shelf text-lg text-contrast/40 transition-colors hover:text-danger"
          >
            Rainbound
          </Link>

          <h2 className="title-shelf text-balance text-[clamp(3rem,8vw,7.5rem)]">
            Um lugar para
            <br />
            <span className="text-danger italic">cada história.</span>
          </h2>

          <p className="max-w-md font-reading text-[clamp(1.05rem,1.4vw,1.25rem)] italic text-contrast/60">
            Seus livros, suas anotações e o caminho de cada leitura.
          </p>
        </div>

        {/* CTA */}
        <Link
          href="/library"
          className="btn-shelf mt-10 bg-danger text-primary hover:bg-contrast"
        >
          Abrir biblioteca
        </Link>

        {/* Navegação */}
        <nav
          aria-label="Rodapé"
          className="mt-20 flex flex-wrap justify-center gap-x-8 gap-y-4 text-sm text-contrast/50"
        >
          <Link
            href="/"
            className="transition-colors hover:text-contrast"
          >
            Início
          </Link>

          <Link
            href="/library"
            className="transition-colors hover:text-contrast"
          >
            Biblioteca
          </Link>

          <Link
            href="/library/new"
            className="transition-colors hover:text-contrast"
          >
            Adicionar livro
          </Link>
        </nav>

        {/* Rodapé: páginas legais e créditos das fontes da busca */}
        <div className="mt-16 flex flex-col items-center gap-2 text-xs text-contrast/40">
          <nav aria-label="Páginas legais" className="flex flex-wrap justify-center gap-x-5 gap-y-1">
            {LEGAL_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="transition-colors hover:text-contrast">
                {link.label}
              </Link>
            ))}
          </nav>

          <p className="mt-2">
            Dados e capas:{" "}
            {DATA_SOURCES.map((source, index) => (
              <span key={source.name}>
                {index > 0 && (index === DATA_SOURCES.length - 1 ? " e " : ", ")}
                <a
                  href={source.href}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="underline-offset-4 transition-colors hover:text-contrast hover:underline"
                >
                  {source.name}
                </a>
              </span>
            ))}
            .
          </p>

          <span className="mt-2 text-contrast/30">Feito com calma, em dias de chuva.</span>

          <span className="text-contrast/30">© {new Date().getFullYear()} Rainbound</span>
        </div>
      </div>
    </footer>
  );
}
