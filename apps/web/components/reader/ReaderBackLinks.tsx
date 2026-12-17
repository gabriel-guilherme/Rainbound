import { ArrowLeft, CloudRainWind } from "lucide-react";
import Link from "next/link";

import { OFFLINE_PATH } from "@rainbound/core/offline/rules";

const linkClass =
  "flex h-10 w-10 items-center justify-center text-contrast/80 transition-colors hover:bg-contrast/10 hover:text-contrast";

/*
 * Lado esquerdo do cabeçalho do leitor: voltar para a estante e para a
 * página inicial (esta só a partir de sm). Offline, volta para os livros
 * no aparelho.
 */
export default function ReaderBackLinks({ offline }: { offline: boolean }) {
  if (offline) {
    return (
      <a
        href={OFFLINE_PATH}
        aria-label="Voltar para os livros no aparelho"
        title="Livros no aparelho"
        className={linkClass}
      >
        <ArrowLeft size={18} strokeWidth={2} />
      </a>
    );
  }

  return (
    <>
      <Link
        href="/library"
        aria-label="Voltar para a biblioteca"
        title="Voltar para a biblioteca"
        className={linkClass}
      >
        <ArrowLeft size={18} strokeWidth={2} />
      </Link>
      <Link
        href="/"
        aria-label="Voltar para a página inicial"
        title="Página inicial"
        className={`${linkClass} max-sm:hidden`}
      >
        <CloudRainWind size={18} strokeWidth={2} />
      </Link>
    </>
  );
}
