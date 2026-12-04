/*
 * Mudanças na conversa de uma atividade já carregada no navegador
 * (useCommentThread): comentários de cima, cada um com as respostas.
 * Funções puras, sem servidor.
 */

import type { ActivityCommentView } from "./activityFormat";

/* Quantos comentários estão carregados, com as respostas. */
export function countThread(comments: ActivityCommentView[]) {
  return comments.reduce((sum, comment) => sum + 1 + comment.replies.length, 0);
}

/* Comentário novo no fim; resposta no fim do fio do comentário de cima. */
export function addToThread(comments: ActivityCommentView[], added: ActivityCommentView) {
  if (added.parentId === null) return [...comments, added];

  return comments.map((item) =>
    item.id === added.parentId
      ? { ...item, replies: [...item.replies, added], replyCount: item.replyCount + 1 }
      : item,
  );
}

/* Tira um comentário (com as respostas, se for de cima) ou uma resposta. */
export function removeFromThread(comments: ActivityCommentView[], removed: ActivityCommentView) {
  return comments
    .filter((item) => item.id !== removed.id)
    .map((item) =>
      item.id === removed.parentId
        ? {
            ...item,
            replies: item.replies.filter((reply) => reply.id !== removed.id),
            replyCount: Math.max(0, item.replyCount - 1),
          }
        : item,
    );
}
