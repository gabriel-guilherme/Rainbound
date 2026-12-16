import type { ReactNode } from "react";

/* Aviso de lista vazia ou sem resultado (Pessoas, Explorar): uma caixa discreta com o texto. */
export default function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="bg-primary px-5 py-4 text-sm text-contrast/75">{children}</p>;
}
