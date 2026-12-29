"use client";
/**
 * DataCenter: tudo o que a plataforma guarda sobre a conta, em três abas.
 *
 * documentos  enviados, gerados e aceitos; cada um abre aqui e pode ser baixado
 * dados       os dados guardados, escondidos até a pessoa pedir para ver
 * lgpd        direitos, autorizações, quem vê o quê e pedidos
 *
 * groups: [{ title, empty, items: [{ id, name, text, icon, state?, make?, details?, extra? }] }]
 *         com `state`, é um documento enviado; com `make()`, um papel gerado (páginas)
 * fields: [{ title, href, action, items: [{ name, value, why, secret, shown }] }]
 * shares: { yes: [título, itens], no: [título, itens] }
 */
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/atoms/Icon/Icon";
import { Empty, PageHead } from "@/components/app/Page/Page";
import Paged from "@/components/molecules/Paged/Paged";
import Segmented from "@/components/molecules/Segmented/Segmented";
import DocumentSheet, { sentFile } from "@/components/organisms/DocumentSheet/DocumentSheet";
import { fileName, saveBlob, savePaper, toPng } from "@/components/organisms/DocumentViewer/save";
import { useShell } from "@/components/app/AppShell/AppShell";
import ExtraDoc from "@/components/app/ExtraDoc/ExtraDoc";
import { docNow } from "@/components/app/ExtraDoc/docs";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { LIVE } from "@/lib/api";
import contaPropria from "@/lib/legal/contaPropria";
import privacidade from "@/lib/legal/privacidade";
import termos from "@/lib/legal/termos";
import { parse } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { acceptance, acceptancePdf } from "@/lib/papers";
import samples from "@/lib/samples";
import Problem from "@/components/app/Problem/Problem";
import { termsNow } from "@/components/app/Terms/now";
import useAction from "@/hooks/useAction";
import { act } from "@/services/act";
import { openPapers } from "@/services/live/documentos";
import { saveCopy } from "./copy";
import kept from "./kept";
import Law from "./Law";
import { PaperSheet, RequestSheet } from "./Sheets";
import styles from "./DataCenter.module.css";

const TABS = [{ id: "documentos", name: "Documentos" }, { id: "dados", name: "Meus dados" }, { id: "lgpd", name: "LGPD" }];
const PAGE = 8;
const LEGAL = { "aceite-termos": termos, "aceite-privacidade": privacidade, "aceite-conta-propria": contaPropria };
/** O aceite do cadastro vira o mais novo quando os termos mudam. */
function signed(item, name, settings, area) {
  const { aceite, aceites = [] } = settings;
  const { version } = termsNow(settings, area);
  const doc = LEGAL[item.id];
  if (!doc) return item;
  if (aceite !== version) return { ...item, text: `Versão ${aceite} aceita. Falta aceitar a ${version}`, status: "Novo aceite pendente", pdf: acceptancePdf(item.id, aceites.find((a) => a.versao === aceite)), make: () => acceptance(doc, name, { version: aceite, em: aceites.find((a) => a.versao === aceite)?.em }), details: [["Versão", aceite], ["Conta", name]] };
  const last = aceites.find((a) => a.versao === version);
  if (!last) return item;
  const on = parse(last.em).toLocaleDateString("pt-BR");
  return { ...item, text: `Versão ${version}, aceita em ${on}`, status: `Aceito em ${on}`, pdf: acceptancePdf(item.id, last), make: () => acceptance(doc, name, { on, em: last.em, by: last.quem }),
    details: [["Versão", version], ["Conta", name], ["Aceito em", on], ...(last.quem ? [["Por", last.quem]] : [])] };
}
/** Os termos são só para ler e aceitar na tela: não baixam. */
const isTerms = (id) => String(id).startsWith("aceite-");
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function DataCenter({ name, groups, fields, shares, extra, settingsHref }) {
  const { area } = useShell();
  const data = useDemo();
  const [settings, , store] = useSettings();
  const more = kept(area, data, settings);
  const join = ([title, list], extra) => [title, [...list, ...extra]];
  const [sheet, setSheet] = useState(null);
  const wanted = useSearchParams().get("aba");
  const tab = TABS.find((t) => t.id === wanted)?.id || TABS[0].id;
  const go = (id) => { window.history.replaceState(null, "", id === TABS[0].id ? window.location.pathname : `?aba=${id}`); window.scrollTo({ top: 0 }); };
  const close = () => setSheet(null);
  const { run, status, problem } = useAction();
  const copy = async () => { if (await run(() => act("copyData", saveCopy, area, store))) notify("Cópia baixada."); };
  const docIs = (d) => { const { state, text } = docNow(d.id, settings.documentos[d.id] || d.state, settings.docPedido); return { state, now: text }; };
  const live = groups.map((g) => ({ ...g, items: g.items.map((d) => (d.state ? { ...d, ...docIs(d) } : signed(d, name, settings, area))) }));

  return (
    <>
      <PageHead title="Documentos e dados">
        <button type="button" className={styles.copy} aria-label="Baixar uma cópia dos meus dados" aria-busy={status === "loading"} onClick={copy}><Icon name="download" size={22} /><span>{status === "loading" ? "Juntando os dados" : "Baixar meus dados"}</span></button>
      </PageHead>
      {problem && <div className={styles.trouble}><Problem problem={problem} onRetry={copy} /></div>}
      <div data-guia="dados">
        <div className={styles.tabs}><Segmented label="Partes de Documentos e dados" options={TABS} value={tab} onChange={go} /></div>
        <div key={tab} className={styles.view}>
          {tab === "documentos" && <ExtraDoc area={area} />}
          {tab === "documentos" && <Papers groups={live} name={name} onOpen={setSheet} />}
          {tab === "dados" && <Held fields={[...fields, ...more.fields]} />}
          {tab === "lgpd" && <Law shares={{ yes: join(shares.yes, more.yes), no: join(shares.no, more.no) }} extra={extra} settingsHref={settingsHref} onCopy={copy} onAsk={(kind) => setSheet({ ask: kind })} onTab={go} />}
        </div>
      </div>
      {sheet?.state && <DocumentSheet item={sheet} name={name} onClose={close} />}
      {sheet?.make && <PaperSheet item={sheet} onClose={close} />}
      {sheet?.ask !== undefined && sheet && <RequestSheet kind={sheet.ask} onClose={close} />}
    </>
  );
}

