/*
 * Nota em estrelas, só para ler (janelas rápidas do livro e do volume):
 * as cheias em rosa e as que faltam até 5 apagadas. `value` é arredondado.
 */
export default function StarRating({ value, label }: { value: number; label: string }) {
  const stars = Math.min(Math.max(Math.round(value), 0), 5);

  if (stars === 0) return null;

  return (
    <span aria-label={label} className="text-sm tracking-wider text-danger">
      {"★".repeat(stars)}
      <span className="text-contrast/25">{"★".repeat(5 - stars)}</span>
    </span>
  );
}
