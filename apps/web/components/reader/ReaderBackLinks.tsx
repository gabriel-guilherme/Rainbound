import { ArrowLeft, CloudRainWind } from "lucide-react";
import Link from "next/link";

import { OFFLINE_PATH } from "@rainbound/core/offline/rules";

const linkClass = "p-2 transition-colors hover:bg-contrast/10";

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
        className={`${linkClass} text-contrast/80 hover:text-contrast`}
      >
        <ArrowLeft size={20} />
      </a>
    );
  }

  return (
    <>
      <Link
        href="/library"
        aria-label="Voltar para a biblioteca"
        title="Voltar para a biblioteca"
        className={`${linkClass} text-contrast/80 hover:text-contrast`}
      >
        <ArrowLeft size={20} />
      </Link>
      <Link
        href="/"
        aria-label="Voltar para a página inicial"
        title="Página inicial"
        className={`${linkClass} hidden text-contrast/60 hover:text-danger sm:block`}
      >
        <CloudRainWind size={20} />
      </Link>
    </>
  );
}
