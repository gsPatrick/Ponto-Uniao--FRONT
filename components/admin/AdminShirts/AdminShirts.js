"use client";
/** AdminShirts: cada camiseta pedida, do pedido à entrega. Dá para mudar várias de uma vez. */
import { useMemo, useState } from "react";
import { Alert, Blank, Decide, Facts, Filters, Foot, Head, List, Person, PickBar, Row, Soft, Steps, Sum } from "@/components/admin/Kit";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import { RealFrame } from "@/components/admin/AdminPeople/RealFile";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useAction from "@/hooks/useAction";
import useAdmin from "@/hooks/useAdmin";
import useFilters from "@/hooks/useFilters";
import { oldest, waitOf } from "@/lib/admin/queues";
import { LIVE } from "@/lib/api";
import { SHIRT_TABS, nextStep, shirtText, stateText } from "@/lib/admin/requests";
import { plural } from "@/lib/company";
import { iso, sentence, shortDate } from "@/lib/missions";
import { brl } from "@/lib/themes";
import { notify } from "@/lib/notify";
import { has } from "@/lib/search";
import { act } from "@/services/act";
import { confirmShirtPix, moveShirts, refuseShirt, shirtsNow } from "@/services/admin/atendimento";
import styles from "@/components/admin/AdminMoney/Proof.module.css";

