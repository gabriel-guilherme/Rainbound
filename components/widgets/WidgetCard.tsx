import Link from "next/link";
import type { ReactNode } from "react";

type WidgetCardProps = {
  title?: string;
  /* Atalho à direita do título (ex.: "Ver todos"). */
  action?: { href: string; label: string };
  /* Botão à direita do título, no lugar do atalho (ex.: "Arrumar", que abre uma janela). */
  headerButton?: ReactNode;
  /* Nome da seção para leitores de tela quando não há título visível. */
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
};

/* Moldura comum dos widgets do Início. */
export default function WidgetCard({
  title,
  action,
  headerButton,
  ariaLabel,
  className = "",
  children,
}: WidgetCardProps) {
  return (
    <section
      aria-label={title ? undefined : ariaLabel}
      className={`flex h-full flex-col gap-4 bg-primary p-5 ${className}`}
    >
      {(title || action || headerButton) && (
        <div className="flex items-baseline justify-between gap-3">
          {title && <h2 className="title-shelf text-3xl text-contrast">{title}</h2>}

          {action && (
            <Link
              href={action.href}
              className="shrink-0 text-xs uppercase tracking-widest text-contrast/55 hover:text-danger"
            >
              {action.label}
            </Link>
          )}

          {headerButton}
        </div>
      )}

      {children}
    </section>
  );
}
