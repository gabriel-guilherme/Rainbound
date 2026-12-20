/*
 * Tarefas em segundo plano e cache de chamadas externas (catálogos) sem
 * depender de quem roda o core. O padrão serve à API (Node, processo que
 * fica no ar): a tarefa roda solta e o cache fica em memória. Um ambiente
 * em que a função termina com a resposta (serverless) registra os seus por
 * configureRuntime. Fica no globalThis para valer mesmo se o módulo for
 * carregado mais de uma vez no mesmo processo.
 */

export type BackgroundRunner = (task: () => Promise<unknown>) => void;

export type CacheOptions = { revalidate: number };

export type CacheAdapter = <Args extends unknown[], Result>(
  fn: (...args: Args) => Promise<Result>,
  keyParts: string[],
  options: CacheOptions,
) => (...args: Args) => Promise<Result>;

type Runtime = { runInBackground: BackgroundRunner; cache: CacheAdapter };

const runDetached: BackgroundRunner = (task) => {
  void task().catch((error) => {
    console.error("[segundo plano] Tarefa falhou:", error);
  });
};

const MAX_MEMORY_ENTRIES = 500;

const memoryCache: CacheAdapter = (fn, keyParts, { revalidate }) => {
  const entries = new Map<string, { expiresAt: number; value: Promise<unknown> }>();

  return (...args) => {
    const key = JSON.stringify([keyParts, args]);
    const now = Date.now();
    const hit = entries.get(key);

    if (hit && hit.expiresAt > now) return hit.value as ReturnType<typeof fn>;

    const value = fn(...args);
    entries.set(key, { expiresAt: now + revalidate * 1000, value });
    value.catch(() => entries.delete(key));

    if (entries.size > MAX_MEMORY_ENTRIES) {
      const oldest = entries.keys().next().value;
      if (oldest !== undefined) entries.delete(oldest);
    }

    return value;
  };
};

const globalRuntime = globalThis as unknown as { __rainboundRuntime?: Partial<Runtime> };

function current(): Runtime {
  return { runInBackground: runDetached, cache: memoryCache, ...globalRuntime.__rainboundRuntime };
}

export function configureRuntime(runtime: Partial<Runtime>) {
  globalRuntime.__rainboundRuntime = { ...globalRuntime.__rainboundRuntime, ...runtime };
}

/* Roda depois da resposta; falha só vai para o log. */
export function runInBackground(task: () => Promise<unknown>) {
  current().runInBackground(task);
}

/*
 * Guarda o resultado por `revalidate` segundos. O adaptador é escolhido na
 * primeira chamada (o Next já registrou o dele até lá).
 */
export function cached<Args extends unknown[], Result>(
  fn: (...args: Args) => Promise<Result>,
  keyParts: string[],
  options: CacheOptions,
): (...args: Args) => Promise<Result> {
  let wrapped: ((...args: Args) => Promise<Result>) | null = null;

  return (...args) => {
    wrapped ??= current().cache(fn, keyParts, options);
    return wrapped(...args);
  };
}
