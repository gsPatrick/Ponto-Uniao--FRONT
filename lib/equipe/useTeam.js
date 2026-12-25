"use client";
import { useMemo, useSyncExternalStore } from "react";
import build from "@/lib/equipe/view";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { getTeam, subscribeTeam } from "@/services/equipe/store";
import { companyStore, workerStore } from "@/services/settings";

/** Tudo o que o painel mostra. É null só no servidor; a moldura espera por ele. */
export default function useTeam() {
  const team = useSyncExternalStore(subscribeTeam, getTeam, () => null);
  const data = useDemo();
  const [shop] = useSettings(companyStore);
  const [me] = useSettings(workerStore);
  return useMemo(() => (team && data ? build(team, data, shop, me) : null), [team, data, shop, me]);
}
