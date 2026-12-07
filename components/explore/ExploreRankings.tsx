import { TRENDING_DAYS } from "@/lib/works/rules";
import { type ExploreParams } from "@/lib/works/params";
import { getExploreRankings } from "@/lib/works/lists";

import RankingList from "./RankingList";
import RankingPodium from "./RankingPodium";

/*
 * Aba Rankings (?aba=rankings), de obras (volumes inclusive) ou de séries
 * (?ver=series): pódio das mais bem avaliadas e, ao lado, mais lidas e em
 * alta; de todo mundo ou só de quem você segue (?quem=seguindo, perfis
 * públicos).
 */
export default async function ExploreRankings({ viewerId, params }: { viewerId: string | null; params: ExploreParams }) {
  const rankings = await getExploreRankings(viewerId, params.type, params.scope, params.view);
  const following = params.scope === "seguindo";

  return (
    <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
      <div className="min-w-0 lg:flex-[2_1_0%]">
        <RankingPodium
          items={rankings.topRated}
          emptyText={following ? "Quem você segue ainda não deu nota." : "Ainda ninguém deu nota."}
        />
      </div>

      {/* minmax(0, 1fr): sem isso, um título longo (truncate) alarga a coluna e vaza da tela. */}
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6 sm:grid-cols-2 lg:flex lg:flex-[1_1_0%] lg:flex-col">
        <RankingList
          list="mais-lidas"
          items={rankings.mostRead}
          emptyText={following ? "Quem você segue ainda não tem obras públicas." : "Ainda não há obras por aqui."}
        />
        <RankingList
          list="em-alta"
          items={rankings.trending}
          emptyText={`Ninguém terminou nada nos últimos ${TRENDING_DAYS} dias.`}
        />
      </div>
    </div>
  );
}
