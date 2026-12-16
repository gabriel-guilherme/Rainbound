import ActivityItem from "@/components/profile/ActivityItem";
import { activityKey } from "@rainbound/core/reading/activityFormat";

import type { loadRecentActivityData } from "@rainbound/core/widgets/feed";

import { loadWidgetData } from "./loadWidgetData";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";

function activityNow() {
  return Date.now();
}

/*
 * "Atividade recente": começou, terminou (volumes da mesma série juntos,
 * e quando completa a série) e marcos da sequência dos últimos meses
 * (core/reading/activity.ts), do mais novo ao mais antigo.
 * - wide: duas colunas;
 * - tall: uma coluna, menos itens.
 */
export default async function RecentActivity({ variant, look, owner, isOwner }: WidgetProps) {
  const { events, social, canInteract } = await loadWidgetData<typeof loadRecentActivityData>("feed", { variant, look, owner, isOwner });

  const now = activityNow();

  return (
    <WidgetCard title="Atividade recente">
      {events.length === 0 ? (
        <p className="text-sm text-contrast/60">
          {isOwner ? "Nada por aqui ainda. Comece um livro!" : "Nenhuma atividade nos últimos meses."}
        </p>
      ) : (
        <ol className={variant === "wide" ? "grid gap-x-8 md:grid-cols-2" : "flex flex-col"}>
          {events.map((event, index) => (
            <li
              key={`${event.kind}-${index}`}
              className={`border-t border-contrast/10 first:border-t-0 ${
                variant === "wide" ? "md:[&:nth-child(2)]:border-t-0" : ""
              }`}
            >
              <ActivityItem
                event={event}
                isMine={isOwner}
                now={now}
                social={social[activityKey(event)]}
                canInteract={canInteract}
                /* Até a borda do cartão (p-5); em duas colunas, até o meio do vão entre elas. */
                bleedClass={variant === "wide" ? "-mx-5 px-5 md:-mx-4 md:px-4" : "-mx-5 px-5"}
              />
            </li>
          ))}
        </ol>
      )}
    </WidgetCard>
  );
}
