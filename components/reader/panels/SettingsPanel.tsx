"use client";

import { Clock, Droplet, Timer } from "lucide-react";
import type { ReactNode } from "react";

import SettingSwitch from "@/components/common/SettingSwitch";
import SlidingNumber from "@/components/common/SlidingNumber";

import { READER_THEMES, type ZoomLimits } from "../hooks/useReaderSettings";
import type { PageLayout } from "@/lib/preferences/rules";

import type { EpubDisplay, ReaderTheme, StripDisplay } from "../readerTypes";
import ChoiceGroup, { type Choice } from "./ChoiceGroup";
import EpubDisplaySettings from "./EpubDisplaySettings";
import PageLayoutSettings from "./PageLayoutSettings";
import StripSettings from "./StripSettings";

type SettingsPanelProps = {
  /* Sem motor ou formato sem zoom: o bloco de zoom some. */
  canZoom: boolean;
  zoom: number;
  limits: ZoomLimits;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  theme: ReaderTheme;
  onThemeChange: (theme: ReaderTheme) => void;
  showClock: boolean;
  onShowClockChange: (show: boolean) => void;
  showSession: boolean;
  onShowSessionChange: (show: boolean) => void;
  showStreak: boolean;
  onShowStreakChange: (show: boolean) => void;
  /* Só no EPUB: fonte, entrelinha, margens, alinhamento e leitura. */
  epub?: { value: EpubDisplay; onChange: (next: Partial<EpubDisplay>) => void };
  /* PDF e quadrinhos em CBZ (não webtoon): ajuste, páginas, leitura e sentido. */
  pages?: { value: PageLayout; onChange: (next: Partial<PageLayout>) => void };
  /* Rolagem de imagens (webtoon e CBZ em rolagem): largura, espaço e rolagem automática. */
  strip?: { value: StripDisplay; onChange: (next: Partial<StripDisplay>) => void };
};

/* Tema da página: amostra das cores e o nome. */
const THEME_CHOICES: Choice<ReaderTheme>[] = READER_THEMES.map((option) => ({
  value: option.value,
  label: `Tema ${option.label}`,
  content: (
    <span className="flex items-center gap-2 text-xs">
      <span
        aria-hidden="true"
        data-reader-theme={option.value}
        className="reader-theme-swatch size-4 border border-current/30"
      />
      {option.label}
    </span>
  ),
}));

/* Uma seção do painel: título pequeno e, abaixo, o conteúdo. */
function renderSection(title: string, content: ReactNode, first = false) {
  return (
    <section
      aria-label={title}
      className={["space-y-2", first ? "" : "border-t border-contrast/10 pt-3"].join(" ")}
    >
      <h3 aria-hidden="true" className="text-[11px] uppercase tracking-widest text-contrast/50">
        {title}
      </h3>
      {content}
    </section>
  );
}

const sizeButtonClass =
  "flex h-9 cursor-pointer items-center justify-center text-contrast transition-colors hover:bg-contrast/10 disabled:cursor-not-allowed disabled:opacity-30 sm:h-8";

/*
 * Painel "Configurações" do cabeçalho do leitor: seções numa rolagem só
 * (Texto ou Visualização, Página no EPUB, no PDF e no CBZ, Tema e Rodapé), cada uma com as
 * opções em ícones numa grade de duas colunas. No celular é uma gaveta
 * baixa (o livro fica visível em cima, mudando); no computador, um menu
 * preso ao botão. Tudo vem de useReaderSettings: segue a conta, menos o
 * zoom do PDF e do CBZ, que fica no navegador.
 */
export default function SettingsPanel({
  canZoom,
  zoom,
  limits,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  theme,
  onThemeChange,
  showClock,
  onShowClockChange,
  showSession,
  onShowSessionChange,
  showStreak,
  onShowStreakChange,
  epub,
  pages,
  strip,
}: SettingsPanelProps) {
  const zoomPercent = Math.round(zoom * 100);

  const zoomGroup = canZoom && (
    <div role="group" aria-label={limits.label} className="flex min-w-0 flex-col gap-1">
      <span aria-hidden="true" className="text-[11px] text-contrast/70">
        {limits.label}
      </span>

      <div className="grid grid-cols-3 border border-contrast/15">
        <button
          type="button"
          onClick={onZoomOut}
          disabled={zoom <= limits.min}
          aria-label={`Diminuir ${limits.label.toLowerCase()}`}
          title="Diminuir (−)"
          className={`${sizeButtonClass} text-xs`}
        >
          A
        </button>
        <button
          type="button"
          onClick={onResetZoom}
          disabled={zoom === 1}
          aria-label={`${limits.label}: ${zoomPercent}%. Voltar ao padrão`}
          title="Voltar ao padrão (0)"
          className={`${sizeButtonClass} text-[11px] tabular-nums disabled:opacity-100 disabled:hover:bg-transparent`}
        >
          <span aria-live="polite" className="inline-flex">
            <SlidingNumber value={zoomPercent} />%
          </span>
        </button>
        <button
          type="button"
          onClick={onZoomIn}
          disabled={zoom >= limits.max}
          aria-label={`Aumentar ${limits.label.toLowerCase()}`}
          title="Aumentar (+)"
          className={`${sizeButtonClass} text-lg`}
        >
          A
        </button>
      </div>
    </div>
  );

  const gridClass = "grid grid-cols-2 gap-x-3 gap-y-2.5";

  return (
    <div className="space-y-3 p-1">
      {epub ? (
        <>
          {renderSection(
            "Texto",
            <div className={gridClass}>
              {zoomGroup}
              <EpubDisplaySettings part="text" value={epub.value} onChange={epub.onChange} />
            </div>,
            true,
          )}
          {renderSection(
            "Página",
            <div className={gridClass}>
              <EpubDisplaySettings part="page" value={epub.value} onChange={epub.onChange} />
            </div>,
          )}
        </>
      ) : (
        <>
          {zoomGroup && renderSection("Visualização", <div className={gridClass}>{zoomGroup}</div>, true)}
          {pages &&
            renderSection(
              "Página",
              <div className={gridClass}>
                <PageLayoutSettings value={pages.value} onChange={pages.onChange} />
              </div>,
              !zoomGroup,
            )}
          {strip &&
            renderSection(
              "Rolagem",
              <div className={gridClass}>
                <StripSettings value={strip.value} onChange={strip.onChange} />
              </div>,
            )}
        </>
      )}

      {renderSection(
        "Tema",
        <ChoiceGroup
          label="Tema"
          showLabel={false}
          choices={THEME_CHOICES}
          value={theme}
          onChange={onThemeChange}
        />,
        !epub && !pages && !zoomGroup,
      )}

      {renderSection(
        "Rodapé",
        <fieldset className="space-y-0.5">
          <legend className="sr-only">Mostrar no rodapé</legend>
          <SettingSwitch label="Relógio" icon={<Clock size={16} />} checked={showClock} onChange={onShowClockChange} />
          <SettingSwitch
            label="Cronômetro e timer"
            icon={<Timer size={16} />}
            checked={showSession}
            onChange={onShowSessionChange}
          />
          <SettingSwitch label="Sequência" icon={<Droplet size={16} />} checked={showStreak} onChange={onShowStreakChange} />
        </fieldset>,
      )}
    </div>
  );
}
