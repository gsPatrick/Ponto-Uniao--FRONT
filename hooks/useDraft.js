"use client";
import { useSyncExternalStore } from "react";
import { workerDraft } from "@/services/onboarding";

/** Rascunho do cadastro: undefined no servidor, null se não há nenhum. */
export default function useDraft(store = workerDraft) {
  return useSyncExternalStore(store.subscribe, store.get, () => undefined);
}
