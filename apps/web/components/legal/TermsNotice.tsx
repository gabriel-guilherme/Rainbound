import Link from "next/link";

import { acceptTerms } from "@/app/(main)/termos/actions";
import { SubmitButton } from "@/components/common/SubmitButton";
import { MINIMUM_AGE } from "@rainbound/core/legal/info";

/*
 * Aviso preso embaixo da tela para quem ainda não aceitou a versão atual
 * dos Termos e da Política (contas de antes deles ou depois de uma mudança).
 */
export default function TermsNotice({ isUpdate }: { isUpdate: boolean }) {
  return (
    <aside
      aria-label="Termos de Uso"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-contrast/15 bg-panel px-5 py-4"
    >
      <form action={acceptTerms} className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
        <p className="text-sm leading-relaxed text-contrast/85">
          {isUpdate ? "Atualizamos os " : "O Rainbound agora tem "}
          <Link href="/termos" className="text-danger underline-offset-4 hover:underline">
            Termos de Uso
          </Link>{" "}
          e a{" "}
          <Link href="/privacidade" className="text-danger underline-offset-4 hover:underline">
            Política de Privacidade
          </Link>
          . Para continuar, confirme que tem {MINIMUM_AGE} anos ou mais e que aceita os dois.
        </p>
        <SubmitButton pendingLabel="Salvando..." className="shrink-0 self-start sm:self-auto">
          Tenho {MINIMUM_AGE}+ e aceito
        </SubmitButton>
      </form>
    </aside>
  );
}
