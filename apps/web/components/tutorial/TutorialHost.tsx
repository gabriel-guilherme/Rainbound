"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { answerTutorialIntro, markTutorialSeen } from "@/app/preferences/actions";
import { TUTORIAL_IDS, tutorialForPage, type Tutorial, type TutorialId } from "@rainbound/core/tutorials/rules";

import { findTourTarget, isDialogOpen } from "./tourTarget";
import TutorialIntro from "./TutorialIntro";
import TutorialTour from "./TutorialTour";

const CHECK_EVERY_MS = 400;
const GIVE_UP_AFTER = 25;

/*
 * Abre o tutorial da página atual (core/tutorials/rules.ts) na primeira
 * visita: só se a pessoa ainda não viu, sem janela aberta na frente e com
 * o elemento que ele pede já na tela. Concluir ou pular grava na conta.
 * `seen` vem do servidor (muda quando as Configurações religam algum).
 * Antes do primeiro, uma vez por conta, o aviso (TutorialIntro): ver ou ignorar todos.
 */
export default function TutorialHost({ seen, introSeen }: { seen: TutorialId[]; introSeen: boolean }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [seenNow, setSeenNow] = useState(seen);
  const [seenFromServer, setSeenFromServer] = useState(seen);
  const [open, setOpen] = useState<{ tutorial: Tutorial; pathname: string } | null>(null);
  const [introDone, setIntroDone] = useState(introSeen);

  if (seen !== seenFromServer) {
    setSeenFromServer(seen);
    setSeenNow(seen);
  }

  const tutorial = tutorialForPage(pathname, new URLSearchParams(searchParams.toString()));
  const pending = introDone && tutorial && !seenNow.includes(tutorial.id) ? tutorial : null;

  useEffect(() => {
    if (!pending) return;

    let tries = 0;

    const timer = setInterval(() => {
      tries += 1;

      if (tries > GIVE_UP_AFTER) {
        clearInterval(timer);
        return;
      }

      if (isDialogOpen()) return;

      if (findTourTarget(pending.requires)) {
        clearInterval(timer);
        setOpen({ tutorial: pending, pathname });
      }
    }, CHECK_EVERY_MS);

    return () => clearInterval(timer);
  }, [pending, pathname]);

  /* Trocou de página no meio: fecha sem marcar como visto. */
  const shown = open && open.pathname === pathname && open.tutorial.id === pending?.id ? open.tutorial : null;

  if (!introDone) {
    return (
      <TutorialIntro
        onAnswer={(watch) => {
          setIntroDone(true);
          if (!watch) setSeenNow(TUTORIAL_IDS);
          answerTutorialIntro(watch).catch(console.error);
        }}
      />
    );
  }

  if (!shown) return null;

  return (
    <TutorialTour
      key={shown.id}
      tutorial={shown}
      onFinish={() => {
        setOpen(null);
        setSeenNow((current) => (current.includes(shown.id) ? current : [...current, shown.id]));
        markTutorialSeen(shown.id).catch(console.error);
      }}
    />
  );
}
