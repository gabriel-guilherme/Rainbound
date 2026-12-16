import { getRecentActivity } from "../reading/activity";
import { activityKey } from "../reading/activityFormat";
import { getActivitySocial } from "../reading/activitySocial";
import type { WidgetDataProps } from "./types";

/* "Atividade recente": começou, terminou e marcos da sequência, com curtidas e comentários. */
export async function loadRecentActivityData({ variant, owner, isOwner, viewerId }: WidgetDataProps) {
  const events = await getRecentActivity(owner.id, owner.timeZone, variant === "wide" ? 8 : 5, isOwner);
  const social = await getActivitySocial(viewerId, events.map(activityKey));

  return { events, social, canInteract: viewerId !== null };
}
