"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { attachSwipe } from "@/lib/swipe";
import { EXPLORE_LISTS, itemKey } from "@rainbound/core/works/rules";
import type { ShowcaseSlide } from "@rainbound/core/works/server/lists";

import ExploreHeroSlide from "./ExploreHeroSlide";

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
  "absolute top-1/2 z-20 flex size-11 -translate-y-1/2 items-center justify-center bg-darkest/70 text-contrast opacity-0 transition-[opacity,background-color,color] hover:bg-contrast hover:text-primary focus-visible:opacity-100 group-hover:opacity-100 pointer-coarse:hidden";

/*
 * Destaque da vitrine: um slide por fileira (Em alta, Mais bem avaliadas,
 * Chegaram agora, Mais desejadas) com a obra que a lidera. Embaixo, os
 * nomes das fileiras levam ao slide de cada uma; a linha sob o atual
 * enche no tempo do slide e, quando termina, vem o próximo (parada com o
 * mouse ou o foco no destaque; sem passar sozinho com "reduzir
 * movimento"). As setas aparecem dos lados com o mouse em cima; no
 * celular, arrasta-se para o lado.
 */
export default function ExploreHero({ slides, guest = false }: { slides: ShowcaseSlide[]; guest?: boolean }) {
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
      <div className="grid h-full">
        {slides.map((slide, index) => (
          <ExploreHeroSlide
            key={`${slide.list}:${itemKey(slide.item)}`}
            slide={slide}
            index={index}
            count={count}
            active={index === Math.min(current, count - 1)}
            guest={guest}
          />
        ))}
      </div>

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
            className="absolute inset-x-0 bottom-2 z-20 grid max-w-2xl gap-2 px-5 sm:gap-3 sm:px-16"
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
