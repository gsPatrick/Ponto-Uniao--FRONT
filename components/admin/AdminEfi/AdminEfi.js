"use client";
/** Conta Efí: o dinheiro que está lá cobre tudo? O que está parado, a comissão e o saldo antigo. Ligar e trocar os dados fica em Sistema. */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Problem from "@/components/app/Problem/Problem";
import Paged from "@/components/molecules/Paged/Paged";
import { Alert, Blank, Head, MathRows, Names, Soft, Sum } from "@/components/admin/Kit";
import { OnlyOwner } from "@/components/admin/AdminSystem/topics/Owners";
import useAction from "@/hooks/useAction";
import useAdmin from "@/hooks/useAdmin";
import { balanceOf, heldText, problemLink, problemText, problemValue, shareState, shareWait, shareWeek, WAIT_LINK, waitText } from "@/lib/admin/efi";
import { ago } from "@/lib/admin/queues";
import { plural } from "@/lib/company";
import { dayShort } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { brl } from "@/lib/themes";
import { act } from "@/services/act";
import { checkEfi, efiNow, efiProblemsNow, retryOut, returnedNow, sharesNow, solveEfiProblem } from "@/services/admin/efi";
import { iOwn, useOwners } from "@/services/admin/owners";
import { PassSheet, ReserveSheet, ShareSheet } from "./EfiSheets";
import styles from "./Efi.module.css";

