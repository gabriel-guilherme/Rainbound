"use client";

import { useFormStatus } from "react-dom";

export default function SkipVolumeButton() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      title="Não adicionar este volume: o espaço dele fica vazio na série"
      className="btn-shelf btn-outline disabled:cursor-wait disabled:opacity-60"
    >
      {pending ? "Pulando..." : "Pular"}
    </button>
  );
}
