import {
  removeReportedComment,
  removeReportedCover,
  removeReportedFile,
  resetReportedProfile,
  suspendReportedUser,
} from "@/app/(main)/admin/moderationActions";
import ConfirmSubmitButton from "@/components/common/ConfirmSubmitButton";
import { AccountStatus, Role } from "@/generated/prisma/enums";
import { commentIdFromUrl } from "@/lib/reports/moderation";
import { prisma } from "@/lib/services/prisma";

const smallButton =
  "cursor-pointer border border-contrast/25 px-2.5 py-1 text-xs text-contrast transition-colors hover:border-danger hover:text-danger";

/* Livros listados por conta (os com arquivo ou capa), por ordem de título. */
const BOOKS_LIMIT = 200;

/*
 * Ferramentas de remoção de uma denúncia: o comentário citado no endereço
 * e, com a conta responsável definida, os livros dela (arquivo e capa), o
 * perfil e a suspensão. Tudo pede confirmação e fica anotado na denúncia.
 */
export default async function ReportModeration({
  reportId,
  url,
  target,
}: {
  reportId: number;
  url: string | null;
  target: { id: string; username: string | null } | null;
}) {
  const commentId = commentIdFromUrl(url);

  const [comment, account, books] = await Promise.all([
    commentId
      ? prisma.activityComment.findUnique({
          where: { id: commentId },
          select: { id: true, body: true, user: { select: { username: true } } },
        })
      : null,
    target
      ? prisma.user.findUnique({ where: { id: target.id }, select: { status: true, role: true, bio: true } })
      : null,
    target
      ? prisma.book.findMany({
          where: { userId: target.id, OR: [{ filePath: { not: null } }, { coverUrl: { not: null } }] },
          orderBy: { title: "asc" },
          take: BOOKS_LIMIT,
          select: { id: true, title: true, filePath: true, coverUrl: true, coverPublicId: true },
        })
      : [],
  ]);

  if (!comment && !target) {
    return (
      <p className="mt-3 text-xs text-contrast/50">
        Para remover conteúdo de uma conta, informe a conta responsável e salve.
      </p>
    );
  }

  return (
    <details className="mt-4 border border-contrast/10 bg-darkest/60 px-4 py-3">
      <summary className="cursor-pointer text-sm font-medium text-contrast">Remover conteúdo</summary>

      <div className="mt-3 flex flex-col gap-5">
        {comment && (
          <div className="flex flex-col gap-2">
            <p className="eyebrow text-[11px] text-contrast/55">Comentário citado</p>
            <p className="text-sm text-contrast/85">
              <strong>@{comment.user.username}:</strong> {comment.body}
            </p>
            <form action={removeReportedComment.bind(null, reportId, comment.id)}>
              <ConfirmSubmitButton message="Apagar este comentário e as respostas dele?" className={smallButton}>
                Apagar comentário
              </ConfirmSubmitButton>
            </form>
          </div>
        )}

        {commentId && !comment && <p className="text-xs text-contrast/50">O comentário citado já foi apagado.</p>}

        {target && account && (
          <>
            <div className="flex flex-col gap-2">
              <p className="eyebrow text-[11px] text-contrast/55">Conta @{target.username}</p>
              {account.role === Role.ADMIN ? (
                <p className="text-xs text-contrast/50">É a conta do admin.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <form action={resetReportedProfile.bind(null, reportId, target.id)}>
                    <ConfirmSubmitButton
                      message={`Limpar o perfil de @${target.username}?`}
                      detail="Nome de exibição, apresentação e avatar voltam ao padrão."
                      confirmLabel="Limpar"
                      className={smallButton}
                    >
                      Limpar nome, bio e avatar
                    </ConfirmSubmitButton>
                  </form>
                  {account.status === AccountStatus.REJECTED ? (
                    <span className="px-1 py-1 text-xs text-contrast/55">Conta suspensa.</span>
                  ) : (
                    <form action={suspendReportedUser.bind(null, reportId, target.id)}>
                      <ConfirmSubmitButton
                        message={`Suspender @${target.username}?`}
                        detail="A pessoa sai de todos os aparelhos e não entra mais até você aprovar de novo (aba Pedidos)."
                        confirmLabel="Suspender"
                        className={smallButton}
                      >
                        Suspender conta
                      </ConfirmSubmitButton>
                    </form>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <p className="eyebrow text-[11px] text-contrast/55">
                Livros com arquivo ou capa ({books.length}
                {books.length === BOOKS_LIMIT ? "+" : ""})
              </p>
              {books.length === 0 ? (
                <p className="text-xs text-contrast/50">Nenhum.</p>
              ) : (
                <ul className="flex max-h-80 flex-col divide-y divide-contrast/10 overflow-y-auto pr-1 scrollbar-thin">
                  {books.map((book) => (
                    <li key={book.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                      <span className="min-w-0 truncate text-sm text-contrast/85">
                        {book.title}
                        {book.coverPublicId && <span className="ml-2 text-xs text-contrast/50">capa enviada</span>}
                      </span>
                      <span className="flex gap-2">
                        {book.filePath && (
                          <form action={removeReportedFile.bind(null, reportId, book.id)}>
                            <ConfirmSubmitButton message={`Remover o arquivo de “${book.title}”?`} className={smallButton}>
                              Remover arquivo
                            </ConfirmSubmitButton>
                          </form>
                        )}
                        {book.coverUrl && (
                          <form action={removeReportedCover.bind(null, reportId, book.id)}>
                            <ConfirmSubmitButton
                              message={`Remover a capa de “${book.title}”?`}
                              detail="Ela sai também das obras do Explorar que a usam."
                              className={smallButton}
                            >
                              Remover capa
                            </ConfirmSubmitButton>
                          </form>
                        )}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </details>
  );
}
