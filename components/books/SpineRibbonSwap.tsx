"use client";

import { useState } from "react";

import type { ReadingStatus } from "@/generated/prisma/enums";

import SpineRibbon from "./SpineRibbon";

/*
 * Fita da lombada que reage quando o status muda com ela na tela (ex.:
 * escolher o status no cadastro, com a prévia ao lado): sai de dentro do
 * livro na forma e cor novas (.spine-mark-swap). Ao aparecer, fica parada.
 */
export default function SpineRibbonSwap({ status }: { status: ReadingStatus }) {
  const [shown, setShown] = useState(status);
  const [changes, setChanges] = useState(0);

  if (status !== shown) {
    setShown(status);
    setChanges(changes + 1);
  }

  return (
    <SpineRibbon
      key={changes}
      status={status}
      className={changes > 0 ? "spine-mark spine-mark-swap" : "spine-mark"}
    />
  );
}
