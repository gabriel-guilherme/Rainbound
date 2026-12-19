import { useEffect, useSyncExternalStore } from "react";

import { DEFAULT_HOME_SECTIONS, HOME_SECTIONS_COOKIE, readHomeSections, type HomeSectionId } from "@rainbound/core/homeSections";

import { persistedValue } from "../storage";

/*
 * Seções do fim do Início, guardadas no aparelho (no site é um cookie por
 * aparelho; aqui, o AsyncStorage com o mesmo formato e a mesma validação
 * do core). Valor estranho ou ausente: as seções padrão.
 */
const sectionsStore = persistedValue<HomeSectionId[]>(HOME_SECTIONS_COOKIE, (raw) => readHomeSections(raw ?? undefined));

export function useHomeSections() {
  useEffect(() => {
    void sectionsStore.load();
  }, []);

  return useSyncExternalStore(sectionsStore.subscribe, sectionsStore.get);
}

export const sectionsActions = {
  save(sections: HomeSectionId[]) {
    sectionsStore.set([...new Set(sections)]);
  },
  reset() {
    sectionsStore.set(DEFAULT_HOME_SECTIONS);
  },
};

/* Ao sair da conta: volta às seções padrão. */
export function clearHomeSections() {
  return sectionsStore.clear();
}
