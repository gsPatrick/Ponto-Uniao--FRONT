"use client";
/** Desconfiar de um documento: o que a equipe viu, o que para, o que cada um lê e quais missões cancelar. A palavra "fraude" fica só do lado da equipe. */
import { useEffect, useState } from "react";
import { Alert, Decide } from "@/components/admin/Kit";
import { DOUBT, NEUTRAL } from "@/lib/admin/reasons";
import { CHECKING_SAYS } from "@/lib/blocked";
import { act } from "@/services/act";
import { bookingsOf, locksNow, suspectPaper } from "@/services/admin/cadastros";
import { subscribeAdmin } from "@/services/admin/store";
import Bookings, { cancelSays } from "./Bookings";
import { Reads } from "./Files";

export default function Suspect({ paper, onBack, onDone }) {
  const [, turn] = useState(0), list = bookingsOf(paper.conta), [picked, setPicked] = useState([]), shop = paper.area === "empresa", locks = locksNow(paper.area);
  useEffect(() => subscribeAdmin(() => turn((n) => n + 1)), []); // com a API, as missões chegam depois de a folha abrir
  const says = locks ? (shop ? CHECKING_SAYS : "Sua conta está em verificação. Por enquanto não dá para reservar. Se precisar, fale com o suporte.") : NEUTRAL;
  return (
    <Decide ask="O que você viu de estranho?" reasons={DOUBT.map(([id, name]) => [id, name])} action="Abrir verificação" done="Verificação aberta." onBack={onBack} onDone={onDone}
      onRun={({ id, text }) => act("suspectPaper", suspectPaper, paper.id, { recusa: DOUBT.find(([x]) => x === id)?.[2] || "suspeita", nota: text, reservas: picked })}
      after={[
        locks ? (shop ? "A empresa para de publicar até você decidir. O que já foi publicado continua, e quem trabalhou recebe." : "A pessoa para de reservar até você decidir. O saldo, o extrato e o Pix continuam.") : "A conta continua funcionando. Só este documento deixa de valer.",
        "O documento de antes também não vale enquanto isso.", ...cancelSays(picked.length, list.futuras.length), "A conta entra em Verificação, e dá para liberar depois.",
      ]}>
      <Alert title="Só a equipe sabe o motivo"><p>Use quando o documento parece falso ou é de outra pessoa. Se a foto só ficou ruim, volte e escolha “Pedir outro”.</p></Alert>
      <Reads items={[[shop ? "A empresa" : "A pessoa", says]]} />
      {!shop && <Bookings list={list} picked={picked} onPick={setPicked} />}
    </Decide>
  );
}
