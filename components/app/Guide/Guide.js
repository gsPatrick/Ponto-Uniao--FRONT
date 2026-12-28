"use client";
/**
 * O primeiro acesso: pergunta o que o cadastro não pediu e ensina a usar o sistema, página por página.
 * settings.guia: "dados" (pergunta e ensina), "telas" (só ensina) ou "feito". A API põe "dados" quando a conta nasce; conta antiga não vê nada.
 * Em Configurações, Ajuda, a pessoa vê de novo: o endereço chega com ?guia=1.
 * Começa no Início e continua montado enquanto anda pelas páginas, mesmo com a próxima ainda carregando (ready). ok: a moldura não tem nada mais urgente para mostrar.
 */
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import useFreeScreen from "@/hooks/useFreeScreen";
import useSettings from "@/hooks/useSettings";
import Setup from "./Setup";
import Tour from "./Tour";

export default function Guide({ area, ready, ok }) {
  const [{ guia }, save] = useSettings(), free = useFreeScreen(), home = usePathname() === `/${area}`;
  const [again, setAgain] = useState(false), [at, setAt] = useState(-1);
  const walking = at >= 0;
  useEffect(() => {
    if (!home || !new URLSearchParams(window.location.search).has("guia")) return;
    window.history.replaceState(window.history.state, "", window.location.pathname);
    setAgain(true);
    setAt(0);
  }, [home]);
  if (!ok || !free || !(walking || (home && ready))) return null;
  if (guia === "dados" && !again) return <Setup area={area} onDone={() => save("guia", "telas")} />;
  if (again || guia === "telas") return <Tour area={area} at={at} onAt={setAt} onDone={() => { setAgain(false); setAt(-1); if (guia !== "feito") save("guia", "feito"); }} />;
  return null;
}