const NONE = { pagamento: "Nenhum Pix de camiseta para conferir. Quando alguém pagar, o comprovante aparece aqui.", analise: "Nenhuma foto para conferir. Quem já tem a camiseta envia uma foto, e ela aparece aqui.", pedida: "Nenhum pedido novo de camiseta. Quando alguém pedir, aparece aqui.", separada: "Nenhuma camiseta separada para enviar.", pronta: "Nenhuma camiseta a caminho.", entregue: "As camisetas entregues ficam aqui.", recusada: "Nenhum pedido recusado." };
const NO_PHOTO = [["nitida", "A foto não está nítida"], ["camiseta", "Não dá para ver a camiseta"], ["marca", "A camiseta não é a do Ponto União"], ["rosto", "Não dá para ver quem está na foto"]];
const NO_PIX = [["chegou", "O Pix não chegou na conta"], ["valor", "O valor do Pix está diferente"], ["ler", "Não dá para ler o comprovante"], ["outro", "O comprovante não é deste pedido"]];
const NO = [["tamanho", "Este tamanho acabou"], ["endereco", "O endereço está incompleto"], ["fim", "As camisetas acabaram"]];
const WAY = ["pedida", "separada", "pronta", "entregue"], WAY_NAMES = ["Pedida", "Separada", "A caminho", "Entregue"], ART = { pagamento: "pix", analise: "camiseta", pedida: "camiseta", separada: "embalagem", pronta: "carga", entregue: "feito", recusada: "falhou" };
const dayOf = (at) => shortDate(iso(new Date(at)));
/** O que acontece ao passar de etapa, dito antes. */
const AFTER = { separada: "A pessoa é avisada de que a camiseta foi separada e não pode mais cancelar.", pronta: "A pessoa é avisada de que já pode esperar a entrega ou retirar.", entregue: "A pessoa é avisada, e o check-in dela é liberado." };
function ShirtSheet({ shirt: c, onClose }) {
  const [refusing, setRefusing] = useState(false), { run, status, problem } = useAction(), step = nextStep(c), photo = c.modo === "foto", pix = c.estado === "pagamento", paid = c.total > 0 && !pix;
  const move = async (close) => { if (await run(() => (pix ? act("confirmShirtPix", confirmShirtPix, c.id) : act("moveShirts", moveShirts, [c.id], step.para)))) { notify(pix ? "Pix confirmado. Agora é só separar a camiseta." : photo ? "Camiseta aprovada." : "Camiseta atualizada."); close(); } };
  const copy = async () => { try { await navigator.clipboard.writeText(`${c.nome}\n${c.endereco}`); notify("Endereço copiado."); } catch { notify("Não deu para copiar. Selecione o endereço e copie."); } };
  return (
    <Sheet title={pix ? (refusing ? "Não confirmar o Pix" : "Pix da camiseta") : photo ? (refusing ? "Recusar a foto" : "Já tem a camiseta") : refusing ? "Recusar o pedido" : "Pedido de camiseta"} onClose={onClose}>{(close) => (
      <>
        <Person name={c.nome} foto={c.foto} text={stateText(c)} />
        {refusing ? <Decide reasons={pix ? NO_PIX : photo ? NO_PHOTO : NO} action={pix ? "Não confirmar" : photo ? "Recusar foto" : "Recusar pedido"} done={pix ? "Pix não confirmado." : photo ? "Foto recusada." : "Pedido recusado."} onBack={() => setRefusing(false)} onDone={close} onRun={({ text }) => act("refuseShirt", refuseShirt, c.id, text)} after={["A pessoa recebe um aviso e lê o motivo.", pix ? "Ela pode enviar outro comprovante." : photo ? "Ela pode enviar outra foto ou pedir uma camiseta." : "Ela pode fazer outro pedido.", paid ? `Ela pagou ${brl(c.total)}. Devolva por Pix: o sistema não devolve sozinho.` : photo ? "Até lá, ela não pode trabalhar." : pix ? "Se algum valor entrou, devolva por Pix." : "Este pedido não volta."]} /> : (
          <>
            {c.motivo && <Alert title={photo ? "Foto recusada" : "Pedido recusado"}><p>{sentence(c.motivo)}</p></Alert>}
            {photo && (LIVE ? <RealFrame arquivo={c.prova} name={`Camiseta de ${c.nome}`} /> : <Soft>Demonstração: aqui aparece a foto da pessoa com a camiseta.</Soft>)}
            {pix && <><p className={styles.sum}>{brl(c.total)}</p><Soft>Procure este valor no extrato do seu banco antes de confirmar.</Soft>{LIVE ? <RealFrame arquivo={c.prova} name={`Comprovante de ${c.nome}`} /> : <Soft>Demonstração: aqui aparece o comprovante do Pix.</Soft>}</>}
            <Facts rows={photo ? [["Enviada em", dayOf(c.desde)]] : [["Tamanho", c.tamanho], ["Como recebe", c.modo === "entrega" ? "Em casa" : "Vai retirar"], ["Endereço", c.endereco], ...(c.total > 0 && !pix ? [["Pagou", brl(c.total)]] : []), ["Pedido em", dayOf(c.desde)]]} />
            <Problem problem={problem} onRetry={() => move(close)} />
            {step && <Foot>
              <Button full status={status} onClick={() => move(close)}>{step.action}</Button><p>{pix ? "A pessoa é avisada, e o pedido vai para a separação." : photo ? "A pessoa é avisada e já pode reservar e fazer o check-in." : `${AFTER[step.para]} Não dá para voltar a etapa.`}</p>
              {c.endereco && <Button full variant="secondary" onClick={copy}>Copiar nome e endereço</Button>}
              <Button full variant="secondary" onClick={() => setRefusing(true)}>{pix ? "O Pix não chegou" : photo ? "Recusar foto" : "Não vai dar para enviar"}</Button>
            </Foot>}
          </>
        )}
      </>
    )}</Sheet>
  );
}
export default function AdminShirts() {
  const all = useAdmin(shirtsNow), f = useFilters({ tabs: SHIRT_TABS.map(([id]) => id) }), { tab, query } = f, [picked, setPicked] = useState([]), [asking, setAsking] = useState(false);
  const here = useMemo(() => all.filter((c) => c.estado === tab).sort((a, b) => a.desde.localeCompare(b.desde)), [all, tab]), list = query.trim() ? here.filter((c) => has(`${c.nome} ${shirtText(c)}`, query)) : here;
  const chosen = list.filter((c) => picked.includes(c.id)), step = here[0] && nextStep({ ...here[0], modo: "entrega" }), one = f.open && all.find((c) => c.id === f.open), toggle = (id) => setPicked(picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]);
  const tabs = SHIRT_TABS.map(([id, name]) => [id, name, all.filter((c) => c.estado === id).length]).filter(([id, , n]) => id !== "recusada" || n || id === tab), waits = tab === "pagamento" || tab === "analise" || tab === "pedida" || tab === "separada";
  return (
    <>
      <Head title="Camisetas" text="Confira o Pix, separe, envie e marque aqui. Quem já tem envia uma foto para você aprovar. Se a camiseta for obrigatória, só trabalha quem está como Entregue." />
      <Filters tabs={tabs} tab={tab} onTab={(t) => { setPicked([]); f.go(t); }} />
      {list.length > 0 && <Sum art={ART[tab]} label={tabs.find(([id]) => id === tab)?.[1]} value={list.length.toLocaleString("pt-BR")}>{waits && oldest(list)}</Sum>}
      {list.length || query ? <List label="Pedidos de camiseta" items={list} filters={f} pick={step && !["analise", "pagamento"].includes(tab) ? { can: () => true, ids: picked, set: setPicked } : undefined} row={(c) => { const w = waits ? waitOf(c) : { text: `Pedido em ${dayOf(c.desde)}` }; return (
        <Row key={c.id} name={c.nome} foto={c.foto} badge="shirt" text={c.modo === "foto" ? "Já tem, enviou foto" : c.modo === "entrega" ? "Receber em casa" : "Vai retirar"} mid={c.modo !== "foto" && WAY.includes(c.estado) && <Steps names={WAY_NAMES} at={WAY.indexOf(c.estado)} />} when={w.text} late={w.late} value={c.modo === "foto" ? "Foto" : c.estado === "pagamento" ? brl(c.total) : `Tam. ${c.tamanho}`} onOpen={() => f.show(c.id)} check={step && !["analise", "pagamento"].includes(tab) ? { on: picked.includes(c.id), label: `Escolher a camiseta de ${c.nome}`, onChange: () => toggle(c.id) } : undefined} />
      ); }} /> : <Blank done={waits}>{NONE[tab]}</Blank>}
      {chosen.length > 0 && step && <PickBar text={plural(chosen.length, "camiseta escolhida", "camisetas escolhidas")} action={`Marcar como ${step.many}`} onClick={() => setAsking(true)} />}
      {asking && step && <Sheet title={`Marcar como ${step.many}`} onClose={() => { setAsking(false); setPicked((l) => l.filter((id) => here.some((c) => c.id === id))); }}>{(close) => (
        <Decide action="Sim, marcar" done="Camisetas atualizadas." onDone={close} onRun={() => act("moveShirts", moveShirts, chosen.map((c) => c.id), step.para)} after={[AFTER[step.para].replace("A pessoa é avisada", chosen.length > 1 ? "Cada pessoa é avisada" : "A pessoa é avisada"), "Não dá para voltar a etapa."]}>
          {chosen.length > 0 && <Soft>{plural(chosen.length, "camiseta", "camisetas")}: {chosen.slice(0, 3).map((c) => c.nome).join(", ")}{chosen.length > 3 && ` e mais ${chosen.length - 3}`}.</Soft>}
        </Decide>
      )}</Sheet>}
      {one && <ShirtSheet key={one.id} shirt={one} onClose={() => f.show(null)} />}
    </>
  );
}
