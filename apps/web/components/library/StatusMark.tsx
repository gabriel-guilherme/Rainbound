import SpineRibbon from "@/components/books/SpineRibbon";
import { statusColor } from "@/components/books/statusColor";
import type { ReadingStatus } from "@rainbound/db/enums";

/* A marca de um status nos filtros: a fita (lombadas) ou o ponto colorido (capas). */
export default function StatusMark({ status, marker }: { status: ReadingStatus; marker: "dot" | "ribbon" }) {
  return marker === "ribbon" ? (
    <SpineRibbon status={status} className="spine-mark-chip" />
  ) : (
    <span aria-hidden="true" className={`size-1.5 rounded-full ${statusColor[status]}`} />
  );
}
