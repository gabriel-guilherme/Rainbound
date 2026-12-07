import type { Metadata } from "next";
import { redirect } from "next/navigation";

import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import { getCurrentUser, isApproved } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Entrar — Rainbound" };

/*
 * Destino depois do login (?next=, vindo do proxy). Só caminhos internos:
 * "//site.com" ou URLs completas virariam um redirecionamento para fora.
 */
function safeNext(value: string | undefined) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }

  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; senha?: string; conta?: string }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const notice =
    params.senha === "redefinida"
      ? "Senha trocada. Entre com a senha nova."
      : params.conta === "excluida"
        ? "Sua conta foi excluída, com todos os livros e arquivos. Até a próxima chuva."
        : undefined;

  /*
   * Já logado: segue para o destino. Pedido ainda não aprovado vai para a
   * tela de espera (ex.: "Quero ler" no Explorar, que manda o visitante
   * para cá; voltar ao destino parecia que o botão não fazia nada).
   */
  const user = await getCurrentUser();

  if (user) redirect(isApproved(user) ? next : "/aguardando");

  return (
    <AuthShell
      eyebrow="Bem-vindo de volta"
      title={
        <>
          Sua <span className="text-danger">estante</span>
          <br />
          te espera
        </>
      }
    >
      <LoginForm next={next} notice={notice} />
    </AuthShell>
  );
}
