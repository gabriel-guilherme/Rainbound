import Link from "next/link";
import { ArrowRight } from "lucide-react";

import BackButton from "@/components/common/BackButton";

const SERIES_SPINES = Array.from({ length: 5 }, () => "bg-spine-sand");

const OPTIONS = [
  {
    href: "/library/new?modo=obra",
    title: "Obra",
    text: "Um livro, quadrinho ou mangá avulso.",
    spines: ["bg-spine-umber"],
  },
  {
    href: "/library/new?modo=serie",
    title: "Série",
    text: "Vários volumes de uma vez, já numerados e em ordem.",
    spines: SERIES_SPINES,
  },
];

/*
 * Primeira tela do "+": escolher entre cadastrar uma obra ou uma série
 * (`/library/new` sem `?modo=`).
 */
export default function AddChooser() {
  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-32 sm:px-6 lg:px-10">
      <BackButton />

      <h1 className="title-shelf text-5xl text-contrast sm:text-7xl">Adicionar</h1>
      <p className="mt-2 text-contrast/70">O que vai para a estante?</p>

      <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
        {OPTIONS.map((option) => (
          <li key={option.title}>
            <Link
              href={option.href}
              className="group flex h-full flex-col gap-6 border-2 border-contrast/15 bg-darkest/30 p-6 transition-colors hover:border-contrast hover:bg-darkest/50 sm:p-8"
            >
              <span aria-hidden="true" className="flex h-32 items-end gap-1 border-b-4 border-primary sm:h-40">
                {option.spines.map((color, index) => (
                  <span
                    key={index}
                    className={`flex w-7 items-end justify-center pb-2 font-display text-sm font-extrabold text-primary/70 shadow-[inset_-3px_0_0_rgb(0_0_0/0.15)] transition-transform group-hover:-translate-y-1 sm:w-9 ${color}`}
                    style={{ height: `${option.spines.length > 1 ? 82 + (index % 2) * 4 : 92}%`, transitionDelay: `${index * 30}ms` }}
                  >
                    {option.spines.length > 1 && index + 1}
                  </span>
                ))}
              </span>

              <span className="flex flex-col gap-1.5">
                <span className="flex items-center justify-between gap-3">
                  <span className="title-shelf text-5xl text-contrast">{option.title}</span>
                  <ArrowRight
                    size={28}
                    aria-hidden="true"
                    className="text-contrast/50 transition-[color,transform] group-hover:translate-x-1 group-hover:text-contrast"
                  />
                </span>
                <span className="text-sm text-contrast/70">{option.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
