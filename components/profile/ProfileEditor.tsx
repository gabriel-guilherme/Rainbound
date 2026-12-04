"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";

import { updateBio } from "@/app/profile/actions";
import { MAX_BIO_LENGTH, parseBio } from "@/lib/profile/rules";

type ProfileEditorProps = {
  bio: string | null;
};

/*
 * "Editar bio" no próprio perfil: a frase de apresentação (bio). Avatar, nome
 * de usuário e privacidade ficam nas Configurações (/configuracoes).
 */
export default function ProfileEditor({ bio }: ProfileEditorProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="btn-shelf cursor-pointer bg-darkest/25 text-current hover:bg-darkest/45"
      >
        Editar bio
      </button>

      {isOpen && <ProfileDialog bio={bio} onClose={() => setIsOpen(false)} />}
    </>
  );
}

/* Montado só enquanto aberto: sempre começa do que está salvo. */
function ProfileDialog({ bio, onClose }: ProfileEditorProps & { onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [bioInput, setBioInput] = useState(bio ?? "");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  const isBioValid = parseBio(bioInput) !== undefined;

  function save() {
    setError("");

    startTransition(async () => {
      const result = await updateBio(bioInput);

      if (result.error) {
        setError(result.error);
        return;
      }

      dialogRef.current?.close();
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="profile-editor-title"
      onClose={onClose}
      className="m-auto w-[min(32rem,calc(100vw-2rem))] bg-primary p-0 text-contrast shadow-[8px_8px_0_var(--color-shadow)] backdrop:bg-scrim"
    >
      <div className="flex items-center justify-between gap-3 border-b border-contrast/10 px-5 py-3.5">
        <h2 id="profile-editor-title" className="title-shelf text-3xl">
          Editar bio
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
        <div className="flex flex-col gap-1.5">
          {/* O título da janela já diz "Editar bio"; o rótulo fica só para leitores de tela. */}
          <label htmlFor="profile-bio" className="sr-only">
            Bio
          </label>
          <textarea
            id="profile-bio"
            value={bioInput}
            onChange={(event) => setBioInput(event.target.value)}
            rows={3}
            aria-invalid={!isBioValid}
            aria-describedby="profile-bio-count"
            placeholder="Uma frase sobre o que você gosta de ler"
            className="resize-none border border-contrast/20 bg-darkest px-3 py-2 font-reading text-lg italic text-contrast outline-none placeholder:not-italic placeholder:text-contrast/40 focus:border-interaction aria-invalid:border-danger"
          />
          <p
            id="profile-bio-count"
            className={`text-right text-xs tabular-nums ${isBioValid ? "text-contrast/60" : "text-danger"}`}
          >
            {bioInput.trim().length}/{MAX_BIO_LENGTH}
          </p>
        </div>

        <p className="text-sm text-contrast/70">
          Avatar, nome de usuário e perfil público ficam nas{" "}
          <Link href="/configuracoes" className="text-contrast underline underline-offset-4 hover:text-interaction">
            Configurações
          </Link>
          .
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-end gap-2 border-t border-contrast/10 px-5 py-3.5">
        {error && (
          <p role="alert" className="mr-auto text-sm text-danger">
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          className="btn-shelf cursor-pointer text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={save}
          disabled={!isBioValid || isPending}
          className="btn-shelf cursor-pointer bg-danger text-primary hover:bg-contrast disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? "Salvando..." : "Salvar"}
        </button>
      </div>
    </dialog>
  );
}
