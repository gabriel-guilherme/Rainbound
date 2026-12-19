/*
 * Aviso de que as notificações de alguém mudaram (chegou uma nova, ou
 * foram lidas em outro aparelho). O core só avisa; quem entrega é quem
 * roda o core (a API manda pelo canal em tempo real, /v1/notifications/
 * stream). Sem ninguém ouvindo, não faz nada. Fica no globalThis para
 * valer mesmo se o módulo for carregado mais de uma vez no mesmo processo.
 */

type Listener = (userIds: string[]) => void;

const registry = globalThis as unknown as { __rainboundNotificationListeners?: Set<Listener> };

function listeners() {
  registry.__rainboundNotificationListeners ??= new Set();

  return registry.__rainboundNotificationListeners;
}

/* Ouve as mudanças; devolve a função que para de ouvir. */
export function onNotificationsChanged(listener: Listener) {
  listeners().add(listener);

  return () => {
    listeners().delete(listener);
  };
}

export function notificationsChanged(userIds: string[]) {
  const unique = [...new Set(userIds)];

  if (unique.length === 0) return;

  for (const listener of listeners()) {
    try {
      listener(unique);
    } catch (error) {
      console.error("[notificações] Aviso em tempo real falhou:", error);
    }
  }
}
