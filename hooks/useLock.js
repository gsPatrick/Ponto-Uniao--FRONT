"use client";
import { useCallback, useEffect, useState } from "react";
import { left, mustAsk, opened, pickingFile, shut } from "@/lib/lock";

/** [trancado, abrir]. null enquanto ainda não olhou: a moldura espera, e nada da conta aparece antes da hora. */
export default function useLock(area) {
  const [locked, setLocked] = useState(null);
  const open = useCallback(() => { opened(area); setLocked(false); }, [area]);
  useEffect(() => {
    const look = (fresh) => { if (mustAsk(area, { fresh })) { shut(area); setLocked(true); } else { opened(area); setLocked(false); } };
    look(true);
    const seen = () => (document.visibilityState === "hidden" ? left(area) : look(false));
    const pick = (e) => { if (e.target.matches?.('input[type="file"]')) pickingFile(); };
    document.addEventListener("visibilitychange", seen);
    document.addEventListener("click", pick, true);
    return () => { document.removeEventListener("visibilitychange", seen); document.removeEventListener("click", pick, true); };
  }, [area]);
  return [locked, open];
}
