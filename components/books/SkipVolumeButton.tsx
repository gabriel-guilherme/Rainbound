"use client";

import { useFormStatus } from "react-dom";

export default function SkipVolumeButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      title="Não adicionar este volume: o espaço dele fica vazio na série"
      className="btn-shelf text-contrast ring-2 ring-inset ring-secondary hover:bg-secondary disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? "Pulando..." : "Pular"}
    </button>
  );
}
