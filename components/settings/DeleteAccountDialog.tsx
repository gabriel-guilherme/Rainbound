"use client";

import { X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import { authClient, describeAuthError } from "@/lib/auth/client";

type DeleteAccountDialogProps = {
  bookCount: number;
  fileCount: number;
};

/*
 * Excluir a conta pedindo a senha. O Better Auth apaga o usuário (o banco
 * leva o resto em cascata) e o hook em lib/auth/server.ts limpa os
 * arquivos no R2 e as capas no Cloudinary.
 */
export default function DeleteAccountDialog(props: DeleteAccountDialogProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn-shelf cursor-pointer text-danger ring-1 ring-inset ring-danger/45 hover:bg-danger/10"
      >
        Excluir conta
      </button>

      {isOpen && <Dialog {...props} onClose={() => setIsOpen(false)} />}
    </>
  );
}

function Dialog({ bookCount, fileCount, onClose }: DeleteAccountDialogProps & { onClose: () => void }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [isPending, setIsPending] = useState(false);

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");

    if (form.get("understood") !== "on") {
      setError("Marque a caixa para confirmar.");
      return;
    }

    if (!password) {
      setError("Digite sua senha.");
      return;
    }

    setError("");
    setIsPending(true);

    const { error: authError } = await authClient.deleteUser({ password });

    if (authError) {
      setError(describeAuthError(authError));
      setIsPending(false);
      return;
    }

    /* O cookie de sessão já foi apagado na resposta. */
    router.replace("/login?conta=excluida");
    router.refresh();
  }

  const books = `${bookCount} ${bookCount === 1 ? "livro" : "livros"}`;
  const files = `${fileCount} ${fileCount === 1 ? "arquivo enviado" : "arquivos enviados"}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="delete-account-title"
      onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] bg-primary p-0 text-contrast shadow-[8px_8px_0_var(--color-shadow)] backdrop:bg-scrim"
    >
      <form onSubmit={handleSubmit} noValidate>
        <div className="flex items-center justify-between gap-3 border-b border-contrast/10 px-5 py-3.5">
          <h2 id="delete-account-title" className="title-shelf text-3xl">
            Excluir sua conta
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Fechar"
            className="flex size-10 cursor-pointer items-center justify-center text-contrast/70 transition-colors hover:bg-contrast/10 hover:text-contrast"
          >
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-col gap-4 p-5">
          <p className="text-sm leading-relaxed text-contrast/80">
            Some tudo, sem volta: {books}
            {fileCount > 0 && ` (com ${files})`}, progresso, notas, marcadores, prateleiras, séries, sequência de
            leitura, quem você segue e quem te segue, curtidas e comentários. Se quiser guardar uma cópia, baixe seus
            dados antes.
          </p>

          <label className="flex cursor-pointer items-start gap-2.5 text-sm">
            <input type="checkbox" name="understood" className="mt-0.5 size-4 cursor-pointer accent-danger" />
            Entendo que a conta e tudo nela serão apagados para sempre.
          </label>

          <div className="flex flex-col">
            <label htmlFor="delete-account-password" className={labelClass}>
              Sua senha
            </label>
            <input
              id="delete-account-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className={fieldClass}
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-danger">
              {error}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-contrast/10 px-5 py-3.5">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="btn-shelf cursor-pointer text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="btn-shelf cursor-pointer bg-danger text-primary hover:bg-contrast disabled:cursor-wait disabled:opacity-60"
          >
            {isPending ? "Excluindo..." : "Excluir minha conta"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
