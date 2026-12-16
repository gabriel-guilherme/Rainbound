type NotificationBadgeProps = {
  count?: number;
  corner?: boolean;
  /* Para leitores de tela; sem ele, o aviso fica no rótulo de quem envolve. */
  label?: string;
  className?: string;
};

/*
 * Aviso vermelho de "tem algo aqui": contador do sino e do avatar, bolinha
 * de não lida e de pendência da conta.
 */
export default function NotificationBadge({ count, corner = false, label, className = "" }: NotificationBadgeProps) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true };

  if (count === undefined) {
    return (
      <span
        {...a11y}
        className={`shrink-0 bg-danger ${corner ? "absolute -right-1 -top-1 size-3 ring-2 ring-primary" : "inline-block size-2"} ${className}`}
      />
    );
  }

  return (
    <span
      {...a11y}
      className={`flex h-5 min-w-5 items-center justify-center bg-danger px-1 text-[11px] font-semibold tabular-nums text-primary ring-2 ring-primary ${corner ? "absolute -right-1 -top-1" : ""} ${className}`}
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
