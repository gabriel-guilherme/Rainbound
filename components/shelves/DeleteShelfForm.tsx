import { deleteShelf } from "@/app/(main)/library/shelves/actions";
import ConfirmSubmitButton from "@/components/common/ConfirmSubmitButton";

/* Rodapé da prateleira aberta: excluir (os livros continuam na estante). */
export default function DeleteShelfForm({ shelf }: { shelf: { id: number; name: string } }) {
  return (
    <div className="mt-14 flex flex-wrap items-center gap-4 border-t-[12px] border-primary pt-6">
      <form action={deleteShelf}>
        <input type="hidden" name="id" value={shelf.id} />
        <ConfirmSubmitButton
          message={`Excluir a prateleira "${shelf.name}"? Os livros continuam na estante.`}
          className="btn-shelf text-danger ring-1 ring-inset ring-danger/45 hover:bg-danger/10"
        >
          Excluir prateleira
        </ConfirmSubmitButton>
      </form>
      <span className="text-sm text-contrast/50">Os livros continuam na estante.</span>
    </div>
  );
}
