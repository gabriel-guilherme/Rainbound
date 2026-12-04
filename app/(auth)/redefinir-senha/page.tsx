import type { Metadata } from "next";
import Link from "next/link";

import AuthShell from "@/components/auth/AuthShell";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { describeLinkError } from "@/lib/auth/errors";

export const metadata: Metadata = { title: "Nova senha — Rainbound" };

/*
 * Destino do link do e-mail: o Better Auth confere o token e manda para cá
 * com ?token= (válido) ou ?error= (vencido ou já usado).
 */
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;

  return (
    <AuthShell
      eyebrow="Nova senha"
      title={
        <>
          Escolha a <span className="text-danger">nova senha</span>
        </>
      }
    >
      {token && !error ? (
        <ResetPasswordForm token={token} />
      ) : (
        <div className="flex flex-col gap-6">
          <p role="alert" className="font-reading text-xl italic leading-relaxed text-contrast/75">
            {describeLinkError(error ?? "INVALID_TOKEN")}
          </p>
          <Link href="/esqueci-senha" className="text-[15px] text-danger underline-offset-4 hover:underline">
            Pedir outro link
          </Link>
        </div>
      )}
    </AuthShell>
  );
}
