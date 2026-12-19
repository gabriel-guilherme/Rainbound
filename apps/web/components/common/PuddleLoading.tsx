import type { CSSProperties } from "react";

/* Carregando ao trocar de página: só CSS (app/styles/loading.css), para o Next mostrar na hora. */

const LETTERS = [..."Carregando"];

/* As três fileiras (palavra, reflexo e círculos) usam a mesma tipografia para as letras se alinharem. */
const WORD_CLASS =
  "pointer-events-none absolute left-1/2 -translate-x-1/2 font-display text-[4rem] leading-none font-extrabold tracking-[0.08em] whitespace-nowrap uppercase select-none sm:text-[5.25rem]";

/* A cena (208 × 260 px) é ampliada inteira conforme a tela, limitada pela altura. */
const SCENE_SCALE =
  "scale-90 sm:scale-125 md:scale-150 lg:scale-200 [@media(min-width:1024px)_and_(max-height:760px)]:scale-160 [@media(min-width:1280px)_and_(min-height:840px)]:scale-225";

function letterStyle(i: number) {
  return { "--i": i } as CSSProperties;
}

function divingLetters() {
  return LETTERS.map((letter, i) => (
    <span key={i} className="loading-letter" style={letterStyle(i)}>
      {letter}
    </span>
  ));
}

export default function PuddleLoading() {
  return (
    <div
      role="status"
      className="loading-screen flex min-h-svh flex-col items-center justify-center px-6 pt-20 sm:pt-24"
    >
      <div aria-hidden className={`relative h-[260px] w-52 ${SCENE_SCALE}`}>
        <p className={`${WORD_CLASS} loading-word top-[80px] -translate-y-1/2 text-contrast/20`}>
          {divingLetters()}
        </p>

        <div className="loading-puddle absolute bottom-0 left-1/2 h-16 w-[19rem] -translate-x-1/2 overflow-hidden rounded-[50%] bg-puddle sm:w-[36rem]">
          <p className={`${WORD_CLASS} loading-reflection top-0 text-contrast/30`}>{divingLetters()}</p>
        </div>

        {/* Fileira invisível na borda da poça: cada círculo abre embaixo da sua letra. */}
        <p className={`${WORD_CLASS} top-[196px] text-transparent`}>
          {LETTERS.map((letter, i) => (
            <span key={i} className="relative inline-block" style={letterStyle(i)}>
              {letter}
              <span className="loading-ring" />
            </span>
          ))}
        </p>
      </div>

      <span className="sr-only">Carregando</span>
    </div>
  );
}
