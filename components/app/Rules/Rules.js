"use client";
/**
 * Rules: as regras da área, um assunto por vez.
 *
 * Computador: a lista à esquerda e o assunto aberto à direita.
 * Celular:    o assunto abre embaixo do nome; tocar de novo fecha.
 * Resposta:   o ponto cai no U do assunto aberto, como nas dúvidas do site.
 * O assunto fica no endereço (?assunto=falta): outra tela pode levar direto a ele.
 * O texto vem de lib/regras-texto e os números, das regras de agora (lib/regras-agora.js).
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import { PageHead } from "@/components/app/Page/Page";
import Search, { has } from "@/components/molecules/Search/Search";
import useMedia from "@/hooks/useMedia";
import useOnline from "@/hooks/useOnline";
import { keptText, rulesSeen } from "@/lib/regras-vistas";
import Drawing from "./Drawing";
import styles from "./Rules.module.css";

const LEAD = { autonomo: "O que vale para você, um assunto por vez.", empresa: "O que vale para a sua empresa, um assunto por vez." };
const KEEP = { autonomo: "Uma reserva já feita segue as regras do dia em que você reservou.", empresa: "Uma missão já publicada segue as regras do dia em que foi publicada." };
const day = (at) => new Date(at).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
const textOf = (t) => [t.title, t.lead, t.words, ...t.points.flat()].join(" ");

function Topic({ topic }) {
  const out = topic.link.href.lastIndexOf("/") === 0 && !["/autonomo", "/empresa"].includes(topic.link.href); // página do site
  return (
    <div className={styles.topic}>
      <h2 className={styles.title}>{topic.title}</h2>
      <p className={styles.lead}>{topic.lead}</p>
      <Drawing art={topic.art} />
      <dl className={styles.points}>
        {topic.points.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
      </dl>
      <Button variant="secondary" className={styles.go} {...(out ? { target: "_blank", rel: "noopener" } : { as: Link })} href={topic.link.href}>
        {topic.link.name}{out && <span className="sr-only"> (abre em outra aba)</span>}
      </Button>
    </div>
  );
}

/** O que mudou para esta área: a troca mais nova aberta, as outras a um toque. Sem troca, só a frase do que já foi feito. */
function Changes({ area, versions }) {
  const [all, setAll] = useState(false);
  const shown = all ? versions : versions.slice(0, 1);
  return (
    <section className={styles.changes} aria-label="Mudanças nas regras">
      {versions.length > 0 && <h2>Atualizada em {day(versions[0].em)}</h2>}
      {shown.map((v, i) => (
        <div key={v.versao}>
          {i > 0 && <h3>{day(v.em)}</h3>}
          <dl>{v.itens.map((m) => <div key={m.regra}><dt>{m.nome}</dt><dd>Antes {m.antes}, <strong>agora {m.depois}</strong></dd></div>)}</dl>
        </div>
      ))}
      <p>{KEEP[area]}</p>
      {versions.length > 1 && <Button variant="quiet" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Mostrar só a última" : "Ver mudanças anteriores"}</Button>}
    </section>
  );
}

export default function Rules({ area, topics, versions }) {
  const wanted = useSearchParams().get("assunto");
  const known = topics.some((t) => t.id === wanted) ? wanted : "";
  const narrow = useMedia("(max-width: 1080px)");
  const online = useOnline();
  const [open, setOpen] = useState(known);
  const [query, setQuery] = useState("");
  const list = useRef(null);
  useEffect(() => { if (known) setOpen(known); }, [known]);

  const found = query.trim() ? topics.filter((t) => has(textOf(t), query)) : topics;
  // No computador sempre há um assunto à vista; no celular, só o que a pessoa abriu.
  const on = found.some((t) => t.id === open) ? open : narrow ? "" : found[0]?.id;

  // Quem chegou por um link no celular vai direto ao assunto.
  useEffect(() => { if (known && narrow) list.current?.querySelector(`[data-id="${known}"]`)?.scrollIntoView({ block: "start" }); }, [known, narrow]);

  const pick = (id) => {
    const next = narrow && id === on ? "" : id;
    setOpen(next);
    window.history.replaceState(null, "", next ? `?assunto=${next}` : window.location.pathname);
    // Fechar o de cima sobe a lista: o nome tocado não pode sair da tela.
    if (narrow && next) requestAnimationFrame(() => list.current?.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: "nearest" }));
  };

  return (
    <>
      <PageHead title="Regras" text={LEAD[area]} back={{ href: `/${area}/configuracoes`, name: "Voltar às Configurações" }} />
      {!online && <p className={styles.kept} role="status"><strong>Você está sem internet</strong>{keptText(rulesSeen())}</p>}
      <Changes area={area} versions={versions} />
      <Search label="Buscar uma regra" value={query} onChange={setQuery} />
      <p className="sr-only" role="status">{query.trim() && `${found.length} ${found.length === 1 ? "assunto encontrado" : "assuntos encontrados"}`}</p>
      {found.length ? (
        <ul ref={list} data-guia="regras" className={styles.list}>
          {found.map((t) => {
            const now = t.id === on;
            return (
              <li key={t.id} data-id={t.id} className={`${styles.item} ${now ? styles.open : ""}`}>
                <button type="button" className={styles.name} aria-expanded={now} aria-controls={`regra-${t.id}`} onClick={() => pick(t.id)}>
                  <BrandMark key={String(now)} state={now ? "join" : "empty"} />
                  <span><strong>{t.title}</strong><span>{t.lead}</span></span>
                </button>
                {now && <div id={`regra-${t.id}`} className={styles.panel}><Topic topic={t} /></div>}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className={styles.none}>
          <BrandMark state="empty" />
          <p>Nada encontrado para “{query.trim()}”.</p>
          <Button variant="secondary" onClick={() => setQuery("")}>Ver todas as regras</Button>
          <Button variant="quiet" as={Link} href={`/${area}/configuracoes?topico=ajuda`}>Perguntar ao suporte</Button>
        </div>
      )}
      <p className={styles.foot}>Este é um resumo. O texto completo está nos <a href="/termos" target="_blank" rel="noopener">Termos de uso<span className="sr-only"> (abre em outra aba)</span></a>.</p>
    </>
  );
}
