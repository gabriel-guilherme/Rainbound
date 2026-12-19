/*
 * Os enums do banco como código comum, para quem não tem o Prisma (as
 * regras puras do core, os contratos e o app). A cópia é conferida contra
 * o schema na compilação (common/server/enumsMatch.ts): mudou um enum no
 * schema.prisma, mude aqui também.
 */

export const ContentType = {
  BOOK: "BOOK",
  COMIC: "COMIC",
  MANGA: "MANGA",
  WEBTOON: "WEBTOON",
} as const;

export type ContentType = (typeof ContentType)[keyof typeof ContentType];

export const ReleaseStatus = {
  ONGOING: "ONGOING",
  HIATUS: "HIATUS",
  FINISHED: "FINISHED",
} as const;

export type ReleaseStatus = (typeof ReleaseStatus)[keyof typeof ReleaseStatus];

export const FileFormat = {
  EPUB: "EPUB",
  PDF: "PDF",
  CBZ: "CBZ",
  CBR: "CBR",
} as const;

export type FileFormat = (typeof FileFormat)[keyof typeof FileFormat];

export const ReadingStatus = {
  WANT_TO_READ: "WANT_TO_READ",
  READING: "READING",
  READ: "READ",
  ABANDONED: "ABANDONED",
} as const;

export type ReadingStatus = (typeof ReadingStatus)[keyof typeof ReadingStatus];

export const AccountStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  REJECTED: "REJECTED",
} as const;

export type AccountStatus = (typeof AccountStatus)[keyof typeof AccountStatus];

export const NotificationType = {
  FOLLOW: "FOLLOW",
  LIKE: "LIKE",
  COMMENT: "COMMENT",
  REPLY: "REPLY",
  COMMENT_LIKE: "COMMENT_LIKE",
} as const;

export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export const Role = {
  USER: "USER",
  ADMIN: "ADMIN",
} as const;

export type Role = (typeof Role)[keyof typeof Role];

export const ReportKind = {
  COPYRIGHT: "COPYRIGHT",
  ABUSE: "ABUSE",
  OTHER: "OTHER",
  BUG: "BUG",
} as const;

export type ReportKind = (typeof ReportKind)[keyof typeof ReportKind];

export const ReportStatus = {
  OPEN: "OPEN",
  RESOLVED: "RESOLVED",
  DISMISSED: "DISMISSED",
} as const;

export type ReportStatus = (typeof ReportStatus)[keyof typeof ReportStatus];
