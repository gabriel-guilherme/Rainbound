"use client";

import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { DEFAULT_COVER, typeLabel } from "@/lib/books/labels";
import { attachSwipe } from "@/lib/swipe";
import { EXPLORE_LISTS, formatAverage, listStat, workHref } from "@/lib/works/rules";
import type { ShowcaseSlide } from "@/lib/works/lists";

import WantToReadButton from "./WantToReadButton";

const SLIDE_MS = 7000;

/*
 * Altura do destaque a partir de sm: 100svh menos o que fica acima dele
 * no Explorar (navbar, título e números, abas e filtros, "Ir para") e
 * uma folga depois, em cada faixa de largura (o topo muda de forma em
 * cada uma). Assim tudo até o fim do destaque cabe na primeira tela. A
 * capa e o título seguem essa altura. No celular a altura é a do
 * conteúdo (capa pequena ao lado do texto), com um mínimo para não pular
 * entre slides.
 */
const HERO_HEIGHT = [
  "sm:[--hero-h:clamp(18rem,calc(100svh_-_29rem),26rem)]",
  "md:[--hero-h:clamp(18rem,calc(100svh_-_26rem),28rem)]",
  "lg:[--hero-h:clamp(18rem,calc(100svh_-_22rem),28rem)]",
].join(" ");

const ARROW_CLASS =
  "absolute top-1/2 z-10 flex size-11 -translate-y-1/2 items-center justify-center bg-darkest/70 text-contrast opacity-0 transition-[opacity,background-color,color] hover:bg-contrast hover:text-primary focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:hidden";

/*
 * Destaque da vitrine: um slide por fileira (Em alta, Mais bem avaliadas,
 * Chegaram agora, Mais desejadas) com a obra que a lidera. Embaixo, os
 * nomes das fileiras levam ao slide de cada uma; a linha sob o atual
 * enche no tempo do slide e, quando termina, vem o próximo (parada com o
 * mouse ou o foco no destaque; sem passar sozinho com "reduzir
 * movimento"). As setas aparecem dos lados com o mouse em cima; no
 * celular, arrasta-se para o lado.
 */
