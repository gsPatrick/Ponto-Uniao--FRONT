"use client";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const PAUSE = 700; // uma folha fecha e outra abre em seguida: só conta como livre se continuar assim
const TOAST = 4000; // a mensagem de sucesso fica 3,6 s na tela
const busy = () => !!document.querySelector("dialog[open]");

/**
 * Espera a pessoa terminar ou fechar a folha em que está, e a mensagem de sucesso sair. Depois de liberado, continua liberado.
 * Olha o que está aberto de verdade: não importa se a folha fechou no botão, no voltar do aparelho ou porque a tela trocou.
 */
export default function useFreeScreen() {
  const path = usePathname();
  const [free, setFree] = useState(false);
  const quiet = useRef(0); // até quando a mensagem está na tela
  useEffect(() => {
    if (free) return;
    if (!busy() && Date.now() >= quiet.current) { setFree(true); return; }
    let timer = 0;
    // A conta não recomeça a cada mudança: tela que não para de se mexer também libera.
    const look = () => { if (!timer && !busy()) timer = setTimeout(check, Math.max(PAUSE, quiet.current - Date.now())); };
    const check = () => { timer = 0; if (busy()) return; if (Date.now() < quiet.current) look(); else setFree(true); };
    const hold = () => { quiet.current = Date.now() + TOAST; };
    const seen = new MutationObserver(look);
    seen.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
    window.addEventListener("aviso", hold);
    look();
    return () => { clearTimeout(timer); seen.disconnect(); window.removeEventListener("aviso", hold); };
  }, [free, path]);
  return free;
}
