"use client";
import { useEffect, useMemo, useState } from "react";
import { homeOf } from "@/services/admin/home";
import { adminNow, subscribeAdmin } from "@/services/admin/store";
import useSettings from "@/hooks/useSettings";
import { adminStore } from "@/services/settings";

/** O Início e a contagem do menu leem o mesmo retrato. Muda quando uma ação grava algo, quando o volume muda e a cada minuto, para os prazos. */
export default function useAdminHome() {
  const [{ volume }] = useSettings(adminStore);
  const [turn, setTurn] = useState(0);
  useEffect(() => { const on = () => setTurn((n) => n + 1), off = subscribeAdmin(on), t = setInterval(on, 60000); return () => { off(); clearInterval(t); }; }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => homeOf(volume), [volume, turn, adminNow()]);
}
