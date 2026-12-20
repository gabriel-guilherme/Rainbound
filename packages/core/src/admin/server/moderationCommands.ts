import {
  logModeration,
  moderateBookCover,
  moderateBookFile,
  moderateComment,
  moderateProfile,
  suspendUser,
} from "../../reports/server/moderation";

/*
 * Ferramentas de remoção da aba de denúncias do admin: cada uma age sobre o
 * alvo e anota o que fez na denúncia.
 */

export const MODERATION_ACTIONS = ["file", "cover", "comment", "profile", "suspend"] as const;

export type ModerationAction = (typeof MODERATION_ACTIONS)[number];

export async function moderateReport(reportId: number, action: ModerationAction, target: string | number) {
  if (!Number.isInteger(reportId)) return;

  const run: Record<ModerationAction, () => Promise<string | null>> = {
    file: () => moderateBookFile(Number(target)),
    cover: () => moderateBookCover(Number(target)),
    comment: () => moderateComment(Number(target)),
    profile: () => moderateProfile(String(target)),
    suspend: () => suspendUser(String(target)),
  };

  const line = await run[action]();

  if (line) await logModeration(reportId, line);
}
