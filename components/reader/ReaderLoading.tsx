/* Aviso enquanto um motor do leitor abre o arquivo ("Abrindo livro..."). */
export default function ReaderLoading({
  children,
  className = "h-full",
}: {
  children: string;
  /* Altura e posição: a área toda (padrão) ou um bloco (ex.: "h-[60vh]"). */
  className?: string;
}) {
  return (
    <div className={`flex items-center justify-center text-sm text-contrast/50 ${className}`}>
      {children}
    </div>
  );
}
