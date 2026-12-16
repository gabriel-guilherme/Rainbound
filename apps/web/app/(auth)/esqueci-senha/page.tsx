import type { Metadata } from "next";

import AuthShell from "@/components/auth/AuthShell";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export const metadata: Metadata = { title: "Esqueci a senha — Rainbound" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Esqueci a senha"
      title={
        <>
          Uma chave <span className="text-danger">nova</span>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
