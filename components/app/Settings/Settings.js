"use client";
/**
 * Settings: configurações por tópicos, com busca.
 *
 * Computador: lista à esquerda, conteúdo à direita; o ponto anda na lista.
 * Celular:    a lista é uma tela; tocar abre o tópico, com seta para voltar.
 * O tópico fica no endereço (?topico=), então o voltar do aparelho funciona.
 *
 * Serve as duas áreas: `topics` é o mapa, `tops` são os tópicos com desenho
 * próprio, `account` a tela com os dados da conta, `who` a linha embaixo do nome,
 * `sheets` as folhas só desta área, por ação,
 * `title`, `first` e `hint` servem a página Sistema do admin; `door` é o atalho no fim da lista, para uma página vizinha (ou uma lista deles),
 * `demo` o que Simular oferece (starts, cases, onReset) e `onDelete` o fim da conta.
 */
import { closeSession, route } from "@/lib/apps";
import copyText from "@/lib/copy";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Avatar from "@/components/atoms/Avatar/Avatar";
import Icon from "@/components/atoms/Icon/Icon";
import { useShell } from "@/components/app/AppShell/AppShell";
import { PageHead } from "@/components/app/Page/Page";
import useSettings from "@/hooks/useSettings";
import { saveCopy } from "@/components/app/DataCenter/copy";
import Simulate from "@/components/app/Simulate/Simulate";
import Support from "@/components/app/Support/Support";
import useAction from "@/hooks/useAction";
import { needNet, notify } from "@/lib/notify";
import { setTwoSteps } from "@/services/account";
import { act as ask } from "@/services/act";
import { useConfig } from "@/services/config";
import { Legal } from "./Extras";
import Items from "./Items";
import AppCard from "@/components/app/AppCard/AppCard";
import Keys from "./Keys";
import Look from "./Look";
import DeleteSheet from "./Delete";
import PasswordSheet from "./Password";
import { EditSheet, NewsSheet, SupportSheet } from "./Sheets";
import { fits, makeSearch, withContacts, withNotices } from "./topics";
import styles from "./Settings.module.css";

const COMMON = { seguranca: Keys, aplicativo: AppCard, personalizacao: Look, termos: Legal, ajuda: Support };
const FIRST = "personalizacao";
const FOUND = 2400;

