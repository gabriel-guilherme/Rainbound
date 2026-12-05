"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

/*
 * "Voltar" pelo histórico. Com `fallbackHref`, a página aberta direto
 * (link compartilhado, aba nova: sem página anterior) vai para ele em vez
 * de não fazer nada. O BackLink é o mesmo visual com destino fixo.
 */
export default function BackButton({
  fallbackHref,
  className = "mb-6",
}: {
  fallbackHref?: string;
  className?: string;
}) {
  const router = useRouter();

  function goBack() {
    if (fallbackHref && window.history.length <= 1) {
      router.push(fallbackHref);
    } else {
      router.back();
    }
  }

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Voltar para a página anterior"
      className={`inline-flex cursor-pointer items-center gap-2 self-start py-1 pr-2 text-sm uppercase tracking-widest text-contrast/60 transition-colors hover:text-danger ${className}`}
    >
      <ArrowLeft size={22} aria-hidden="true" />
      Voltar
    </button>
  );
}
