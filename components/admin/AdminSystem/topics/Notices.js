"use client";
/** E-mails, avisos e papéis: do jeito que a pessoa recebe. Tocar em uma frase abre para mudar. */
import { useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Paged from "@/components/molecules/Paged/Paged";
import SearchField, { has } from "@/components/molecules/Search/Search";
import { Card, Filters, Phrase, SaveBar, Setting, Toggle } from "@/components/admin/Kit";
import kit from "@/components/admin/Kit/Adjust.module.css";
import useAction from "@/hooks/useAction";
import useContentDraft from "@/hooks/useContentDraft";
import useRuleDraft, { joinDrafts } from "@/hooks/useRuleDraft";
import { AVISOS, CHANNELS, CONTENT, EMAILS, PAPERS } from "@/lib/admin/content";
import { notify } from "@/lib/notify";
import { act } from "@/services/act";
import { testEmail } from "@/services/admin/conteudos";
import { withExamples } from "@/lib/admin/textCheck";
import { OpenRows } from "./ItemsSheet";
import RuleCards from "./RuleCards";
import styles from "./System.module.css";

const WHO = { autonomo: "Quem trabalha", empresa: "Empresas", todos: "Os dois", pedaco: "Pedaços de aviso" }, WHY = { seguranca: "segurança", dinheiro: "dinheiro", lgpd: "dados pessoais" };
const NOTICES = Object.entries(AVISOS).map(([id, a]) => ({ id: `aviso.${id}`, name: a.nome, kind: a.area }));
const MAILS = Object.entries(EMAILS).map(([id, m]) => ({ id: `email.${id}`, name: m.nome, text: m.quando, kind: m.grupo }));
const TABS = { avisos: [NOTICES, Object.entries(WHO)], emails: [MAILS, [...new Set(MAILS.map((m) => m.kind))].map((g) => [g, g === "Todos" ? "Parte comum" : g])], papeis: [PAPERS.map(([id, name, who]) => ({ id: `papel.${id}`, name, text: who, kind: who })), []] };
const look = (k) => (/titulo/i.test(k) ? styles.big : /botao/i.test(k) ? styles.button : /^linha/.test(k) || k === "motivo" ? styles.foot : "");

function Notice({ id, draft }) {
  const a = AVISOS[id.slice(6)], c = CONTENT[id], now = draft.value(id), put = (k) => (v) => draft.set(id, { ...now, [k]: v });
  return (
    <>
      <div className={styles.phone}><span className={styles.from}><BrandMark />Ponto União, agora</span>{c.parts.map(([k, name, rules]) => <Phrase key={k} label={name} caption={k === "botao" ? "Botão" : undefined} look={k === "titulo" ? styles.head : k === "botao" ? styles.button : ""} value={now[k]} rules={{ ...rules, ...draft.extra }} onChange={put(k)} />)}</div>
      {a.area === "pedaco" ? <p className={styles.say}>Esta frase entra dentro de outros avisos.</p> : c.free.length === 0 ? <p className={styles.say}>Este aviso sai sempre, porque fala de {WHY[a.fixo] ?? "algo importante"}. Dá para mudar o texto, mas não desligar.</p>
        : <div>{c.free.map((ch) => <Setting key={ch} name={CHANNELS[ch]} text={now[ch] ? "Ligado, vale a escolha de cada pessoa." : "Ninguém recebe por aqui."}><Toggle label={CHANNELS[ch]} value={now[ch]} onChange={put(ch)} /></Setting>)}</div>}
    </>
  );
}
/** O e-mail chega como está na tela, mesmo antes de salvar. */
function Try({ id, texts }) {
  const { run, status, problem } = useAction();
  const send = () => run(async () => { const r = await act("testEmail", testEmail, id, texts); notify(r?.enviado ? `Enviado para ${r.para}.` : "O envio de e-mails ainda não está ligado neste servidor."); });
  return <><Button full variant="secondary" status={status} onClick={send}><Icon name="mail" />Mandar um teste para mim</Button><Problem problem={problem} onRetry={send} /></>;
}
function Mail({ id, draft }) {
  const c = CONTENT[id], now = draft.value(id), put = (k) => (v) => draft.set(id, { ...now, [k]: v });
  const line = ([k, name, rules]) => <Phrase key={k} label={name} caption={["titulo", "abertura"].includes(k) ? undefined : name} look={look(k)} value={now[k]} rules={{ ...rules, ...draft.extra }} onChange={put(k)} />, box = c.parts.filter(([k]) => ["assunto", "previa"].includes(k)), rest = c.parts.filter((x) => !box.includes(x));
  return <>{box.length > 0 && <div className={styles.phone}><span className={styles.from}>Na caixa de entrada</span>{box.map(line)}</div>}<div className={styles.mail}><span className={styles.from}><BrandMark />Ponto União</span>{rest.map(line)}</div>{box.length > 0 && <Try id={id.slice(6)} texts={now} />}</>;
}
export default function Notices() {
  const rules = useRuleDraft("avisos"), draft = useContentDraft("avisos"), [tab, setTab] = useState("avisos"), [kind, setKind] = useState("todas"), [query, setQuery] = useState(""), [open, setOpen] = useState(null);
  const [all, kinds] = TABS[tab], shown = all.filter((x) => (kind === "todas" || x.kind === kind) && has(`${x.name} ${x.text ?? ""} ${draft.value(x.id).titulo ?? ""}`, query));
  const go = (t) => { setTab(t); setKind("todas"); setQuery(""); };
  return (
    <div className={kit.topic}>
      <Filters tabs={[["avisos", "Avisos"], ["emails", "E-mails"], ["papeis", "Papéis"]]} tab={tab} onTab={go} kinds={kinds.length ? [["todas", "Todos", all.length], ...kinds.map(([k, n]) => [k, n, all.filter((x) => x.kind === k).length])] : []} kind={kind} onKind={setKind} />
      <Card text={{ avisos: "O que chega no aplicativo e no celular. Toque em um para ver e mudar.", emails: "O que chega por e-mail. Vale para os próximos.", papeis: "O que sai em fatura, extrato e comprovante. O que já foi emitido não muda." }[tab]}>
        {all.length > 12 && <div className={styles.search}><SearchField inside label="Buscar pelo nome ou pelo texto" value={query} onChange={setQuery} /></div>}
        <Paged items={shown} size={12} label="Páginas" reset={`${tab}${kind}${query}`}>{(slice) => <OpenRows label="Textos" onOpen={setOpen} rows={slice.map((x) => ({ ...x, text: tab === "avisos" ? withExamples(draft.value(x.id).texto ?? draft.value(x.id).titulo) : x.text, edited: draft.touched(x.id) }))} />}</Paged>
        {!shown.length && <p className={styles.say}>Nada com “{query.trim()}”. Tente outra palavra.</p>}
      </Card>
      {tab === "avisos" && <RuleCards topic="avisos" draft={rules} />}
      <SaveBar {...joinDrafts(rules, draft)} />
      {open && <Sheet title={CONTENT[open].name} onClose={() => setOpen(null)}>{(close) => <>{open.startsWith("aviso.") ? <Notice id={open} draft={draft} /> : <Mail id={open} draft={draft} />}{draft.touched(open) && <button type="button" className={styles.link} onClick={() => draft.undo(open)}>Voltar ao que era antes</button>}<Button full onClick={close}>Pronto</Button></>}</Sheet>}
    </div>
  );
}
