"use client";
/** Desenha os grupos de um tópico a partir do mapa em topics.js. */
import { useEffect, useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import Switch from "@/components/atoms/Switch/Switch";
import Chips from "@/components/molecules/Chips/Chips";
import Review from "@/components/molecules/Review/Review";
import { describe, getQueue, subscribe } from "@/lib/outbox";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import LockSetting from "@/components/app/Lock/LockSetting";
import Devices from "./Devices";
import { fits } from "./topics";
import { notify } from "@/lib/notify";
import { useShell } from "@/components/app/AppShell/AppShell";
import useSettings from "@/hooks/useSettings";
import styles from "./Items.module.css";

const PERMISSION = { granted: "Permitida", denied: "Bloqueada", prompt: "Pergunta quando precisar" };

/** Informações lidas do próprio aparelho. */
async function readLive(id, area) {
  if (id === "fila") { const q = getQueue(); return q.length ? describe(q) : "Nada"; }
  if (id === "telas") {
    const names = (await caches.keys()).filter((n) => n.startsWith(`ponto-${area}-`));
    const urls = (await Promise.all(names.map(async (n) => (await caches.open(n)).keys()))).flat().map((r) => new URL(r.url).pathname);
    const n = new Set(urls.filter((u) => u === `/${area}` || u.startsWith(`/${area}/`))).size;
    return n ? `${n} telas` : "Nenhuma ainda";
  }
  if (id === "fuso") return Intl.DateTimeFormat().resolvedOptions().timeZone.split("/").pop().replace(/_/g, " ");
  if (id === "conexao") return navigator.onLine ? "Com internet" : "Sem internet";
  if (id === "espaco") {
    const { usage } = await navigator.storage.estimate();
    return usage < 1e6 ? "Menos de 1 MB" : `${(usage / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`;
  }
  return PERMISSION[(await navigator.permissions.query({ name: id })).state];
}

const MOVES = { conexao: ["online", "offline"], telas: ["guardado"], espaco: ["guardado"] };
function Live({ id }) {
  const { area } = useShell();
  const [value, setValue] = useState("");
  useEffect(() => {
    let on = true;
    const load = () => readLive(id, area).catch(() => "Não informado").then((v) => on && setValue(v));
    load();
    const names = MOVES[id] || [];
    names.forEach((n) => window.addEventListener(n, load));
    const quit = id === "fila" ? subscribe(load) : null;
    return () => { on = false; quit?.(); names.forEach((n) => window.removeEventListener(n, load)); };
  }, [id, area]);
  return <span className={styles.value}>{value}</span>;
}

/** Pergunta só quando a pessoa pede. Depois de bloqueada, só os ajustes do aparelho liberam. */
const ASK = {
  camera: async () => (await navigator.mediaDevices.getUserMedia({ video: true })).getTracks().forEach((t) => t.stop()),
  geolocation: () => new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { timeout: 10000 })),
};
function Perm({ id, name, go }) {
  const [state, setState] = useState("");
  useEffect(() => {
    let on = true;
    let watch;
    const load = () => on && setState(watch.state);
    navigator.permissions?.query({ name: id }).then((p) => { watch = p; load(); p.addEventListener?.("change", load); }).catch(() => on && setState("sem"));
    return () => { on = false; watch?.removeEventListener?.("change", load); };
  }, [id]);
  if (state === "granted") return <span className={styles.value}>Permitida</span>;
  if (state === "denied") return <span className={styles.value}>Bloqueada. Libere nos ajustes do aparelho.</span>;
  if (!state) return null;
  const ask = async () => {
    if (id === "notifications") return go("avisos");
    try { await ASK[id](); setState("granted"); notify("Permitido."); }
    catch (e) { if (e?.name === "NotAllowedError" || e?.code === 1) notify("Não foi permitido. Dá para liberar depois, nos ajustes do aparelho."); else notify("Não deu para usar agora. Tente de novo."); }
  };
  return <button type="button" className={styles.act} onClick={ask}>Permitir<span className="sr-only">, {name}</span></button>;
}

/** A nota do aplicativo é uma resposta: só agradece depois que ela foi guardada. */
function Rate({ item, value, words, store }) {
  const { run, problem } = useAction();
  const send = async (nota, texto) => { if (await run(() => act("rateApp", () => mustSave(store.save({ [item.id]: nota, [`${item.id}Texto`]: texto }))))) notify("Avaliação salva."); };
  return <div className={styles.wrap}><Review label={<strong>{item.name}</strong>} initial={value} text={words} send="Salvar avaliação" onSend={send} /><Problem problem={problem} /></div>;
}

