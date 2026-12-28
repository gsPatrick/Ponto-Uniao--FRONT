"use client";
/**
 * WorkerShirt: pedir a camiseta. Quando ela é obrigatória, o check-in só abre depois que a equipe marca que a pessoa recebeu.
 * O pedido fica em settings.camiseta: { tamanho, modo, estado, em, motivo }. Recusado, traz o motivo.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { PageHead } from "@/components/app/Page/Page";
import ShirtFields, { shirtLacks } from "@/components/worker/ShirtFields/ShirtFields";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import useSettings from "@/hooks/useSettings";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import PartOff from "@/components/app/PartOff/PartOff";
import { partOn } from "@/lib/parts";
import { useConfig } from "@/services/config";
import { cancelShirt, orderShirt } from "@/services/profile";
import { useRules } from "@/services/rules";
import { needsShirt } from "@/lib/booking";
import styles from "./WorkerShirt.module.css";

function Order({ order, on, must, onSave }) {
  const { etapas } = useConfig().camiseta;
  const { run, status, problem, clear } = useAction();
  useEffect(clear, [order.estado, clear]); // o pedido andou: a recusa de antes não vale mais
  const drop = async (text) => { if (await run(() => act("cancelShirt", cancelShirt)) && text) notify(text); };
  const what = `Tamanho ${order.tamanho}, ${order.modo === "entrega" ? "para receber em casa" : "para retirar"}. Pedido em ${shortDate(order.em)}.`;
  if (order.estado === "recusada") return (
    <Card title="Não deu para enviar">
      <p>{what}</p>
      {order.motivo && <p className={styles.where}>{order.motivo}</p>}
      <Problem problem={problem} onRetry={() => drop()} />
      <Button full status={status} onClick={() => drop()}>{on ? "Fazer outro pedido" : "Entendi"}</Button>
      <p className={styles.note}>{must ? "Ela é obrigatória para fazer o check-in. Faça outro pedido ou fale com o suporte." : "A camiseta não é exigida. Suas missões e seus ganhos não mudam."}</p>
    </Card>
  );
  const list = etapas[order.modo] ?? Object.values(etapas)[0];
  const at = Math.max(0, list.findIndex(([id]) => id === order.estado));
  const done = at === list.length - 1;
  return (
    <Card title={done ? "Camiseta entregue" : "Seu pedido"}>
      <p>{what}</p>
      <ol className={styles.steps}>
        {list.map(([id, name, text], i) => <li key={id} className={i <= at ? styles.past : ""} aria-current={i === at ? "step" : undefined}><BrandMark key={String(i <= at)} state={i <= at ? "join" : "empty"} /><div><strong>{name}</strong>{i === at && <p>{text}</p>}</div></li>)}
      </ol>
      <Problem problem={problem} onRetry={() => drop(at === 0 ? "Pedido cancelado." : "")} />
      {at === 0 && <Button full variant="quiet" status={status} onClick={() => drop("Pedido cancelado.")}>Cancelar pedido</Button>}
      {done && on && <Button full variant="quiet" status={status} onClick={() => drop()}>Fazer outro pedido</Button>}
      {!LIVE && !done && <Button full variant="secondary" onClick={() => onSave({ ...order, estado: list[at + 1][0] })}>Simular próxima etapa</Button>}
    </Card>
  );
}

function Ask({ address }) {
  const { run, status, problem } = useAction();
  const { modos } = useConfig().camiseta;
  const [value, setValue] = useState({ size: "", way: modos[0].id }), [tried, setTried] = useState(false);
  const { size, home } = shirtLacks(value, address), lacks = size || home;
  const send = async () => {
    setTried(true);
    if (lacks) return;
    if (await run(() => act("orderShirt", orderShirt, value.size, value.way))) notify("Camiseta pedida.");
  };
  return (
    <Card title="Pedir a minha">
      <ShirtFields value={value} onChange={setValue} address={address} tried={tried} />
      <Problem problem={problem} onRetry={send} />
      <Button full status={status} onClick={send} aria-disabled={lacks}>Pedir camiseta</Button>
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
          <div>{must ? <><h2>Você precisa dela para trabalhar.</h2><p>Dá para reservar sem a camiseta, mas o check-in só abre depois que a nossa equipe marca que você recebeu a sua.</p></>
            : required ? <><h2>Você já tem a sua.</h2><p>Recebida em {shortDate(camisetaEm)}. O check-in está liberado. Leve a camiseta quando for trabalhar.</p></>
              : <><h2>Só se você quiser.</h2><p>A camiseta não é exigida para trabalhar. Sem ela, você reserva, faz missões e recebe do mesmo jeito.</p></>}</div>
        </section>
        {camiseta ? <Order order={camiseta} on={on} must={must} onSave={set} /> : <Ask address={endereco} />}
      </div>
    </>
  );
}
