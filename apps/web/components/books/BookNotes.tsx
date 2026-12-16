"use client";

import { Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { addBookNote, deleteBookNote, updateBookNote } from "@/app/(main)/library/[id]/noteActions";
import { fieldClass } from "@/components/common/fieldStyles";
import { confirmDialog } from "@/components/common/confirmDialog";
import { MAX_NOTE_LENGTH, MAX_NOTE_LOCATION_LENGTH, type BookNoteItem } from "@rainbound/core/books/notes";

import NoteFeatureToggle from "./NoteFeatureToggle";

const dateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", year: "numeric" });

/*
 * Aba Notas da página do livro: várias notas, da mais nova para a mais
 * antiga, cada uma com página ou capítulo opcional e o "Destacar no
 * perfil" (widget "Anotações em destaque"). Fica dentro do
 * <form> do livro, então nada aqui tem `name` (não entra no salvamento
 * automático) e os botões são `type="button"`.
 */
export default function BookNotes({ bookId, initialNotes }: { bookId: number; initialNotes: BookNoteItem[] }) {
  const [notes, setNotes] = useState(initialNotes);
  const [editingId, setEditingId] = useState<number | null>(null);

  return (
    <div className="flex flex-col gap-6">
      <NoteEditor
        submitLabel="Adicionar nota"
        onSubmit={async (input) => {
          const result = await addBookNote(bookId, input);

          if (result.note) setNotes((current) => [result.note, ...current]);

          return result.error;
        }}
      />

      {notes.length === 0 ? (
        <p className="text-center text-sm font-normal text-contrast/60">
          Nenhuma nota ainda. Impressões, trechos marcantes, lembretes: cada um vira uma nota.
        </p>
      ) : (
        <ul className="flex flex-col gap-4">
          {notes.map((note) =>
            editingId === note.id ? (
              <li key={note.id}>
                <NoteEditor
                  initial={note}
                  submitLabel="Salvar"
                  onCancel={() => setEditingId(null)}
                  onSubmit={async (input) => {
                    const result = await updateBookNote(note.id, input);

                    if (result.note) {
                      setNotes((current) => current.map((item) => (item.id === note.id ? result.note : item)));
                      setEditingId(null);
                    }

                    return result.error;
                  }}
                />
              </li>
            ) : (
              <NoteRow
                key={note.id}
                note={note}
                onEdit={() => setEditingId(note.id)}
                onFeaturedChange={(featured) =>
                  setNotes((current) =>
                    current.map((item) =>
                      /* A posição de verdade vem do servidor; aqui só importa estar ou não. */
                      item.id === note.id ? { ...item, featuredPosition: featured ? 0 : null } : item,
                    ),
                  )
                }
                onDeleted={() => setNotes((current) => current.filter((item) => item.id !== note.id))}
              />
            ),
          )}
        </ul>
      )}
    </div>
  );
}

type NoteRowProps = {
  note: BookNoteItem;
  onEdit: () => void;
  onDeleted: () => void;
  onFeaturedChange: (featured: boolean) => void;
};

function NoteRow({ note, onEdit, onDeleted, onFeaturedChange }: NoteRowProps) {
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  async function remove() {
    if (!(await confirmDialog({ title: "Apagar esta nota?", message: "Não dá para desfazer.", confirmLabel: "Apagar" }))) {
      return;
    }

    setError("");
    startTransition(async () => {
      const result = await deleteBookNote(note.id);

      if (result.error) setError(result.error);
      else onDeleted();
    });
  }

  return (
    <li className={`flex flex-col gap-2 border-l-2 border-danger/60 bg-primary px-4 py-3 ${isPending ? "opacity-50" : ""}`}>
      <div className="flex items-center gap-3 text-xs font-normal text-contrast/60">
        {note.location && (
          <span className="bg-darkest px-2 py-0.5 font-medium text-contrast/85">{note.location}</span>
        )}
        <time dateTime={new Date(note.createdAt).toISOString()}>{dateFormatter.format(new Date(note.createdAt))}</time>

        <span className="ml-auto flex gap-1">
          <button
            type="button"
            onClick={onEdit}
            aria-label="Editar nota"
            title="Editar"
            className="flex size-8 cursor-pointer items-center justify-center text-contrast/60 transition-colors hover:text-contrast"
          >
            <Pencil size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={remove}
            disabled={isPending}
            aria-label="Apagar nota"
            title="Apagar"
            className="flex size-8 cursor-pointer items-center justify-center text-contrast/60 transition-colors hover:text-danger disabled:cursor-wait"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </span>
      </div>

      <p className="whitespace-pre-line font-reading text-lg font-normal italic leading-relaxed text-contrast">
        {note.text}
      </p>

      <NoteFeatureToggle
        noteId={note.id}
        featured={note.featuredPosition !== null}
        onChange={onFeaturedChange}
      />

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </li>
  );
}

type NoteEditorProps = {
  initial?: Pick<BookNoteItem, "text" | "location">;
  submitLabel: string;
  /* Devolve a mensagem de erro, se houver. */
  onSubmit: (input: { text: string; location: string }) => Promise<string | undefined>;
  onCancel?: () => void;
};

function NoteEditor({ initial, submitLabel, onSubmit, onCancel }: NoteEditorProps) {
  const [text, setText] = useState(initial?.text ?? "");
  const [location, setLocation] = useState(initial?.location ?? "");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  function submit() {
    setError("");
    startTransition(async () => {
      const message = await onSubmit({ text, location });

      if (message) {
        setError(message);
      } else if (!initial) {
        /* Nota nova adicionada: o campo fica pronto para a próxima. */
        setText("");
        setLocation("");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2">
      <textarea
        aria-label={initial ? "Texto da nota" : "Nova nota"}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          /* Ctrl/Cmd + Enter salva. */
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
            event.preventDefault();
            submit();
          }
        }}
        rows={initial ? 5 : 4}
        maxLength={MAX_NOTE_LENGTH}
        autoFocus={Boolean(initial)}
        placeholder="Impressões, trechos marcantes, lembretes..."
        className={`${fieldClass} align-top font-reading text-lg font-normal italic`}
      />

      <div className="flex flex-wrap items-center gap-2">
        <input
          aria-label="Página ou capítulo (opcional)"
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          onKeyDown={(event) => {
            /* Enter aqui não envia o formulário do livro. */
            if (event.key === "Enter") {
              event.preventDefault();
              submit();
            }
          }}
          maxLength={MAX_NOTE_LOCATION_LENGTH}
          placeholder="Página ou capítulo (opcional)"
          className={`${fieldClass} min-w-0 flex-[1_1_12rem]`}
        />

        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-shelf btn-outline">
            Cancelar
          </button>
        )}

        <button
          type="button"
          onClick={submit}
          disabled={isPending || !text.trim()}
          className="btn-shelf bg-danger text-primary hover:bg-contrast disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isPending ? "Salvando..." : submitLabel}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
