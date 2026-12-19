import { Text, View } from "react-native";

import { activityKey, type ActivityEvent } from "@rainbound/core/reading/activityFormat";
import type { loadRecentActivityData } from "@rainbound/core/widgets/feed";

import { useWidgetData } from "@/lib/widgets/data";

import ActivityRow from "./parts/ActivityRow";
import type { WidgetProps } from "./types";
import WidgetCard from "./WidgetCard";
import WidgetState from "./WidgetState";

/*
 * "Atividade recente": começou, terminou (volumes da mesma série juntos, e
 * quando completa a série) e marcos da sequência, do mais novo ao mais
 * antigo, com as curtidas e os comentários. A versão larga traz mais itens
 * (8 contra 5); no celular, os dois numa coluna só.
 */
export default function RecentActivity({ variant, look }: WidgetProps) {
  const query = useWidgetData<typeof loadRecentActivityData>("feed", variant, look);
  const now = Date.now();

  return (
    <WidgetCard title="Atividade recente">
      {!query.data ? (
        <WidgetState query={query} />
      ) : query.data.events.length === 0 ? (
        <Text className="font-sans text-sm text-contrast/70">Nada por aqui ainda. Comece um livro!</Text>
      ) : (
        <View>
          {query.data.events.map((event, index) => (
            <View key={`${event.kind}-${index}`} className={index > 0 ? "border-t border-contrast/10" : ""}>
              {/* A chave sai do evento como no site (as datas não entram nela). */}
              <ActivityRow event={event} social={query.data.social[activityKey(event as unknown as ActivityEvent)]} now={now} />
            </View>
          ))}
        </View>
      )}
    </WidgetCard>
  );
}
