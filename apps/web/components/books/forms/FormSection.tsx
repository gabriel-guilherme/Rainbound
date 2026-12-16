import type { ReactNode } from "react";

/* Seção dos formulários de cadastro (obra e série): título grande e os campos. */
export default function FormSection({
  title,
  tour,
  children,
}: {
  title: string;
  tour?: string;
  children: ReactNode;
}) {
  return (
    <section data-tour={tour} className="flex flex-col gap-5">
      <h2 className="title-shelf text-3xl text-contrast">{title}</h2>

      {children}
    </section>
  );
}
