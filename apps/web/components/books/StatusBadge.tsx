import type { ReadingStatus } from "@rainbound/db/enums";
import { statusColor } from "@/components/books/statusColor";

/*
 * Selo de status sobre uma capa (estante, Explorar): bolinha na cor do
 * status e o rótulo. Sem `status` (ex.: uma série, "Na estante"), só o
 * rótulo. A posição vem em `className`.
 */
export default function StatusBadge({
  status,
  label,
  className = "",
}: {
  status: ReadingStatus | null;
  label: string;
  className?: string;
}) {
  return (
    <span
      className={`pointer-events-none inline-flex items-center gap-1.5 whitespace-nowrap bg-darkest/85 px-2 py-1 text-xs font-medium text-contrast ${className}`}
    >
      {status && <span aria-hidden="true" className={`size-2 rounded-full ${statusColor[status]}`} />}
      {label}
    </span>
  );
}
