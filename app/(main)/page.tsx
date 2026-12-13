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
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/services/prisma";
import { getCurrentUser, isApproved } from "@/lib/auth/session";
import { spineBookInclude, toSpineBook } from "@/lib/books/spine";
import { DASHBOARD_LAYOUT_COOKIE, readDashboardLayout } from "@/lib/dashboardLayout";
import { HOME_SECTIONS_COOKIE, readHomeSections, type HomeSectionId } from "@/lib/homeSections";
import { getUserPreferences } from "@/lib/preferences/server";
import { getStreakSummary, getTimeZone } from "@/lib/streak/server";
import { WIDGET_NEWS } from "@/lib/widgetNews";

/* Campos do cartão "Continuar" no Hero. */
const continueReadingSelect = {
  id: true,
  title: true,
  coverUrl: true,
  filePath: true,
  progress: {
    select: {
      percentage: true,
      currentPosition: true,
      totalPositions: true,
      locator: true,
    },
  },
} satisfies Prisma.BookSelect;

/*
 * Livro para continuar: o último LIDO (progresso salvo mais recente), e
 * não o último editado (ler só atualiza o ReadingProgress, não o Book).
 * Se nenhum livro "Lendo" foi aberto ainda, cai no editado por último.
 * Entram também os livros sem arquivo (lidos fora do site, com registro
 * manual): o cartão leva à página do livro em vez do leitor.
 */
async function findContinueReading(userId: string) {
  const where = {
    userId,
    status: "READING",
  } satisfies Prisma.BookWhereInput;

  const lastRead = await prisma.book.findFirst({
    where: { ...where, progress: { isNot: null } },
    orderBy: { progress: { updatedAt: "desc" } },
    select: continueReadingSelect,
  });

  return (
    lastRead ??
    prisma.book.findFirst({
      where,
      orderBy: { updatedAt: "desc" },
      select: continueReadingSelect,
    })
  );
}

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
  const [thoughts, books, continueReading, streak, preferences] = await Promise.all([
    sections.includes("thoughts")
      ? prisma.$queryRaw<{ title: string; note: string }[]>`
          SELECT b.title, n.text AS note
          FROM "BookNote" n
          JOIN "Book" b ON b.id = n."bookId"
          WHERE b."userId" = ${userId}
          ORDER BY RANDOM()
          LIMIT 4
        `
      : [],

    sections.includes("recent")
      ? prisma.book.findMany({
          where: { userId },
          orderBy: { createdAt: "desc" },
          take: 9,
          include: spineBookInclude,
        })
      : [],

    findContinueReading(userId),

    getStreakSummary(userId, timeZone),

    getUserPreferences(userId),
  ]);

  /* Os widgets mostram os dados de quem está logado, no fuso do aparelho. */
  const owner = { id: userId, timeZone };
  const topSections = buildWidgetSections(layout, "top", owner, true);
  const bottomSections = buildWidgetSections(layout, "bottom", owner, true);

  const sectionContent: Record<HomeSectionId, ReactNode> = {
    thoughts: <Thoughts books={thoughts} />,
    recent: <Collection books={books.map(toSpineBook)} />,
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
