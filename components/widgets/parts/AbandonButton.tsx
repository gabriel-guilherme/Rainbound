import { abandonBook } from "@/app/(main)/library/[id]/actions";
import ConfirmSubmitButton from "@/components/common/ConfirmSubmitButton";

/* "Abandonar" com confirmação (widget "Parados"). */
export default function AbandonButton({ book }: { book: { id: number; title: string } }) {
  return (
    <form action={abandonBook.bind(null, book.id)}>
      <ConfirmSubmitButton
        message={`Marcar “${book.title}” como abandonado?`}
        detail="O progresso continua salvo."
        danger={false}
        className="btn-shelf btn-outline"
      >
        Abandonar
      </ConfirmSubmitButton>
    </form>
  );
}
