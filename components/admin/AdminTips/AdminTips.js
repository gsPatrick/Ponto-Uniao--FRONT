"use client";
/** AdminTips: dicas que as pessoas mandaram para o mural. Ler, escolher o assunto e publicar. */
import { useMemo, useState } from "react";
import Avatar from "@/components/atoms/Avatar/Avatar";
import { About, Alert, Blank, Decide, Filters, Foot, Head, List, Person, Sum, Tile } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Chips from "@/components/molecules/Chips/Chips";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { SUBJECTS } from "@/components/worker/WorkerCommunity/tips";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { oldest, waitOf, dot } from "@/lib/admin/queues";
import { has } from "@/lib/search";
import { act } from "@/services/act";
import { decideTip, tipsNow } from "@/services/admin/comunidade";
import styles from "@/components/admin/AdminCommunity/AdminCommunity.module.css";

const TABS = [["analise", "Para ler"], ["publicada", "No mural"], ["recusada", "Recusadas"]], NONE = { analise: "Nenhuma dica para ler. Quando alguém mandar uma, aparece aqui.", publicada: "As dicas que você publicar ficam aqui.", recusada: "Nenhuma dica recusada." };
const NO = [["existe", "Já existe uma dica assim"], ["dados", "Fala de uma loja ou de uma pessoa"], ["confusa", "Não deu para entender"], ["fora", "Não é uma dica de trabalho"]], THEMES = SUBJECTS.filter(([id]) => id !== "todas"), nameOf = (id) => THEMES.find(([k]) => k === id)?.[1] || "";
function TipSheet({ tip: d, onClose }) {
  const [step, setStep] = useState(""), [about, setAbout] = useState(d.assunto), live = d.situacao === "publicada", back = () => setStep(""), first = d.nome.split(" ")[0];
  return (
    <Sheet title={step === "sim" ? "Publicar a dica" : step ? (live ? "Tirar do mural" : "Recusar a dica") : "Dica"} onClose={onClose}>{(close) => (
      <>
        <Person name={d.nome} foto={d.rosto} text={d.situacao === "analise" ? "Mandou esta dica" : live ? `No mural, em ${nameOf(d.assunto)}` : "Dica recusada"} />
        <blockquote className={styles.quote}>{d.texto}</blockquote>
        {step === "sim" ? <Decide ready={!!about} action="Publicar" done="Dica publicada." onBack={back} onDone={close} onRun={() => act("decideTip", decideTip, d.id, "publicar", { assunto: about })} after={["A dica aparece no mural para os trabalhadores, sem o nome de quem escreveu.", `${first} recebe o aviso de que foi publicada.`, "Você pode tirar do mural depois."]}><div className={styles.pickOne}><h3>Em qual assunto?</h3><Chips label="Assunto" options={THEMES} value={about} onChange={setAbout} /></div></Decide>
          : step ? <Decide reasons={NO} action={live ? "Tirar do mural" : "Recusar"} done={live ? "Dica fora do mural." : "Dica recusada."} onBack={back} onDone={close} onRun={({ text }) => act("decideTip", decideTip, d.id, "recusar", { motivo: text })} after={[live ? "A dica some do mural na hora." : "A dica não aparece no mural.", `${first} recebe um aviso e lê o motivo.`, "Você pode publicar depois, se mudar de ideia."]} />
            : <>{d.motivo && <Alert title="Por que foi recusada"><p>{dot(d.motivo)}</p></Alert>}{live && <About items={[["Está no mural", "Os trabalhadores leem sem saber quem escreveu."]]} />}
              <Foot>{!live && <Button full onClick={() => setStep("sim")}>Publicar no mural</Button>}{d.situacao !== "recusada" && <Button full variant="secondary" onClick={() => setStep("nao")}>{live ? "Tirar do mural" : "Recusar"}</Button>}</Foot></>}
      </>
    )}</Sheet>
  );
}
export default function AdminTips() {
  const all = useAdmin(tipsNow), f = useFilters({ tabs: TABS.map(([id]) => id) }), { tab, query } = f, one = f.open && all.find((d) => d.id === f.open);
  const list = useMemo(() => all.filter((d) => d.situacao === tab && (!query.trim() || has(`${d.nome} ${d.texto}`, query))).sort((a, b) => (tab === "analise" ? a.desde.localeCompare(b.desde) : (b.mudouEm || b.desde).localeCompare(a.mudouEm || a.desde))), [all, tab, query]);
  return (
    <>
      <Head title="Dicas" text="Leia o que as pessoas mandaram e escolha o que vai para o mural." />
      <Filters tabs={TABS} tab={tab} onTab={(t) => f.go(t)} />
      {list.length > 0 && <Sum art={{ analise: "ideia", publicada: "feito", recusada: "falhou" }[tab]} label={{ analise: "Dicas para ler", publicada: "Dicas no mural", recusada: "Dicas recusadas" }[tab]} value={list.length.toLocaleString("pt-BR")}>{tab === "analise" && oldest(list)}</Sum>}
      {list.length || query ? <List label="Dicas" search="Buscar por nome ou texto" items={list} filters={f} tiles row={(d) => { const w = waitOf(d); return <Tile key={d.id} face={<Avatar name={d.nome} src={d.rosto} />} name={d.nome} quote={d.texto} lines={tab === "analise" ? [["clock", w.text, w.late]] : []} state={[tab === "publicada" ? nameOf(d.assunto) : tab === "recusada" ? d.motivo : ""]} onOpen={() => f.show(d.id)} />; }} /> : <Blank done={tab === "analise"}>{NONE[tab]}</Blank>}
      {one && <TipSheet key={one.id} tip={one} onClose={() => f.show(null)} />}
    </>
  );
}