export default function Settings({ topics, tops, person, account, elsewhere, who = "Ver a conta", demo, sheets = {}, onDelete, title = "Configurações", first = FIRST, hint = "Nada encontrado. Tente outra palavra, como “Pix” ou “senha”.", door }) {
  const { contatos, avisos } = useConfig();
  const { area, leave, setPref, setTheme } = useShell();
  const TOPICS = useMemo(() => withNotices(withContacts(topics, contatos), avisos, area), [topics, contatos, avisos, area]);
  const read = (params = new URLSearchParams(window.location.search)) => { const id = params.get("topico"); return TOPICS.some((t) => t.id === id) ? id : null; };
  const sections = [...new Set(TOPICS.map((t) => t.section))];
  const router = useRouter();
  const search = useMemo(() => makeSearch(TOPICS, elsewhere), [TOPICS, elsewhere]);
  const [settings, save, store] = useSettings();
  // null é a lista no celular; no computador, abre um tópico.
  const params = useSearchParams();
  const [topic, setTopic] = useState(() => read(params));
  const [moved, setMoved] = useState(false);
  const [query, setQuery] = useState("");
  const [found, setFound] = useState(null);
  const [sheet, setSheet] = useState(null);
  const copying = useAction();
  const [y, setY] = useState(0);
  const pushed = useRef(false);
  const panel = useRef(null);
  const list = useRef(null);
  const last = useRef(topic);
  const now = useRef(topic);
  now.current = topic;
  const timer = useRef();

  useEffect(() => {
    const on = () => { pushed.current = false; setMoved(true); setTopic(read()); };
    window.addEventListener("popstate", on);
    return () => { window.removeEventListener("popstate", on); clearTimeout(timer.current); };
  }, []);

  // Um link para outro tópico (menu da conta, avisos) com a tela já aberta.
  useEffect(() => {
    const id = read(params);
    if (id === now.current) return;
    pushed.current = false;
    setMoved(true);
    setTopic(id);
  }, [params]);

  // Troca de tópico: a página volta ao topo; no celular, o foco acompanha.
  useEffect(() => {
    if (moved) {
      window.scrollTo({ top: 0, behavior: "instant" });
      if (window.matchMedia("(max-width: 860px)").matches) {
        if (topic) panel.current.focus({ preventScroll: true });
        else list.current.querySelector(`[data-id="${last.current}"]`)?.focus({ preventScroll: true });
      }
    }
    last.current = topic;
  }, [topic, moved]);

  const current = topic || first;
  // O ponto para na altura do item aberto, qualquer que seja o tamanho do texto.
  useEffect(() => {
    const place = () => { list.current?.parentElement.style.setProperty("--h", `${list.current.parentElement.offsetHeight}px`); const el = list.current?.querySelector(`[data-id="${current}"]`); if (el) setY(el.offsetTop + el.offsetHeight / 2); };
    place();
    const watch = new ResizeObserver(place);
    watch.observe(list.current);
    return () => watch.disconnect();
  }, [current, query]);

  // Resultado da busca: leva até a opção e acende a linha.
  useEffect(() => {
    if (!found) return;
    const frame = requestAnimationFrame(() => panel.current.querySelector(`[data-item="${found}"]`)?.scrollIntoView({ block: "center" }));
    timer.current = setTimeout(() => setFound(null), FOUND);
    return () => { cancelAnimationFrame(frame); clearTimeout(timer.current); };
  }, [found, topic]);

  const open = (id, item = null) => {
    setQuery("");
    setFound(item);
    if (id === topic) return;
    window.history.pushState(null, "", `?topico=${id}`);
    pushed.current = !topic;
    setMoved(true);
    setTopic(id);
  };
  const pick = (r) => (r.href ? router.push(r.href) : open(r.topic, r.item));
  const back = () => {
    if (pushed.current) return window.history.back();
    window.history.replaceState(null, "", window.location.pathname);
    setMoved(true);
    setTopic(null);
  };
  const restore = () => {
    setTheme("encontro");
    Object.entries({ menu: "aberto", barra: "fixo", texto: "normal", contraste: "normal", movimento: "normal" }).forEach(([k, v]) => setPref(k, v));
  };

  // Inativada, a conta ainda existe até a suspensão terminar: a pessoa só sai.
  const end = (stopped) => {
    if (!stopped) { onDelete(); store.clear(); restore(); }
    closeSession(area);
    window.location.href = route("/entrar");
  };

  const ACTIONS = {
    baixar: async () => { if (await copying.run(() => ask("copyData", saveCopy, area, store))) notify("Cópia baixada."); },
    guardar: async () => {
      if (!needNet()) return;
      const reg = await navigator.serviceWorker?.getRegistration(`/${area}`);
      if (!reg?.active) return notify("As telas são guardadas alguns segundos depois de abrir. Tente de novo.");
      notify("Guardando as telas.");
      const line = new MessageChannel();
      line.port1.onmessage = ({ data }) => { window.dispatchEvent(new Event("guardado")); notify(data === "ok" ? "Telas guardadas. Já abrem sem internet." : "Não deu para guardar. Tente de novo."); };
      reg.active.postMessage("guardar", [line.port2]);
    },
    padrao: () => { store.restore(); restore(); notify("Configurações restauradas."); },
    compartilhar: async () => {
      const url = window.location.origin;
      try {
        if (navigator.share) return await navigator.share({ title: "Ponto União", url });
      } catch (e) { if (e.name === "AbortError") return; } // a pessoa desistiu; se o aparelho recusou, copia
      notify(await copyText(url) ? "Endereço copiado." : `Não deu para copiar. O endereço é ${window.location.host}.`);
    },
    recomecar: demo?.onReset,
  };
  // O que não é ação direta abre uma folha.
  const act = (id, item, on) => {
    if (id === "sair") leave({ currentTarget: panel.current.querySelector('[data-item="sair"] button') });
    else if (ACTIONS[id]) ACTIONS[id]();
    else setSheet({ id, item, on });
  };
  const closeSheet = () => setSheet(null);
  const Own = sheets[sheet?.id];

  const { name, groups, note } = TOPICS.find((t) => t.id === current) || TOPICS[0];
  const Top = { ...COMMON, ...tops }[current];
  const results = query.trim() ? search(query).filter((r) => fits(r) && (!r.show || settings[r.show])) : null;

  return (
    <div data-guia="ajustes" className={`${styles.root} ${topic ? styles.inside : ""} ${moved ? styles.moved : ""}`}>
      <div className={styles.head}><PageHead title={title} /></div>
      <div className={styles.side}>
        <label className={styles.search}>
          <Icon name="search" /><span className="sr-only">Buscar nas configurações</span>
          <input type="search" placeholder="Buscar" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === "Enter" && results?.[0] && pick(results[0])} />
        </label>
        <nav ref={list} className={styles.list} aria-label="Tópicos">
          {results ? (
            <>
              <p className="sr-only" role="status">{results.length} {results.length === 1 ? "resultado" : "resultados"}</p>
              {results.map((r) => (
                <button key={`${r.topic}-${r.item || r.name}`} type="button" onClick={() => pick(r)}>
                  <span className={styles.icon}><Icon name={r.href ? "arrow" : TOPICS.find((t) => t.id === r.topic).icon} size={22} /></span>
                  <span><strong>{r.name}</strong><span className={styles.where}>{r.where}</span></span>
                </button>
              ))}
              {!results.length && <p className={styles.none}>{hint}</p>}
            </>
          ) : (
            <>
              <span className={styles.runner} aria-hidden="true" style={{ transform: `translateY(${y}px)` }}><span key={current} /></span>
              {sections.map((s, i) => (
                <div key={s} className={styles.section}>
                  <h2>{s}</h2>
                  {i === 0 && person && (
                    <button type="button" className={styles.person} onClick={() => router.push(account)}>
                      <Avatar name={person} src={settings.foto} className={styles.avatar} />
                      <span><strong>{person}</strong><span className={styles.sub}>{who}</span></span>
                      <span className={styles.next}><Icon name="next" /></span>
                    </button>
                  )}
                  {TOPICS.filter((t) => t.section === s).map((t) => (
                    <button key={t.id} type="button" data-id={t.id} aria-current={t.id === current ? "true" : undefined} onClick={() => open(t.id)}>
                      <span className={styles.icon}><Icon name={t.icon} size={22} /></span>
                      <span><strong>{t.name}</strong><span className={styles.sub}>{t.text}</span></span>
                      <span className={styles.next}><Icon name="next" /></span>
                    </button>
                  ))}
                </div>
              ))}
              {[door].flat().filter(Boolean).map((d) => <div key={d.href} className={styles.section}>{d.section && <h2>{d.section}</h2>}<button type="button" data-guia={`aba:${d.href}`} onClick={() => router.push(d.href)}><span className={styles.icon}><Icon name={d.icon} size={22} /></span><span><strong>{d.name}</strong><span className={styles.sub}>{d.text}</span></span><span className={styles.next}><Icon name="next" /></span></button></div>)}
            </>
          )}
        </nav>
      </div>
      <section key={current} ref={panel} tabIndex={-1} className={styles.panel} aria-label={name}>
        <div className={styles.bar}>
          <button type="button" className={styles.back} aria-label="Voltar à lista" onClick={back}><Icon name="back" size={24} /></button>
          <h2 className={styles.title}>{name}</h2>
        </div>
        {Top && <Top />}
        {(groups.length > 0 || note) && <Items groups={groups} note={note} run={act} go={open} found={found} jobs={{ baixar: { ...copying, wait: "Juntando", again: ACTIONS.baixar } }} />}
      </section>

      {sheet?.id === "editar" && <EditSheet item={sheet.item} value={settings[sheet.item.id]} onSave={save} onClose={closeSheet} />}
      {(sheet?.id === "suporte" || sheet?.id === "problema") && <SupportSheet kind={sheet.id} onClose={closeSheet} />}
      {sheet?.id === "simular" && <Simulate {...demo} onClose={closeSheet} />}
      {sheet?.id === "novo" && <NewsSheet onClose={closeSheet} />}
      {sheet?.id === "duasEtapas" && (
        <PasswordSheet title={sheet.on ? "Ligar duas etapas" : "Desligar duas etapas"} send={sheet.on ? "Ligar" : "Desligar"} onClose={closeSheet}
          text={sheet.on ? "Ao entrar em um aparelho novo, vamos pedir também um código do seu e-mail." : "A sua conta volta a abrir só com a senha."}
          onSend={async (senha) => { await ask("setTwoSteps", setTwoSteps, store, sheet.on, senha); notify(sheet.on ? "Duas etapas ligadas." : "Duas etapas desligadas."); }} />
      )}
      {sheet?.id === "excluir" && <DeleteSheet onClose={closeSheet} onDelete={end} />}
      {Own && <Own settings={settings} onClose={closeSheet} />}
    </div>
  );
}
