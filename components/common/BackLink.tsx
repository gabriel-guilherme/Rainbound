import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";

/*
 * "Voltar" com destino fixo (a estante, o Explorar, a vitrine): seta e
 * texto em maiúsculas, esmaecido, rosa no hover. O BackButton é o mesmo
 * visual, mas volta pelo histórico.
 */
export default function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2 self-start py-1 pr-2 text-sm uppercase tracking-widest text-contrast/60 transition-colors hover:text-danger"
    >
      <ArrowLeft size={22} aria-hidden="true" />
      {children}
    </Link>
  );
}
