import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Fragment, type ReactNode } from "react";

import { resetDashboardLayout, saveDashboardLayout } from "./actions";

import Collection from "@/components/home/Collection";
import Hero from "@/components/home/Hero";
import Landing from "@/components/home/Landing";
import HomeSectionsEditor from "@/components/home/HomeSectionsEditor";
import Thoughts from "@/components/home/Thoughts";
import StreakCard from "@/components/reading-streak/StreakCard";
import DashboardEditor from "@/components/widgets/editor/DashboardEditor";
import WidgetNewsNotice from "@/components/widgets/WidgetNewsNotice";
import WidgetSection from "@/components/widgets/WidgetSection";
import { buildWidgetSections } from "@/components/widgets/buildWidgetSections";
import { getCurrentUser, isApproved } from "@/lib/auth/session";
import { DASHBOARD_LAYOUT_COOKIE, readDashboardLayout } from "@rainbound/core/widgets/dashboardLayout";
import { HOME_SECTIONS_COOKIE, readHomeSections, type HomeSectionId } from "@rainbound/core/home/homeSections";
import { HomeDataSchema } from "@rainbound/core/pages/contracts";

import { apiRequest } from "@/lib/api/server";
import { getTimeZone } from "@/lib/streak/timeZone";
import { WIDGET_NEWS } from "@rainbound/core/widgets/widgetNews";

/* Campos do cartão "Continuar" no Hero. */
export default async function Home() {
  /*
   * Ler a sessão já faz a home renderizar a cada acesso (nunca no build).
   * Visitante vê a apresentação; pedido pendente vai para a tela de espera.
   */
  const user = await getCurrentUser();

  if (!user) return <Landing />;

  if (!isApproved(user)) redirect("/aguardando");

  const userId = user.id;

  const timeZone = await getTimeZone();
  const cookieStore = await cookies();

  /* Arrumação deste aparelho (cookies); sem cookie, a padrão. */
  const layout = readDashboardLayout(cookieStore.get(DASHBOARD_LAYOUT_COOKIE)?.value);
  const sections = readHomeSections(cookieStore.get(HOME_SECTIONS_COOKIE)?.value);

  /* Só busca o que as seções escolhidas mostram. */
  const { thoughts, recent, continueReading, streak, preferences } = await apiRequest("/v1/me/home", {
    query: { sections: sections.join(",") },
    schema: HomeDataSchema,
  });

  /* Os widgets mostram os dados de quem está logado, no fuso do aparelho. */
  const owner = { id: userId, timeZone };
  const topSections = buildWidgetSections(layout, "top", owner, true);
  const bottomSections = buildWidgetSections(layout, "bottom", owner, true);

  const sectionContent: Record<HomeSectionId, ReactNode> = {
    thoughts: <Thoughts books={thoughts} />,
    recent: <Collection books={recent} />,
  };

  return (
    <div className="w-full">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-20 px-4 pb-24 pt-28 sm:px-6 sm:pt-32 lg:px-10">
        {/*
         * Duas colunas: a janela à esquerda (parada enquanto rola, quando a
         * tela é alta o bastante para caber inteira) e os widgets à direita.
         */}
        <div className="grid items-start gap-12 lg:grid-cols-[minmax(0,25rem)_minmax(0,1fr)] lg:gap-12">
          <aside className="lg:[@media(min-height:960px)]:sticky lg:[@media(min-height:960px)]:top-32">
            <Hero continueReading={continueReading} timeZone={timeZone} />
          </aside>

          <div className="flex min-w-0 flex-col gap-8">
            <StreakCard variant="wide" initial={streak} />

            <div data-tour="widgets-editor" className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs eyebrow text-contrast/55">Seus widgets</p>

              <DashboardEditor
                layout={layout}
                onSave={saveDashboardLayout}
                onReset={resetDashboardLayout}
                note="Vale só para este aparelho"
              />
            </div>

            {preferences.seenWidgetNews !== WIDGET_NEWS.id && <WidgetNewsNotice />}

            {topSections.length > 0 && <WidgetSection label="Widgets de cima" sections={topSections} />}

            {bottomSections.length > 0 && (
              <WidgetSection label="Widgets de baixo" sections={bottomSections} />
            )}

            {topSections.length === 0 && bottomSections.length === 0 && (
              <p className="py-12 text-center text-contrast/50">
                Nenhum widget aqui. Use &quot;Editar widgets&quot; para colocar alguns.
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-14">
          <div data-tour="home-sections" className="flex items-center gap-4">
            <h2 className="text-xs eyebrow text-contrast/55">Suas seções</h2>
            <span aria-hidden="true" className="h-px flex-1 bg-contrast/10" />
            <HomeSectionsEditor sections={sections} />
          </div>

          {sections.length === 0 && (
            <p className="text-center text-contrast/50">
              Nenhuma seção. Use &quot;Editar seções&quot; para colocar alguma.
            </p>
          )}

          {sections.map((id) => (
            <Fragment key={id}>{sectionContent[id]}</Fragment>
          ))}
        </div>
      </div>
    </div>
  );
}