function Papers({ groups, name, onOpen }) {
  const [query, setQuery] = useState("");
  const q = plain(query.trim());
  const found = groups.map((g) => ({ ...g, items: g.items.filter((d) => plain(`${d.name} ${d.text} ${g.title}`).includes(q)) })).filter((g) => !q || g.items.length);
  const get = async (d) => {
    try {
      const file = sentFile(d.id);
      if (file) saveBlob(file, file.name);
      else if (LIVE && d.state) for (const p of await openPapers(d.id)) saveBlob(p.file, p.file.name);
      else if (d.make) await savePaper({ id: d.file ?? d.id, pdf: d.pdf, pages: d.make() });
      else for (const p of samples(d, name)) saveBlob(await toPng(p.src), fileName(d.id, p.name));
      notify("Documento baixado.");
    } catch { notify("Não foi possível baixar. Tente de novo."); }
  };
  return (
    <>
      <label className={styles.search}><Icon name="search" /><span className="sr-only">Buscar documento</span>
        <input type="search" placeholder="Buscar documento" value={query} onChange={(e) => setQuery(e.target.value)} /></label>
      {found.length ? (
        <div className={styles.groups}>
          {found.map((g) => (
            <section key={g.title} className={styles.card}>
              <div className={styles.head}><h2>{g.title}</h2>{g.link && <Link href={g.link[0]}>{g.link[1]}</Link>}</div>
              {g.items.length ? (
                <Paged items={g.items} size={PAGE} label={`Páginas, ${g.title}`} reset={q}>{(part) => <ul className={styles.docs}>
                  {part.map((d) => (
                    <li key={d.id}>
                      <button type="button" className={styles.doc} onClick={() => onOpen(d)}>
                        <span className={styles.icon}><Icon name={d.icon || "doc"} size={24} /></span>
                        <span className={styles.text}><strong>{d.name}</strong>{d.state ? d.now : d.text}</span>
                      </button>
                      {!isTerms(d.id) && (!d.state || d.state === "ok" || (LIVE && d.state === "analise") || sentFile(d.id)) && <button type="button" className={styles.get} aria-label={`Baixar ${d.name}`} onClick={() => get(d)}><Icon name="download" size={22} /></button>}
                    </li>
                  ))}
                </ul>}</Paged>
              ) : <p className={styles.soft}>{g.empty}</p>}
            </section>
          ))}
        </div>
      ) : <Empty>Nenhum documento com “{query.trim()}”.</Empty>}
    </>
  );
}

const hide = (v) => (v.includes("@") ? v.replace(/^(.{2}).*(@.*)$/, "$1•••$2") : `••••• ${v.replace(/\s/g, "").slice(-2)}`);
function Held({ fields: groups }) {
  // Duas unidades ou duas pessoas podem ter o mesmo nome: cada linha é ela mesma, e mostrar uma não abre a outra.
  const fields = groups.map((g) => ({ ...g, items: g.items.map((i, n) => ({ ...i, id: `${g.title}-${n}` })) }));
  const [open, setOpen] = useState([]);
  const secrets = fields.flatMap((g) => g.items.filter((i) => i.secret && i.value).map((i) => i.id));
  const all = secrets.length > 0 && secrets.every((s) => open.includes(s));
  return (
    <>
      <div className={styles.lead}>
        <p>O que guardamos sobre a conta e por quê. O que pede cuidado fica escondido até você tocar.</p>
        {secrets.length > 0 && <button type="button" aria-pressed={all} onClick={() => setOpen(all ? [] : secrets)}><Icon name="eye" size={22} />{all ? "Esconder tudo" : "Mostrar tudo"}</button>}
      </div>
      <div className={styles.groups}>
        {fields.map((g) => (
          <section key={g.title} className={styles.card}>
            <div className={styles.head}><h2>{g.title}</h2>{g.href && <Link href={g.href}>{g.action || "Corrigir"}<span className="sr-only">, {g.title}</span></Link>}</div>
            {!g.items.length && <p className={styles.soft}>{g.empty}</p>}
            <Paged items={g.items} size={PAGE} label={`Páginas, ${g.title}`}>{(part) => <dl className={styles.held}>
              {part.map((i) => {
                const seen = !i.secret || open.includes(i.id);
                return (
                  <div key={i.id}>
                    <dt><strong>{i.name}</strong>{i.why}</dt>
                    <dd>
                      <span key={String(seen)}>{!i.value ? i.none || "Não informado" : seen ? i.value : hide(i.value)}</span>
                      {i.secret && i.value && <button type="button" aria-pressed={seen} aria-label={`${seen ? "Esconder" : "Mostrar"} ${i.name}`} onClick={() => setOpen(seen ? open.filter((x) => x !== i.id) : [...open, i.id])}><Icon name={seen ? "close" : "eye"} size={20} /></button>}
                    </dd>
                  </div>
                );
              })}
            </dl>}</Paged>
          </section>
        ))}
      </div>
    </>
  );
}