const Text = ({ item }) => <span className={styles.text}><strong>{item.name}</strong>{item.text}</span>;

const Pick = ({ item, value, onChange }) => (
  <label className={styles.line}><Text item={item} />
    <span className={styles.select}>
      <select value={value} onChange={(e) => onChange(e.target.value)}>{item.options.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</select>
      <Icon name="down" size={18} />
    </span>
  </label>
);

function Control({ item, value, words, save, store, run, go, job }) {
  const { prefs, setPref, themeChoice, setTheme } = useShell();
  switch (item.t) {
    case "switch": return <Switch checked={value} onChange={(on) => (item.sure ? run(item.id, item, on) : save(item.id, on))} label={<Text item={item} />} />;
    case "pref": return <Switch checked={prefs[item.id] === item.on} onChange={(on) => setPref(item.id, on ? item.on : "normal")} label={<Text item={item} />} />;
    case "look": return <Pick item={item} value={item.id === "tema" ? themeChoice : prefs[item.id]} onChange={(v) => (item.id === "tema" ? setTheme(v) : setPref(item.id, v))} />;
    case "choice": return <Pick item={item} value={value} onChange={(v) => save(item.id, v)} />;
    case "chips": return <div className={styles.wrap}><Text item={item} /><Chips label={item.name} options={item.options} all={item.all} value={value} onChange={(v) => save(item.id, v)} /></div>;
    case "field": return (
      <button type="button" className={styles.line} onClick={() => run("editar", item)}>
        <Text item={item} /><span className={styles.edit}><span>{value || "Adicionar"}</span><Icon name="next" size={18} /></span>
      </button>
    );
    case "rating": return <Rate item={item} value={value} words={words} store={store} />;
    case "devices": return <Devices />;
    case "lock": return <LockSetting />;
    default: return (
      <div className={styles.line}>
        <Text item={item} />
        {item.t === "info" && <span className={styles.value}>{item.value}</span>}
        {item.t === "setting" && <span className={styles.value}>{value}</span>}
        {item.t === "perm" && <Perm id={item.id} name={item.name} go={go} />}
        {item.t === "live" && <Live id={item.id} />}
        {item.t === "link" && <a className={styles.act} href={item.href} data-guia={`aba:${item.href}`} {...(item.out && { target: "_blank", rel: "noopener" })}>{item.label}<span className="sr-only">, {item.name}{item.out && " (abre em outra aba)"}</span></a>}
        {item.t === "action" && <button type="button" className={`${styles.act} ${item.danger ? styles.danger : ""}`} aria-busy={job?.status === "loading"} onClick={() => run(item.id, item)}>{job?.status === "loading" ? job.wait : item.label}<span className="sr-only">, {item.name}</span></button>}
        {item.t === "topic" && <button type="button" className={styles.act} onClick={() => go(item.to)}>{item.label}<span className="sr-only">, {item.name}</span></button>}
      </div>
    );
  }
}

/** jobs: { [id]: { status, problem, wait, again } }, das ações que esperam resposta; o problema aparece embaixo da linha. */
export default function Items({ groups, note, run, go, found, jobs = {} }) {
  const [settings, set, store] = useSettings();
  // A chave volta sozinha para onde estava; aqui a pessoa fica sabendo.
  const save = (id, v) => { if (set(id, v) === false) notify("Não deu para salvar. Este aparelho está sem espaço livre."); };
  return (
    <div className={styles.root}>
      {groups.length > 0 && (
        <div className={styles.groups}>
          {groups.map((g) => (
            <section key={g.title} className={styles.group}>
              <h3 className={styles.title}>{g.title}</h3>
              <ul>
                {g.items.filter((i) => fits(i) && (!i.show || settings[i.show])).map((i) => (
                  <li key={i.id} data-item={i.id} className={found === i.id ? styles.found : ""}>
                    <Control item={i} value={settings[i.id]} words={settings[`${i.id}Texto`]} save={save} store={store} run={run} go={go} job={jobs[i.id]} />
                    {jobs[i.id] && <Problem problem={jobs[i.id].problem} onRetry={jobs[i.id].again} />}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
      {note && <p className={styles.note}>{note}</p>}
    </div>
  );
}
