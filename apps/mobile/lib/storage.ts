import AsyncStorage from "@react-native-async-storage/async-storage";

/*
 * Valor guardado no aparelho (AsyncStorage) com uma cópia em memória, para
 * ler na hora (o AsyncStorage só responde depois). `load()` traz o salvo
 * uma vez, ao abrir o app; `set()` troca a cópia, avisa quem ouve e grava
 * em segundo plano.
 */
export function persistedValue<T>(key: string, parse: (raw: string | null) => T) {
  let value = parse(null);
  let loaded = false;
  const listeners = new Set<() => void>();

  return {
    get: () => value,
    set(next: T) {
      value = next;
      listeners.forEach((listener) => listener());
      void AsyncStorage.setItem(key, JSON.stringify(next)).catch(() => {});
    },
    async load() {
      if (loaded) return;

      loaded = true;

      try {
        value = parse(await AsyncStorage.getItem(key));
        listeners.forEach((listener) => listener());
      } catch {
        /* Sem leitura: fica o padrão. */
      }
    },
    subscribe(listener: () => void) {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    /* Ao sair da conta: volta ao padrão e apaga o salvo. */
    async clear() {
      value = parse(null);
      listeners.forEach((listener) => listener());
      await AsyncStorage.removeItem(key).catch(() => {});
    },
  };
}
