import Link from "next/link";
import type { ReactNode } from "react";

import FormError from "@/components/common/FormError";

/*
 * Barra fixa no pé da tela dos cadastros (obra e série): o botão de enviar
 * fica sempre à mão. À esquerda, o erro do envio ou, sem ele, uma dica.
 */
export default function FormActionBar({
  error,
  hint,
  cancelHref,
  children,
}: {
  error: string | null | undefined;
  hint: ReactNode;
  cancelHref: string;
  children: ReactNode;
}) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 mt-12 flex flex-wrap items-center justify-end gap-x-6 gap-y-2 bg-primary px-4 py-4 shadow-[0_-6px_0_rgb(0_0_0/0.25)] sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
      {error ? (
        <FormError message={error} className="mr-auto" />
      ) : (
        <p className="mr-auto hidden text-xs text-contrast/60 sm:block">{hint}</p>
      )}

      <Link href={cancelHref} className="text-sm text-contrast/70 transition-colors hover:text-contrast">
        Cancelar
      </Link>

      {children}
    </div>
  );
}
