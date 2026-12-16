import { fieldClass, labelClass } from "@/components/common/fieldStyles";
import { MAX_READ_URL_LENGTH } from "@rainbound/core/books/readUrl";

/*
 * Link para ler fora do site (livro sem arquivo), no cadastro e na aba
 * Detalhes. Vai como `readUrl`; o servidor confere (core/books/readUrl.ts).
 */
export default function ReadUrlField({ defaultValue }: { defaultValue?: string | null }) {
  return (
    <div className="flex flex-col">
      <label htmlFor="readUrl" className={labelClass}>
        Link para ler (opcional)
      </label>

      <input
        type="url"
        id="readUrl"
        name="readUrl"
        inputMode="url"
        maxLength={MAX_READ_URL_LENGTH}
        defaultValue={defaultValue ?? ""}
        placeholder="https://..."
        className={`${fieldClass} h-10`}
      />

      <span className="mt-1.5 text-xs font-normal text-contrast/55">
        Onde você lê este livro. Abre numa aba nova pela página do livro. Só você vê.
      </span>
    </div>
  );
}
