"use client";
/**
 * WorkerShirt: pedir a camiseta. Quando ela é obrigatória, o check-in só abre depois que a equipe marca que a pessoa recebeu.
 * Quem já tem a camiseta envia uma foto, e a equipe aprova.
 * O pedido fica em settings.camiseta: { tamanho, modo, estado, em, motivo }. Na foto, modo é "foto" e o estado começa em "analise". Recusado, traz o motivo.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { PageHead } from "@/components/app/Page/Page";
import Segmented from "@/components/molecules/Segmented/Segmented";
import ShirtPhoto, { OWN } from "@/components/worker/ShirtPhoto/ShirtPhoto";
import ShirtPay, { sendsPix, usePix } from "@/components/worker/ShirtPay/ShirtPay";
import ShirtFields, { shirtLacks } from "@/components/worker/ShirtFields/ShirtFields";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import useSettings from "@/hooks/useSettings";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { brl } from "@/lib/themes";
import { prazo } from "@/lib/regras-texto/escrever";
import { shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import PartOff from "@/components/app/PartOff/PartOff";
import { partOn } from "@/lib/parts";
import { useConfig } from "@/services/config";
import { cancelShirt, orderShirt, sendShirtPhoto } from "@/services/profile";
import { useRules } from "@/services/rules";
import { needsShirt, shirtToBook } from "@/lib/booking";
import { shirtTerms } from "@/lib/shirt";
import styles from "./WorkerShirt.module.css";

const HELP = "/autonomo/configuracoes?topico=ajuda";
function Order({ order, on, must, onSave }) {
  const { etapas } = useConfig().camiseta;
  const { run, status, problem, clear } = useAction();
  useEffect(clear, [order.estado, clear]); // o pedido andou: a recusa de antes não vale mais
  const drop = async (text) => { if (await run(() => act("cancelShirt", cancelShirt)) && text) notify(text); };
  const photo = order.modo === "foto", paid = order.total > 0;
  const what = photo ? `Enviada em ${shortDate(order.em)}.` : `Tamanho ${order.tamanho}, ${order.modo === "entrega" ? "para receber em casa" : "para retirar"}. Pedido em ${shortDate(order.em)}${paid ? `, ${brl(order.total)}` : ""}.`;
  if (order.estado === "recusada") return (
    <Card title={photo ? "A foto não foi aceita" : "Não deu para enviar"}>
      <p>{what}</p>
      {order.motivo && <p className={styles.where}>{order.motivo}</p>}
      {paid && <p>Se o Pix saiu da sua conta, não pague de novo. Envie o comprovante outra vez ou <Link href={HELP}>fale com o suporte</Link>.</p>}
      <Problem problem={problem} onRetry={() => drop()} />
      <Button full status={status} onClick={() => drop()}>{!on ? "Entendi" : photo ? "Enviar outra foto ou pedir a camiseta" : paid ? "Enviar comprovante ou pedir de novo" : "Fazer outro pedido"}</Button>
      <p className={styles.note}>{must ? `Ela é obrigatória para trabalhar. ${photo ? "Tente outra vez" : "Faça outro pedido"} ou fale com o suporte.` : "A camiseta não é exigida. Suas missões e seus ganhos não mudam."}</p>
    </Card>
  );
  if (photo) {
    const ok = order.estado === "entregue";
    return (
      <Card title={ok ? "Camiseta aprovada" : "Foto em análise"}>
        <p>{what}</p>
        <ol className={styles.steps}>
          {[["Foto enviada", "Recebemos a sua foto."], ["Aprovada", "Use a camiseta quando for trabalhar."]].map(([name, text], i) => <li key={name} className={ok || !i ? styles.past : ""} aria-current={i === Number(ok) ? "step" : undefined}><BrandMark key={String(ok || !i)} state={ok || !i ? "join" : "loading"} /><div><strong>{name}</strong>{i === Number(ok) && <p>{text}</p>}</div></li>)}
        </ol>
        <Problem problem={problem} onRetry={() => drop(ok ? "" : "Foto retirada.")} />
        <Button full variant="quiet" status={status} onClick={() => drop(ok ? "" : "Foto retirada.")}>{ok ? "Pedir outra camiseta" : "Retirar a foto"}</Button>
        {!LIVE && !ok && <Button full variant="secondary" onClick={() => onSave({ ...order, estado: "entregue" })}>Simular aprovação</Button>}
      </Card>
    );
  }
  const base = etapas[order.modo] ?? Object.values(etapas)[0], list = paid ? [["pagamento", "Pix em conferência", "Já recebemos o comprovante. Não pague de novo."], ...base.map(([id, name, text]) => (id === "pedida" ? [id, "Pix confirmado", "Agora vamos separar a sua."] : [id, name, text]))] : base;
  const at = Math.max(0, list.findIndex(([id]) => id === order.estado));
  const done = at === list.length - 1;
  return (
    <Card title={done ? "Camiseta entregue" : "Seu pedido"}>
      <p>{what}</p>
      {order.prazo && !done && <p><strong>Prazo:</strong> {prazo(...order.prazo)} depois {paid ? "do Pix confirmado" : "do pedido"}.</p>}
      <ol className={styles.steps}>
        {list.map(([id, name, text], i) => <li key={id} className={i <= at ? styles.past : ""} aria-current={i === at ? "step" : undefined}><BrandMark key={String(i <= at)} state={i <= at ? "join" : "empty"} /><div><strong>{name}</strong>{i === at && <p>{text}</p>}</div></li>)}
      </ol>
      <Problem problem={problem} onRetry={() => drop(at === 0 ? "Pedido cancelado." : "")} />
      {paid && at < 2 && <p className={styles.note}>Quer desistir? <Link href={HELP}>Fale com o suporte</Link>.</p>}
      {at === 0 && !paid && <Button full variant="quiet" status={status} onClick={() => drop("Pedido cancelado.")}>Cancelar pedido</Button>}
      {done && on && <Button full variant="quiet" status={status} onClick={() => drop()}>Fazer outro pedido</Button>}
      {!LIVE && !done && <Button full variant="secondary" onClick={() => onSave({ ...order, estado: list[at + 1][0] })}>Simular próxima etapa</Button>}
    </Card>
  );
}

function Ask({ address, has }) {
  const pix = usePix();
  const { run, status, problem } = useAction();
  const { modos } = useConfig().camiseta;
  const [value, setValue] = useState({ size: "", way: modos[0].id }), [tried, setTried] = useState(false), [mine, setMine] = useState("pedir"), [photo, setPhoto] = useState(null);
  const own = mine === "tenho" && !has;
  const { size, home } = shirtLacks(value, address), lacks = size || home;
  const send = async () => {
    setTried(true);
    if (own) { if (photo && await run(() => act("sendShirtPhoto", sendShirtPhoto, photo))) notify("Foto enviada."); return; }
    if (lacks) return;
    const { total } = pix.cost(value.way); if (total && !pix.file) return;
    if (await run(() => act("orderShirt", orderShirt, value.size, value.way, sendsPix(pix, value.way)))) notify(total ? "Comprovante enviado." : "Camiseta pedida.");
  };
  return (
    <Card title={has ? "Pedir outra" : "A minha camiseta"}>
      {!has && <Segmented label="Você já tem a camiseta?" options={OWN} value={mine} onChange={(v) => { setMine(v); setTried(false); }} />}
      {own ? <ShirtPhoto value={photo} onChange={setPhoto} tried={tried} /> : <ShirtFields value={value} onChange={setValue} address={address} tried={tried} />}
      {!own && <ShirtPay pix={pix} way={value.way} tried={tried} />}
      <Problem problem={problem} onRetry={send} />
      <Button full status={status} onClick={send} aria-disabled={own ? !photo : lacks || (pix.cost(value.way).total > 0 && !pix.file)}>{own ? "Enviar foto" : pix.cost(value.way).total ? "Já paguei, pedir camiseta" : "Pedir camiseta"}</Button>
    </Card>
  );
}

export default function WorkerShirt() {
  const [{ camiseta, camisetaEm, endereco }, save] = useSettings();
  const set = (order) => { save("camiseta", order); if (order.estado === "entregue") save("camisetaEm", today()); };
  const { values } = useRules(), on = partOn("camiseta", values), required = needsShirt(values), must = required && !camisetaEm;
  if (!on && !camiseta) return <PartOff title="Camiseta" text="A camiseta não é exigida. Suas missões e seus ganhos não mudam." back={{ href: "/autonomo/perfil", name: "Voltar ao Perfil" }} />;
  return (
    <>
      <PageHead title="Camiseta" back={{ href: "/autonomo/perfil", name: "Voltar ao Perfil" }} />
      <div data-guia="camiseta" className={styles.screen}>
        <section className={styles.hero}>
          <svg viewBox="0 0 200 190" className={styles.shirt} aria-hidden="true">
            <path d="M68 12 22 34 4 80l30 14 10-16v104h112V78l10 16 30-14-18-46-46-22c-6 14-18 20-32 20S74 26 68 12Z" />
            <g transform="translate(68 74)"><path d="M14 24v10a18 18 0 0 0 36 0V24" /><circle key={camiseta?.estado || "sem"} cx="32" cy="18" r="9" /></g>
          </svg>
          <div>{must ? <><h2>Você precisa dela para trabalhar.</h2><p>{camiseta && camiseta.estado !== "recusada" ? `${shirtToBook(values) ? "As reservas e o check-in abrem" : "O check-in abre"} quando ${camiseta.modo === "foto" ? "a nossa equipe aprovar a sua foto" : "a nossa equipe marcar que você recebeu a sua"}.` : shirtToBook(values) ? "Sem a camiseta, não dá para reservar nem fazer o check-in. Peça a sua ou, se já tem, envie uma foto." : "Dá para reservar sem a camiseta, mas o check-in só abre depois que a nossa equipe marca que você recebeu a sua."}</p></>
            : required ? <><h2>Você já tem a sua.</h2><p>Confirmada em {shortDate(camisetaEm)}. {shirtToBook(values) ? "As reservas e o check-in estão liberados." : "O check-in está liberado."} Leve a camiseta quando for trabalhar.</p></>
              : <><h2>Só se você quiser.</h2><p>A camiseta não é exigida para trabalhar. Sem ela, você reserva, faz missões e recebe do mesmo jeito.</p></>}
            {on && !camisetaEm && (!camiseta || camiseta.estado === "recusada") && <p><strong>{shirtTerms(values)}</strong></p>}</div>
        </section>
        {camiseta ? <Order order={camiseta} on={on} must={must} onSave={set} /> : <Ask address={endereco} has={!!camisetaEm} />}
      </div>
    </>
  );
}
