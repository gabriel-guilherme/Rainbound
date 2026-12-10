"use client";

import { RefreshCw } from "lucide-react";
import { useState, type ReactNode } from "react";

import FormError from "@/components/common/FormError";
import { flushOfflineQueue } from "@/lib/offline/queue";

/*
 * Seção "Esperando para sincronizar" da página /offline: os cartões dos
 * livros com leituras que ainda não subiram e, com internet, o botão que
 * envia tudo.
 */
export default function PendingChanges({
  isOnline,
  onSynced,
  children,
}: {
  isOnline: boolean;
  onSynced: () => void;
  children: ReactNode;
}) {
  const [isSyncing, setIsSyncing] = useState(false);
  const [error, setError] = useState("");

  async function sync() {
    setError("");
    setIsSyncing(true);

    const synced = await flushOfflineQueue({ force: true });

    setIsSyncing(false);
    if (!synced) setError("Não foi possível sincronizar. Tente de novo.");
    onSynced();
  }

  return (
    <section aria-labelledby="pending-changes" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="pending-changes" className="title-shelf text-3xl">
          Esperando para sincronizar
        </h2>

        {isOnline && (
          <button
            type="button"
            onClick={sync}
            disabled={isSyncing}
            className="btn-shelf btn-outline disabled:cursor-wait disabled:opacity-60"
          >
            <RefreshCw size={16} aria-hidden="true" className={isSyncing ? "animate-spin" : ""} />
            {isSyncing ? "Sincronizando..." : "Sincronizar agora"}
          </button>
        )}
      </div>

      <FormError message={error} />

      <ul className="flex flex-col gap-3">{children}</ul>
    </section>
  );
}
