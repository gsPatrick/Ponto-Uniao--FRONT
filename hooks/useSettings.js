"use client";
import { createContext, useContext, useSyncExternalStore } from "react";
import { workerStore } from "@/services/settings";

/** Qual conjunto de configurações vale aqui. O AppShell troca para o da empresa na área dela. */
export const SettingsStore = createContext(workerStore);

/** [configurações, salvar(id, valor), guardador] */
export default function useSettings(use) {
  const near = useContext(SettingsStore);
  const store = use || near;
  return [useSyncExternalStore(store.subscribe, store.get, () => store.defaults), store.set, store];
}
