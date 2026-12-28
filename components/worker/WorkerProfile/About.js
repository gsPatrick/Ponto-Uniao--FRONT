"use client";
/** Perfil: a apresentação da pessoa, os documentos e as conquistas. */
import { useEffect } from "react";
import Link from "next/link";
import Avatar from "@/components/atoms/Avatar/Avatar";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Icon from "@/components/atoms/Icon/Icon";
import Items from "@/components/app/Settings/Items";
import Photo from "@/components/app/Settings/Photo";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import { nameIn } from "@/lib/config/listas";
import myParts from "@/components/worker/myParts";
import { grade, score } from "@/lib/worker";
import { useConfig } from "@/services/config";
import { useRules } from "@/services/rules";
import badges, { SHOWN } from "./badges";
import { docNow } from "@/components/app/ExtraDoc/docs";
import { documentsOf } from "./content";
import personal from "./personal";
import Seals from "./Seals";
import { freeRoles } from "./sealData";
import styles from "./About.module.css";

const LINKS = [
  { icon: "list", name: "Minhas missões", href: "/autonomo/missoes?aba=minhas" },
  { icon: "wallet", name: "Extrato", href: "/autonomo/ganhos?aba=extrato" },
  { icon: "doc", name: "Documentos e dados", href: "/autonomo/documentos" },
  { icon: "help", name: "Ajuda", href: "/autonomo/configuracoes?topico=ajuda" },
  { icon: "shield", name: "Seguro de acidentes", sheet: "seguro", part: "seguro" },
  { icon: "shirt", name: "Camiseta", href: "/autonomo/camiseta", part: "camiseta" },
  { icon: "team", name: "Comunidade", href: "/autonomo/comunidade", part: "comunidade" },
  { icon: "heart", name: "Vida", href: "/autonomo/vida", part: "vida" },
];

/** Mostra as já conquistadas mais recentes e as que estão mais perto. */
const nearest = (list) => { const near = list.filter((b) => !b.ok).sort((a, b) => b.now / b.max - a.now / a.max); const next = Math.max(SHOWN / 2, SHOWN - list.filter((b) => b.ok).length); return [...list.filter((b) => b.ok).slice(-(SHOWN - Math.min(next, near.length))), ...near.slice(0, next)]; };

export default function About({ data, settings, name, onSheet }) {
  const { worker } = data;
  const { opcoes, desligados, documentos } = useConfig();
  const parts = myParts(useRules().values, data, settings);
  const links = LINKS.filter((l) => !l.part || parts[l.part]);
  // Quem chega por "Dados pessoais" ou "Missões especiais" já cai no lugar certo.
  useEffect(() => {
    const show = () => ["#dados", "#especiais"].includes(window.location.hash) && document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ block: "start" });
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, []);
  const free = freeRoles(data).length;
  const list = badges(data, settings);
  const got = list.filter((b) => b.ok).length;
  const filled = settings.bio || settings.experiencias.length || settings.transporte;
  return (
    <div className={styles.screen}>
      <section className={styles.hero}>
        <button type="button" className={styles.face} aria-label={settings.foto ? "Ajustar foto" : "Adicionar foto"} onClick={() => onSheet({ id: "foto" })}>
          <Avatar name={name} src={settings.foto} /><span aria-hidden="true"><Icon name="edit" size={22} /></span>
        </button>
        <div className={styles.who}>
          <h2>{name}</h2>
          <p><i aria-hidden="true" />Conta ativa, por conta própria</p>
        </div>
        <dl>
          <div><dt>Pontuação</dt><dd>{score(data).value}</dd></div>
          <div><dt>Nota</dt><dd>{grade(worker)}</dd></div>
          <div><dt>Missões</dt><dd>{worker.done.toLocaleString("pt-BR")}</dd></div>
          <div><dt>Funções</dt><dd>{free}</dd></div>
        </dl>
      </section>

      <ul className={styles.links}>{links.map((l) => <li key={l.name}>{l.href ? <Link href={l.href} data-guia={`aba:${l.href}`}><Icon name={l.icon} size={24} />{l.name}</Link> : <button type="button" onClick={() => onSheet({ id: l.sheet })}><Icon name={l.icon} size={24} />{l.name}</button>}</li>)}</ul>

      <section id="especiais" className={styles.data}>
        <h2>Missões especiais</h2>
        <p>Algumas funções só aparecem liberadas para quem já mostrou que dá conta. Estas conquistas abrem essas missões.</p>
        <Seals data={data} />
      </section>

      <div className={styles.cards}>
        <Card title="Sobre você" action={<button type="button" onClick={() => onSheet({ id: "sobre" })}>{filled ? "Editar" : "Preencher"}</button>}>
          {settings.bio ? <p className={styles.bio}>{settings.bio}</p> : <p className={styles.soft}>Conte em poucas palavras quem você é. A loja lê antes de você chegar.</p>}
          <dl className={styles.facts}>
            <div><dt>Já trabalhou com</dt><dd>{settings.experiencias.length ? settings.experiencias.join(", ") : "Não informado"}</dd></div>
            <div><dt>Como costuma ir</dt><dd>{nameIn(opcoes.transporte, settings.transporte, desligados.transporte, "Não informado")}</dd></div>
            <div><dt>Vai até</dt><dd>{settings.distancia === "todas" ? "Sem limite de distância" : `${settings.distancia} km`}</dd></div>
          </dl>
        </Card>
        <Card title="Documentos" action={<Link href="/autonomo/documentos">Ver todos</Link>}>
          <ul className={styles.docs}>
            {documentsOf(documentos.autonomo, settings.documentos).map((d) => {
              const { state, text } = docNow(d.id, settings.documentos[d.id] || d.state, settings.docPedido);
              return (
                <li key={d.id}><button type="button" onClick={() => onSheet({ id: "documento", item: { ...d, state } })}>
                  <BrandMark key={state} state={state === "ok" ? "join" : "empty"} /><span><strong>{d.name}</strong>{text}</span><Icon name="next" size={18} />
                </button></li>
              );
            })}
          </ul>
        </Card>
        <Card title="Conquistas" action={<button type="button" onClick={() => onSheet({ id: "conquistas" })}>Ver todas</button>}>
          <ul className={styles.badges}>
            {nearest(list).map((b, i) => <li key={b.name} className={b.ok ? styles.ok : ""} style={{ "--i": i }}><BrandMark state={b.ok ? "join" : "empty"} /><strong>{b.name}</strong><span>{b.ok ? b.text : b.left}</span></li>)}
          </ul>
          <p className={styles.soft}>{got} de {list.length} conquistadas.</p>
        </Card>
      </div>

      <section id="dados" className={styles.data}>
        <h2>Seus dados</h2>
        <Photo />
        <Items groups={personal(worker.name)} run={(_, item) => onSheet({ id: "editar", item })} />
      </section>
    </div>
  );
}
