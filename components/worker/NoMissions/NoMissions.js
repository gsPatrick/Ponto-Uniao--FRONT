"use client";
/** Sem missão para reservar: diz por quê, chama a pessoa a ficar de olho e busca de novo na hora. */
import { useEffect, useRef, useState } from "react";
import Blank from "@/components/app/Blank/Blank";
import Button from "@/components/atoms/Button/Button";
import { noMissions } from "@/lib/worker";
import { notify } from "@/lib/notify";
import { lookAgain } from "@/services/trouble";

export default function NoMissions({ full = 0, day, soft, children }) {
  const [busy, setBusy] = useState(false), here = useRef(true);
  useEffect(() => { here.current = true; return () => { here.current = false; }; }, []);
  const look = async () => {
    setBusy(true);
    const ok = await lookAgain();
    if (!here.current) return; // chegou missão: a lista já tomou o lugar
    setBusy(false);
    notify(ok ? "Nada novo por enquanto." : "Não deu para buscar agora. Tente de novo.");
  };
  return <Blank soft={soft} {...noMissions(full, day)}><Button status={busy ? "loading" : "idle"} onClick={look}>Buscar de novo</Button>{children}</Blank>;
}
