import { formatStorageSize } from "@rainbound/core/books/files";

/*
 * Espaço usado pelos arquivos de livro: "320 MB de 1 GB" e uma régua.
 * Acima de 90% a régua fica vermelha.
 * Sem estado nem APIs do navegador: serve no servidor e no cliente.
 */

type StorageMeterProps = {
  used: number;
  limit: number;
  className?: string;
  compact?: boolean;
};

const NEARLY_FULL = 0.9;

export default function StorageMeter({ used, limit, className = "", compact = false }: StorageMeterProps) {
  const ratio = limit > 0 ? Math.min(used / limit, 1) : 1;
  const percent = Math.round(ratio * 100);
  const nearlyFull = ratio >= NEARLY_FULL;

  const meter = (
    <div
      role="meter"
      aria-label="Espaço usado pelos arquivos"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      aria-valuetext={`${formatStorageSize(used)} de ${formatStorageSize(limit)}`}
      className={`h-1.5 bg-contrast/15 ${compact ? "w-28 shrink-0" : "w-full"}`}
    >
      <div
        className={`h-full bar-grow ${nearlyFull ? "bg-danger" : "bg-interaction"}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );

  const amount = (
    <span className="tabular-nums">
      <span className={nearlyFull ? "text-danger" : "text-contrast"}>{formatStorageSize(used)}</span> de{" "}
      {formatStorageSize(limit)}
    </span>
  );

  if (compact) {
    return (
      <div className={`flex flex-col gap-1 ${className}`}>
        <div className="flex items-center gap-3 text-xs text-contrast/60">
          {amount}
          {meter}
        </div>
        {nearlyFull && <p className="text-xs text-danger">Quase sem espaço.</p>}
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <div className="flex items-baseline justify-between gap-3 text-xs text-contrast/60">
        <span className="uppercase tracking-widest">Espaço</span>
        {amount}
      </div>

      {meter}

      {nearlyFull && (
        <p className="text-xs text-danger">
          Quase sem espaço. Exclua livros que não usa mais para liberar.
        </p>
      )}
    </div>
  );
}
