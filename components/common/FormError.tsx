/* Mensagem de erro de formulário ou ação; sem mensagem, não aparece. */
export default function FormError({
  message,
  size = "sm",
  className = "",
}: {
  message: string | null | undefined;
  size?: "xs" | "sm";
  className?: string;
}) {
  if (!message) return null;

  return (
    <p role="alert" className={`${size === "xs" ? "text-xs" : "text-sm"} text-danger ${className}`.trim()}>
      {message}
    </p>
  );
}
