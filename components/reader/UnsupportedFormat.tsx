import Link from "next/link";

import type { FileFormat } from "@/generated/prisma/enums";

/* Formato sem motor de leitura (CBR): explica e leva à página do livro. */
export default function UnsupportedFormat({ bookId, format }: { bookId: number; format: FileFormat }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
      <p className="title-shelf text-3xl">Arquivos {format} não podem ser lidos aqui.</p>

      <p className="max-w-md text-sm text-contrast/50">
        Converta o arquivo para CBZ (por exemplo, com o Calibre) e envie de novo na página do
        livro.
      </p>

      <Link
        href={`/library/${bookId}`}
        className="mt-3 text-sm text-danger underline-offset-4 hover:underline"
      >
        Abrir página do livro
      </Link>
    </div>
  );
}
