"use client";
/**
 * O primeiro acesso: pergunta o que o cadastro não pediu e mostra a tela, parte por parte.
 * settings.guia: "dados" (pergunta e mostra), "telas" (só mostra) ou "feito". A API põe "dados" quando a conta nasce; conta antiga não vê nada.
 * Em Configurações, Ajuda, a pessoa vê de novo: o endereço chega com ?guia=1.
 */
import { useEffect, useState } from "react";
import useFreeScreen from "@/hooks/useFreeScreen";
import useSettings from "@/hooks/useSettings";
import Setup from "./Setup";
import Tour from "./Tour";

export default function Guide({ area }) {
  const [{ guia }, save] = useSettings(), free = useFreeScreen(), [again, setAgain] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("guia")) return;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    setAgain(true);
  }, []);
  if (!free) return null;
  if (guia === "dados" && !again) return <Setup area={area} onDone={() => save("guia", "telas")} />;
  if (again || guia === "telas") return <Tour area={area} again={again} onDone={() => { setAgain(false); if (guia !== "feito") save("guia", "feito"); }} />;
  return null;
}
