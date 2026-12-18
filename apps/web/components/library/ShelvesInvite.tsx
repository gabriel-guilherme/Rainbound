import { Plus } from "lucide-react";

import ShelfDialogButton from "@/components/shelves/ShelfDialogButton";

/*
 * "Prateleiras" ligado sem prateleira nenhuma: no lugar das obras, o
 * convite para criar a primeira. As obras continuam nas abas de tipo, na
 * contagem do cabeçalho (a estante inteira) e com "Prateleiras" desligado.
 */
export default function ShelvesInvite() {
  return (
    <div className="flex flex-col items-center gap-4 border-b-[12px] border-plank bg-primary/40 px-6 py-14 text-center">
      <p className="title-shelf text-3xl text-contrast sm:text-4xl">Nenhuma prateleira ainda</p>
      <p className="max-w-md text-[15px] text-contrast/70">
        Crie prateleiras para juntar livros do seu jeito: para reler, de um autor, de um tema.
      </p>
      <ShelfDialogButton className="btn-shelf mt-2 bg-danger text-primary hover:bg-contrast">
        <Plus size={18} aria-hidden="true" />
        Nova prateleira
      </ShelfDialogButton>
    </div>
  );
}
