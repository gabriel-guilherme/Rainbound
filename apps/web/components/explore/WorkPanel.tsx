import type { ReactNode } from "react";

/* Caixa dos painéis da página da obra no Explorar: título, linha explicativa opcional e conteúdo. */
export default function WorkPanel({
  id,
  title,
  hint,
  className = "",
  children,
}: {
  id: string;
  title: string;
  hint?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className={`flex flex-col gap-4 bg-primary p-5 sm:p-6 ${className}`}>
      <div>
        <h2 id={id} className="title-shelf text-2xl text-contrast">
          {title}
        </h2>
        {hint && <p className="text-xs text-contrast/65">{hint}</p>}
      </div>

      {children}
    </section>
  );
}
