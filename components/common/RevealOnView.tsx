"use client";

import { useEffect, useRef, type ReactNode } from "react";

/*
 * Guarda a entrada em sequência dos itens (.reveal-item, com --i) para
 * quando o bloco chegar na tela. Os que já estão à vista entram ao
 * carregar (.shelf-item-in, em CSS, antes da hidratação); os que estão
 * mais abaixo ficam escondidos (data-pending) e entram ao aparecer
 * (data-revealed). Sem JavaScript, tudo fica à vista.
 */
export default function RevealOnView({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;

    if (!element || element.getBoundingClientRect().top < window.innerHeight) return;

    element.dataset.pending = "";

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;

        delete element.dataset.pending;
        element.dataset.revealed = "";
        observer.disconnect();
      },
      { rootMargin: "0px 0px -10% 0px" },
    );

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