export default function ExploreHero({ slides }: { slides: ShowcaseSlide[] }) {
  const [current, setCurrent] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const count = slides.length;

  const go = (step: number) => setCurrent((index) => (index + step + count) % count);
  const goRef = useRef(go);

  useEffect(() => {
    goRef.current = go;
  });

  useEffect(() => {
    const section = sectionRef.current;

    if (!section || count < 2) return;

    return attachSwipe(section, () => ({
      onPrevious: () => goRef.current(-1),
      onNext: () => goRef.current(1),
    }));
  }, [count]);

  if (count === 0) return null;

  const { list, item } = slides[Math.min(current, count - 1)];
  const cover = item.coverUrl || DEFAULT_COVER;
  const autoplay = count > 1 && !reduceMotion;

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carrossel"
      aria-label="Destaques"
      /*
       * Para só com mouse em cima ou foco vindo do teclado. No toque, o
       * celular emula um "mouseenter" e deixa o foco no botão tocado, e o
       * carrossel ficava parado até tocar fora.
       */
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setPaused(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setPaused(false);
      }}
      onFocus={(event) => {
        if (event.target.matches(":focus-visible")) setPaused(true);
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false);
      }}
      className={`group relative isolate min-h-[18.5rem] overflow-hidden bg-primary sm:h-[var(--hero-h)] ${HERO_HEIGHT}`}
    >
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={`${list}:${item.id}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.35 }}
          aria-roledescription="slide"
          aria-label={`${current + 1} de ${count}: ${EXPLORE_LISTS[list].title}`}
          className="grid h-full grid-cols-[6.5rem_minmax(0,1fr)] content-start gap-x-4 gap-y-5 p-5 pb-16 sm:grid-cols-[auto_minmax(0,1fr)] sm:grid-rows-[1fr_auto] sm:content-stretch sm:gap-x-10 sm:gap-y-4 sm:px-16 sm:pb-16 sm:pt-8"
        >
          <Image src={cover} alt="" fill sizes="100vw" className="-z-10 scale-110 object-cover opacity-25 blur-2xl" />

          <Link
            href={workHref(item.id)}
            aria-label={`Abrir ${item.title}`}
            className="relative aspect-[7/10] w-full sm:row-span-2 sm:w-[calc((var(--hero-h)_-_6rem)*0.7)] sm:self-center"
          >
            <Image
              src={cover}
              alt=""
              fill
              priority={current === 0}
              sizes="208px"
              className="object-cover shadow-[0_22px_32px_-14px_rgb(0_0_0/0.9)]"
            />
          </Link>

          <div className="flex min-w-0 flex-col gap-2 sm:justify-end sm:gap-3">
            <span className="text-[0.65rem] uppercase tracking-[0.3em] text-status-read sm:text-xs">
              {EXPLORE_LISTS[list].title}
            </span>
            <h2 className="title-shelf line-clamp-3 text-3xl text-contrast sm:line-clamp-2 sm:text-[clamp(2.25rem,calc(var(--hero-h)*0.15),4.5rem)]">
              <Link href={workHref(item.id)} className="hover:text-interaction">
                {item.title}
              </Link>
            </h2>
            <p className="truncate text-xs text-contrast/75 sm:text-sm">
              {[item.creator, typeLabel[item.type]].filter(Boolean).join(" · ")}
            </p>

            <p className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-contrast/85 sm:gap-x-5 sm:text-sm">
              <span>{listStat(list, item)}</span>
              {list !== "bem-avaliadas" && item.average !== null && (
                <span>
                  <strong className="text-danger">★ {formatAverage(item.average)}</strong>
                </span>
              )}
              {list !== "novas" && list !== "mais-lidas" && (
                <span>
                  {item.readers} {item.readers === 1 ? "leitor" : "leitores"}
                </span>
              )}
            </p>
          </div>

          {/* Celular: os botões dividem a largura toda, embaixo da capa e do texto. */}
          <div className="col-span-2 grid grid-cols-2 gap-3 sm:col-span-1 sm:col-start-2 sm:flex sm:flex-wrap sm:self-start">
            <WantToReadButton workId={item.id} mine={item.mine} className="w-full sm:w-auto" />
            <Link
              href={workHref(item.id)}
              className="btn-shelf w-full text-contrast ring-1 ring-inset ring-contrast/35 hover:bg-contrast/10 sm:w-auto"
            >
              Ver a obra
            </Link>
          </div>
        </motion.div>
      </AnimatePresence>

      {count > 1 && (
        <>
          <button type="button" onClick={() => go(-1)} aria-label="Destaque anterior" className={`${ARROW_CLASS} left-2`}>
            <ChevronLeft size={22} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => go(1)} aria-label="Próximo destaque" className={`${ARROW_CLASS} right-2`}>
            <ChevronRight size={22} aria-hidden="true" />
          </button>

          <div
            role="group"
            aria-label="Escolher destaque"
            className="absolute inset-x-0 bottom-2 grid max-w-2xl gap-2 px-5 sm:gap-3 sm:px-16"
            style={{ gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` }}
          >
            {slides.map((slide, index) => {
              const active = index === current;

              return (
                <button
                  key={slide.list}
                  type="button"
                  onClick={() => setCurrent(index)}
                  aria-current={active ? "true" : undefined}
                  className={`flex min-h-11 min-w-0 flex-col justify-end gap-1.5 pb-2 text-left text-[0.65rem] uppercase tracking-[0.18em] transition-colors ${
                    active ? "text-contrast" : "text-contrast/55 hover:text-contrast/85"
                  }`}
                >
                  {/* Celular: só as linhas (o nome da categoria atual já está no slide). */}
                  <span className="sr-only sm:not-sr-only sm:truncate">{EXPLORE_LISTS[slide.list].title}</span>
                  <span aria-hidden="true" className="block h-0.5 w-full overflow-hidden bg-contrast/20">
                    {active &&
                      (autoplay ? (
                        <span
                          key={current}
                          onAnimationEnd={() => go(1)}
                          className="block h-full origin-left bg-contrast"
                          style={{
                            animation: `explore-progress ${SLIDE_MS}ms linear forwards`,
                            animationPlayState: paused ? "paused" : "running",
                          }}
                        />
                      ) : (
                        <span className="block h-full bg-contrast" />
                      ))}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
