import type { ReactNode } from "react";

/* Seção dos formulários de cadastro (obra e série): título grande e os campos. */
export default function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5">
      <h2 className="title-shelf text-3xl text-contrast">{title}</h2>

      {children}
    </section>
  );
}
