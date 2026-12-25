"use client";
/**
 * WorkerShirt: pedir a camiseta, só para quem quiser. Ninguém precisa dela para trabalhar.
 * O pedido fica em settings.camiseta: { tamanho, modo, estado, em, motivo }. Recusado, traz o motivo.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { PageHead } from "@/components/app/Page/Page";
import Chips from "@/components/molecules/Chips/Chips";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import useSettings from "@/hooks/useSettings";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { shortDate } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { cancelShirt, orderShirt } from "@/services/profile";
import styles from "./WorkerShirt.module.css";

const SIZES = ["PP", "P", "M", "G", "GG", "XG"].map((s) => [s, s]);
const WAYS = [{ id: "retirada", name: "Retirar" }, { id: "entrega", name: "Receber em casa" }];
/** As etapas do pedido, na ordem. A terceira muda conforme o jeito de receber. */
const stages = (way) => [
  ["pedida", "Pedida", "Dá para cancelar até aqui."],
  ["separada", "Separada", "A sua já tem dono."],
  ["pronta", way === "entrega" ? "A caminho" : "Pronta para retirar", way === "entrega" ? "Vai para o seu endereço." : "O local ainda será definido."],
  ["entregue", "Com você", "Use quando quiser."],
];

function Order({ order, onSave }) {
  const { run, status, problem, clear } = useAction();
  useEffect(clear, [order.estado, clear]); // o pedido andou: a recusa de antes não vale mais
  const drop = async (text) => { if (await run(() => act("cancelShirt", cancelShirt)) && text) notify(text); };
  const what = `Tamanho ${order.tamanho}, ${order.modo === "entrega" ? "para receber em casa" : "para retirar"}. Pedido em ${shortDate(order.em)}.`;
  if (order.estado === "recusada") return (
    <Card title="Não deu para enviar">
      <p>{what}</p>
      {order.motivo && <p className={styles.where}>{order.motivo}</p>}
      <Problem problem={problem} onRetry={() => drop()} />
      <Button full status={status} onClick={() => drop()}>Fazer outro pedido</Button>
      <p className={styles.note}>A camiseta não é exigida. Suas missões e seus ganhos não mudam.</p>
    </Card>
  );
  const list = stages(order.modo);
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
      {done && <Button full variant="quiet" status={status} onClick={() => drop()}>Fazer outro pedido</Button>}
      {!done && <Button full variant="secondary" onClick={() => onSave({ ...order, estado: list[at + 1][0] })}>Simular próxima etapa</Button>}
      <p className={styles.note}>Demonstração: nenhuma camiseta será enviada.</p>
    </Card>
  );
}

function Ask({ address }) {
  const { run, status, problem } = useAction();
  const [size, setSize] = useState("");
  const [way, setWay] = useState(WAYS[0].id);
  const [tried, setTried] = useState(false);
  const noHome = way === "entrega" && !address;
  const send = async () => {
    setTried(true);
    if (!size || noHome) return;
    if (await run(() => act("orderShirt", orderShirt, size, way))) notify("Camiseta pedida.");
  };
  return (
    <Card title="Pedir a minha">
      <div className={`${styles.field} ${styles.sizes}`}><h3>Tamanho</h3><Chips label="Tamanho" options={SIZES} value={size} onChange={setSize} />{tried && !size && <p className={styles.bad} role="alert">Escolha um tamanho.</p>}</div>
      <div className={styles.field}><h3>Como prefere receber?</h3><Segmented label="Como receber" options={WAYS} value={way} onChange={setWay} />
        <p className={styles.where}>{way === "retirada" ? "Local de retirada: exemplo, a definir." : address || "Você ainda não informou o endereço."} {way === "entrega" && <Link href="/autonomo/perfil#dados">{address ? "Mudar endereço" : "Informar endereço"}</Link>}</p></div>
      <Problem problem={problem} onRetry={send} />
      <Button full status={status} onClick={send} aria-disabled={!size || noHome}>Pedir camiseta</Button>
      <p className={styles.note}>Demonstração: nenhuma camiseta será enviada. Se houver algum custo, ele precisa aparecer aqui antes do pedido.</p>
    </Card>
  );
}

export default function WorkerShirt() {
  const [{ camiseta, endereco }, save] = useSettings();
  const set = (order) => save("camiseta", order);
  return (
    <>
      <PageHead title="Camiseta" back={{ href: "/autonomo/perfil", name: "Voltar ao Perfil" }} />
      <div className={styles.screen}>
        <section className={styles.hero}>
          <svg viewBox="0 0 200 190" className={styles.shirt} aria-hidden="true">
            <path d="M68 12 22 34 4 80l30 14 10-16v104h112V78l10 16 30-14-18-46-46-22c-6 14-18 20-32 20S74 26 68 12Z" />
            <g transform="translate(68 74)"><path d="M14 24v10a18 18 0 0 0 36 0V24" /><circle key={camiseta?.estado || "sem"} cx="32" cy="18" r="9" /></g>
          </svg>
          <div><h2>Só se você quiser.</h2><p>A camiseta não é exigida para trabalhar. Sem ela, você reserva, faz missões e recebe do mesmo jeito.</p></div>
        </section>
        {camiseta ? <Order order={camiseta} onSave={set} /> : <Ask address={endereco} />}
      </div>
    </>
  );
}