const TITLE = <Head title="Conta Efí" text="O dinheiro que está na Efí, os Pix que esperam e a sua comissão." />, SETUP = "/admin/sistema?topico=automatico";
const hour = (d) => new Date(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
export default function AdminEfi() {
  const owners = useOwners(), efi = useAdmin(efiNow), router = useRouter();
  if (!iOwn(owners)) return <>{TITLE}<OnlyOwner /></>;
  if (!efi.pronta) return <>{TITLE}<p role="status">Buscando a conta.</p></>;
  if (!efi.usada) return <>{TITLE}<Blank action={{ name: "Preparar a conta Efí", onClick: () => router.push(SETUP) }}>A conta Efí ainda não está em uso. Quando estiver, você vê aqui quanto tem nela, o que está parado e a sua comissão.</Blank></>;
  return <>{TITLE}<Account efi={efi} /></>;
}
function Account({ efi }) {
  const back = useAdmin(returnedNow), [x, setX] = useState(null), [open, setOpen] = useState(""), { run, status, problem } = useAction(), { saida: out } = efi;
  const check = () => run(async () => setX(await act("checkEfi", checkEfi)));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { check(); }, []);
  const b = x && balanceOf(x), close = () => setOpen("");
  return (
    <>
      <Sum label="Na conta da Efí" value={x ? x.naConta : "Conferindo"} action={{ name: "Conferir de novo", icon: "turn", status, onClick: check }}>{x ? <>{efi.ligado ? "Pagamento automático ligado" : "Pagamento automático desligado"}. Conferido às {hour(x.conferidaEm)}.</> : "Perguntando para a Efí quanto tem lá."}</Sum>
      <Problem problem={problem} onRetry={check} />
      {efi.exemplo && <div className={styles.note}><Soft>Demonstração: os números são de exemplo, e nada é enviado para a Efí.</Soft></div>}
      {out.parada && <Stopped out={out} />}
      <div className={styles.pair}>
        <section className={styles.box} aria-label="O dinheiro cobre tudo?"><h2>O dinheiro cobre tudo?</h2>
          {b ? <>{b.ok ? <p><strong>{b.title}.</strong> {b.say}</p> : <Alert title={b.title}><p>{b.say}</p></Alert>}<MathRows rows={b.rows} />
            {heldText(x) && <p>{heldText(x)}</p>}
            {x.aMais > 0 && <Soft>{brl(x.aMais)} não têm dono no sistema. Pode ser um depósito seu ou uma devolução que falta registrar.</Soft>}</> : <Soft>{problem ? "Sem resposta da Efí, não dá para dizer." : "Fazendo a conta."}</Soft>}
          <div className={styles.line}><span><strong>Reserva: {brl(efi.reserva)}</strong>Fica sempre na conta, para tarifas e devoluções.</span><button type="button" className={styles.link} onClick={() => setOpen("reserva")}>Mudar</button></div>
        </section>
        <Share x={x} onAsk={() => setOpen("comissao")} />
      </div>
      <div className={styles.pair}>
        <Waiting out={out} back={back} />
        <section className={styles.box} aria-label="Saldo antigo das empresas"><h2>Saldo antigo das empresas</h2><p>O que elas tinham com você antes do automático. Passe para a Efí e as próximas missões saem de lá.</p><Button variant="secondary" onClick={() => setOpen("passar")}>Ver e passar o saldo</Button>
          <Link className={styles.link} href={SETUP}>Trocar os dados ou desligar a Efí</Link></section>
      </div>
      <Odd />
      {open === "passar" && <PassSheet on={efi.ligado} onClose={close} onDone={check} />}{open === "comissao" && <ShareSheet value={x.comissao} onClose={close} onDone={check} />}{open === "reserva" && <ReserveSheet value={efi.reserva} onClose={close} onDone={check} />}
    </>
  );
}
function Stopped({ out }) {
  const { run, status, problem } = useAction();
  const again = async () => { if (await run(() => act("retryOut", retryOut))) notify("Tentando de novo. Se a Efí aceitar, a fila anda."); };
  return <div className={styles.stop}><Alert title="Os Pix pela Efí pararam"><p>{out.motivo} O valor de cada pessoa está guardado.{out.tentaEm && ` O sistema tenta de novo às ${hour(out.tentaEm)}.`}</p><Button status={status} onClick={again}>Tentar agora</Button><Problem problem={problem} onRetry={again} /></Alert></div>;
}
function Share({ x, onAsk }) {
  const { pronta, itens } = useAdmin(sharesNow);
  return (
    <section className={styles.box} aria-label="Sua comissão"><h2>Sua comissão</h2>
      <p className={styles.big}>{x ? brl(x.comissao) : "Conferindo"}</p><Soft>Sai sozinha uma vez por semana, depois dos Pix das pessoas.</Soft>
      {x?.comissao > 0 && (shareWait(x) ? <p>{shareWait(x)}</p> : <Button variant="secondary" onClick={onAsk}>Receber agora</Button>)}
      {!pronta ? <Soft>Buscando as anteriores.</Soft> : itens.length > 0 && <><h3>As últimas</h3><Paged items={itens} size={4} label="Páginas das comissões">{(slice) => <Names items={slice.map((s) => ({ id: s.id, name: shareState(s), text: `${shareWeek(s.semana && dayShort(s.semana))}${s.motivo ? `. ${s.motivo}` : ""}`, value: s.valor }))} />}</Paged></>}
    </section>
  );
}
function Waiting({ out, back }) {
  const router = useRouter();
  return (
    <section className={styles.box} aria-label="Pix que esperam"><h2>Pix que esperam</h2>
      {!out.esperam.length && !back.length && <Soft>Nenhum. Todos os Pix da Efí estão andando.</Soft>}
      {out.esperam.length > 0 && <Names items={out.esperam.map((w) => { const [name, text] = waitText(w.motivo), to = WAIT_LINK[w.motivo]; return { id: w.motivo, name: `${name}: ${plural(w.quantos, "Pix", "Pix")}`, text, value: w.total, onOpen: to && (() => router.push(to)) }; })} />}
      {back.length > 0 && <><h3>Voltaram, falta registrar</h3><Soft>Veja no extrato da Efí quanto voltou e registre em cada um. Até lá, a sua comissão espera.</Soft><Paged items={back} size={5} label="Páginas dos que voltaram">{(slice) => <Names items={slice.map((p) => ({ id: p.id, name: p.nome, foto: p.foto, face: true, text: `Avisado ${ago(p.desde)}`, value: p.total, onOpen: () => router.push(`/admin/pix?aba=feitos&abrir=${encodeURIComponent(p.id)}`) }))} />}</Paged></>}
    </section>
  );
}
/** O que a Efí avisou e não bateu com o sistema. Sai daqui quando alguém diz que resolveu. */
function Odd() {
  const list = useAdmin(efiProblemsNow), { run, problem } = useAction(), [busy, setBusy] = useState("");
  const solve = async (id) => { setBusy(id); if (await run(() => act("solveEfiProblem", solveEfiProblem, id))) notify("Resolvido. Fica no Registro."); setBusy(""); };
  if (!list.length) return null;
  return (
    <section className={styles.box} aria-label="Avisos para conferir"><h2>Avisos para conferir</h2><p>A Efí avisou destes pagamentos, e eles não bateram com o sistema. Nada foi mudado sozinho.</p>
      <Problem problem={problem} />
      <Paged items={list} size={6} label="Páginas dos avisos">{(slice) => <ul className={styles.odd}>{slice.map((p) => { const [name, text] = problemText(p.tipo), value = problemValue(p.detalhe), to = problemLink(p); return (
        <li key={p.id}><span><strong>{name}{value ? `: ${brl(value)}` : ""}</strong>{text}<small>{ago(p.em)}</small></span>
          <div>{to && <Link className={styles.link} href={to}>Abrir</Link>}<button type="button" className={styles.link} disabled={busy === p.id} aria-label={`Já resolvi: ${name}`} onClick={() => solve(p.id)}><Icon name="check" size={18} />Já resolvi</button></div></li>
      ); })}</ul>}</Paged>
    </section>
  );
}
