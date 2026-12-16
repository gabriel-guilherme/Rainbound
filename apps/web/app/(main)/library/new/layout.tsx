import { requireApprovedUser } from "@/lib/auth/session";

/*
 * Barra quem não está aprovado antes de mostrar o formulário de
 * cadastro (a página também confere, para buscar os livros da pessoa).
 */
export default async function NewBookLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await requireApprovedUser();

  return children;
}
