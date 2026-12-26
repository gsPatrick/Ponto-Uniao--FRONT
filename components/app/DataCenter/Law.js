"use client";
/** LGPD: o que a pessoa pode pedir, o que autorizou e quem vê os dados. */
import Link from "next/link";
import Icon from "@/components/atoms/Icon/Icon";
import Button from "@/components/atoms/Button/Button";
import Paged from "@/components/molecules/Paged/Paged";
import Items from "@/components/app/Settings/Items";
import useSettings from "@/hooks/useSettings";
import { useState } from "react";
import Problem from "@/components/app/Problem/Problem";
import Talk from "@/components/app/Support/Talk";
import { dropTicket, findTicket, stageOf } from "@/components/app/Support/tickets";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { shortDate, today } from "@/lib/missions";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import { notify } from "@/lib/notify";
import { useConfig } from "@/services/config";
import { askName, dueOf } from "./Sheets";
import { plural } from "@/lib/company";
import styles from "./DataCenter.module.css";

const ALLOW = [{ title: "O que você autoriza", items: [
  { t: "switch", id: "novidades", name: "Receber novidades", text: "Mudanças e recursos novos do Ponto União." },
  { t: "switch", id: "melhorar", name: "Ajudar a melhorar o aplicativo", text: "Envia dados de uso sem o seu nome." },
] }];

const CODE = 6; // letras do número do pedido que a pessoa vê
/** Onde o pedido está e até quando a resposta precisa chegar. */
function where(p, days) {
  const stage = stageOf(p);
  if (stage === "respondido") return "Respondido. Abra para ler.";
  if (stage === "encerrado") return "Encerrado.";
  const due = shortDate(dueOf(p, days));
  if (dueOf(p, days) < today()) return `O prazo passou em ${due}. Cobre a resposta na conversa.`;
  return `${stage === "atendimento" ? "Em atendimento" : "Recebido"}. Resposta até ${due}.`;
}

/** Um pedido: abre a conversa ou é retirado. */
function Ask({ p, onOpen }) {
  const { lgpd: { pedidos }, limites: { prazoDosDados: prazoDias } } = useConfig();
  const [, , store] = useSettings();
  const { run, status, problem, clear } = useAction();
  const number = String(p.id).slice(-CODE);
  const drop = async () => { if (await run(() => act("dropAsk", () => mustSave(dropTicket(store, { list: "pedidos", id: p.id }))))) notify("Pedido retirado."); };
  return (
    <li>
      <div className={styles.ask}><strong>{askName(p, pedidos)}</strong><p>Pedido {number}, {shortDate(p.data)}.</p><p className={stageOf(p) !== "respondido" && dueOf(p, prazoDias) < today() ? styles.late : ""}>{where(p, prazoDias)}</p></div>
      <div className={styles.pair}>
        <button type="button" onClick={onOpen}>Abrir<span className="sr-only"> pedido {number}</span></button>
        <button type="button" aria-busy={status === "loading"} onClick={drop}>{status === "loading" ? "Retirando" : "Retirar"}<span className="sr-only"> pedido {number}</span></button>
      </div>
      {problem && <div className={styles.whole}><Problem problem={problem} onRetry={drop} onRefresh={clear} /></div>}
    </li>
  );
}

export default function Law({ shares, extra, settingsHref, onCopy, onAsk, onTab }) {
  const [settings] = useSettings();
  const { privacidade: { encarregado, email }, lgpd, limites } = useConfig();
  const [talk, setTalk] = useState("");
  const open = talk && findTicket(settings, talk);
  const rights = [
    { icon: "download", name: "Receber uma cópia", text: "Baixe agora o que está salvo aqui.", onClick: onCopy },
    { icon: "edit", name: "Corrigir um dado", text: "Veja o que temos e mude o que estiver errado.", onClick: () => onTab("dados") },
    ...lgpd.pedidos.filter((a) => a.tile).map((a) => ({ icon: a.icon, name: a.name, text: a.tile, onClick: () => onAsk(a.id) })),
    { icon: "exit", name: "Excluir a conta", text: "Apaga os seus dados. Não dá para desfazer.", href: `${settingsHref}?topico=privacidade` },
  ];
  // Pedido de seguro não é sobre dados: aparece em Ajuda, com os do suporte.
  const pedidos = settings.pedidos.filter((p) => p.tipo !== "seguro");
  return (
    <>
      <section className={styles.hero}>
        <div>
          <h2>Os dados são seus.</h2>
          <p>A Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018) garante que você saiba o que guardamos, corrija, leve embora ou peça para apagar.</p>
          <Button onClick={() => onAsk("")}>Fazer um pedido</Button>
        </div>
        <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 24v10a18 18 0 0 0 36 0V24" /><circle cx="32" cy="18" r="9" /></svg>
      </section>

      <ul className={styles.rights}>
        {rights.map(({ icon, name, text, ...rest }) => { const Tag = rest.href ? Link : "button"; return <li key={name}><Tag {...rest} {...(!rest.href && { type: "button" })}><span className={styles.icon}><Icon name={icon} size={24} /></span><strong>{name}</strong><span>{text}</span></Tag></li>; })}
      </ul>

      <div className={styles.groups}>
        <section className={styles.card}>
          <div className={styles.head}><h2>Seus pedidos</h2></div>
          {pedidos.length ? (
            <Paged items={pedidos} size={5} label="Páginas de pedidos">{(part) => <ul className={styles.asks}>
              {part.map((p) => <Ask key={p.id} p={p} onOpen={() => setTalk(`pedidos-${p.id}`)} />)}
            </ul>}</Paged>
          ) : <p>Nenhum pedido até agora. Quando você fizer um, ele aparece aqui com número, situação e prazo.</p>}
          <p className={styles.soft}>A resposta completa sobre quais dados temos chega em até {plural(limites.prazoDosDados, "dia", "dias")}.</p>
        </section>
        <Share title={shares.yes[0]} list={shares.yes[1]} ok />
        <Share title={shares.no[0]} list={shares.no[1]} />
      </div>
      {open && <Talk ticket={talk} onClose={() => setTalk("")} />}
      <Items groups={ALLOW} note={`Pode mudar quando quiser.${LIVE ? "" : " Demonstração: as autorizações só terão efeito com o sistema real."}`} />
      {extra && <section className={styles.care}><h2>{extra.title}</h2><ul>{extra.list.map((t) => <li key={t}>{t}</li>)}</ul></section>}
      <section className={`${styles.card} ${styles.who}`}>
        <div><h2>Encarregado pelos dados</h2>{encarregado && <p><strong>{encarregado}</strong></p>}<p>{encarregado || email ? "É quem responde sobre privacidade." : "O encarregado ainda não foi informado. Faça o pedido por aqui."}</p></div>
        <div className={styles.links}>
          {email ? <a href={`mailto:${email}`}>{email}</a> : <button type="button" onClick={() => onAsk("")}>Fazer um pedido</button>}
          <a href="/privacidade" target="_blank" rel="noopener">Política de privacidade<span className="sr-only"> (abre em outra aba)</span></a>
          <a href="https://www.gov.br/anpd" target="_blank" rel="noopener">Reclamar na ANPD<span className="sr-only"> (abre em outra aba)</span></a>
        </div>
      </section>
    </>
  );
}

const Share = ({ title, list, ok }) => (
  <section className={styles.card}>
    <div className={styles.head}><h2>{title}</h2></div>
    <ul className={styles.share}>{list.map((t) => <li key={t}><Icon name={ok ? "eye" : "lock"} size={22} />{t}</li>)}</ul>
  </section>
);
