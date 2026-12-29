"use client";
/** Uma missão por dentro: a equipe, quanto custa e o que já aconteceu. A taxa aparece só aqui: quem trabalha nunca vê. */
import { useRouter } from "next/navigation";
import { About, Flags, Foot, MathRows, Names, Part, Person, Soft, Timeline, Total } from "@/components/admin/Kit";
import RoleArt from "@/components/atoms/RoleArt/RoleArt";
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { hrefOf } from "@/lib/admin/menu";
import { unitText } from "@/lib/admin/queues";
import { counts, missionDay, openIn, personText, roleOf } from "@/lib/admin/missions";
import { whereText } from "@/lib/admin/where";
import { plural } from "@/lib/company";
import { feeOf } from "@/lib/fee";
import { spanText } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { notesNow } from "@/services/admin/atendimento";
import { faltasNow, historyOf } from "@/services/admin/missoes";

const STATE = { proxima: "Ainda não começou", acontecendo: "Acontecendo agora", encerrada: "Terminou", cancelada: "Cancelada" };
const stamp = (at) => new Date(at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }).replace(", ", " às ").replace(":00", "h").replace(/ 0(?=\d+(h|:))/, " ").replace(":", "h");

export default function MissionSheet({ m, team, onClose }) {
  const router = useRouter(), free = openIn(m), pay = m.rate * m.hours, fee = feeOf(pay, m.taxa), seats = team.filter(counts).length, all = (n) => Math.round(n * seats * 100) / 100;
  const caseOf = (p) => (p.status === "falta" ? faltasNow().find((f) => f.mission.id === m.id && f.conta === p.conta)?.id : ["analise", "barrada"].includes(p.status) ? p.caso : "");
  const go = (p, id) => router.push(`/admin/missoes/decidir?${p.status === "falta" ? "aba=faltas&" : ""}abrir=${id}`);
  const notes = hrefOf({ id: "avaliacoes" }), note = notes && notesNow().find((n) => !n.feito && n.loja === m.empresa.nome && n.name === m.name && n.date === m.date);
  const spots = team.map((p, i) => ({ p, i, at: whereText(p) })).filter((x) => x.at);
  return (
    <Sheet title="Missão" onClose={onClose}>
      <Person name={m.empresa.nome} text={unitText(m.unidade.nome)} />
      <Total label={`${STATE[m.state]}. ${missionDay(m)}`} value={m.name} art={<RoleArt role={roleOf(m)} />} late={m.semCheckin.length > 0} />
      <Flags items={[spanText(m.hours), `${brl(m.rate)} por hora`, plural(m.seats, "lugar", "lugares")]} />
      {m.cancelamento && <About items={[["Por que a loja cancelou", m.cancelamento.motivo || "A loja não disse o motivo."]]} />}
      <Part title="Equipe">
        {team.length > 0 ? <Names items={team.map((p, i) => { const id = caseOf(p); return { id: `${p.conta}-${i}`, name: p.nome, face: true, foto: p.foto, text: personText(p), ...(id && { value: "Ver caso", onOpen: () => go(p, id) }) }; })} /> : <Soft>Ninguém reservou{m.state === "proxima" ? " ainda" : ""}.</Soft>}
        {free > 0 && <Soft>{free === 1 ? "Falta 1 pessoa. O lugar continua aberto no aplicativo." : `Faltam ${free} pessoas. Os lugares continuam abertos no aplicativo.`}</Soft>}
      </Part>
      {spots.length > 0 && <Part title={spots.some((x) => x.at.on) ? "Onde está agora" : "Onde estava"}>
        <Names items={spots.map(({ p, i, at }) => ({ id: `onde-${p.conta}-${i}`, name: p.nome, text: at.text, value: "Ver no mapa", onOpen: () => window.open(at.href, "_blank", "noopener") }))} />
        <Soft>A última vez que o aplicativo estava aberto no celular da pessoa. A loja não vê.</Soft>
      </Part>}
      {note && <Foot><Button full variant="secondary" onClick={() => router.push(`${notes}?abrir=${note.id}`)}>Ver nota contestada</Button></Foot>}
      {m.state !== "cancelada" && <Part title="Valores">
        <MathRows rows={[["Cada pessoa recebe", pay], [`Taxa por pessoa, ${m.taxa.toLocaleString("pt-BR")}%`, fee, "+"], [seats ? `A loja paga por ${plural(seats, "lugar ocupado", "lugares ocupados")}` : "Nenhum lugar ocupado", all(pay + fee)]]} />
      </Part>}
      {m.state !== "cancelada" && <About items={[["A taxa é só entre você e a loja", "Quem trabalha vê apenas o valor que recebe."]]} />}
      <Part title="O que já aconteceu"><Timeline items={historyOf(m, team).map((x) => ({ ...x, when: stamp(x.at) }))} /></Part>
    </Sheet>
  );
}
