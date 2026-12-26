"use client";
/**
 * Onboarding: o cadastro completo, depois de confirmar o e-mail. Serve ao autônomo
 * e à empresa; o que muda entre eles vem em `flow` (veja WorkerOnboarding).
 *
 * Um lado é da marca, o outro da etapa, e a divisão muda a cada passo.
 * O ponto percorre o contorno do U conforme o cadastro avança; ao enviar, ele
 * sobe para o lugar. flow.face põe uma foto dentro do ponto.
 *
 * ?etapa= guarda a etapa, então o voltar do navegador funciona. Cada arquivo sobe assim que é
 * escolhido; a imagem fica só na memória desta tela, e o rascunho guarda que ela foi enviada.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import ThemeToggle from "@/components/atoms/ThemeToggle/ThemeToggle";
import Lost from "@/components/app/Lost/Lost";
import Problem from "@/components/app/Problem/Problem";
import SessionEnd from "@/components/app/SessionEnd/SessionEnd";
import useAction from "@/hooks/useAction";
import useDraft from "@/hooks/useDraft";
import useTheme from "@/hooks/useTheme";
import useTrouble from "@/hooks/useTrouble";
import { LIVE } from "@/lib/api";
import { closeSession, openSession, route } from "@/lib/apps";
import { explain } from "@/lib/problems";
import { act } from "@/services/act";
import { startConfig, useConfig } from "@/services/config";
import { startRules, useRules } from "@/services/rules";
import { setTrouble } from "@/services/trouble";
import { Analise, Corrigir, Recusado } from "./Status";
import styles from "./Onboarding.module.css";

const AFTER = { analise: Analise, corrigir: Corrigir, recusado: Recusado };
const TITLES = { revisao: "Está tudo certo?", analise: "Recebemos seu cadastro", recusado: "Seu cadastro não foi aprovado" };
const PHRASES = { analise: "Agora é com a gente.", corrigir: "Quase lá.", recusado: "Dá para resolver.", aprovado: "Tem lugar para você." };
const COVER = 420;
const ENTER = 360;
const refresh = () => { setTrouble(""); window.location.reload(); };
export default function Onboarding({ flow }) {
  const { store, steps, kit, path } = flow;
  const last = steps.length - 1;
  const d = useDraft(store);
  // Aqui não há AppFrame: esta tela liga as regras e a configuração da equipe, e a etapa muda na hora.
  useRules(); useConfig();
  useEffect(() => { startRules(); startConfig(); }, []);
  const [theme, setTheme] = useTheme();
  const [cover, setCover] = useState(true);
  const [asked, setAsked] = useState(-1); // etapa pedida no endereço
  const [files, setFiles] = useState({});
  const [tried, setTried] = useState(false);
  const [failed, setFailed] = useState(0);
  const [sure, setSure] = useState(false);
  const { run, status: sending, problem, clear } = useAction();
  const [said, setSaid] = useState(null); // o campo que a API recusou
  const [ups, setUps] = useState({}); // envio de cada arquivo: { busy } ou { error, again }
  const [ended, setEnded] = useState(false); // a sessão venceu
  const trouble = useTrouble();
  const turns = useRef({});
  const [out, setOut] = useState(false);
  const scroll = useRef(null);
  const title = useRef(null);
  const timer = useRef();

  // Sem conta criada não há o que completar.
  const lost = d === null || d?.status === "email";
  useEffect(() => { if (lost && !out) window.location.replace(flow.start); }, [lost, out, flow]);
  useEffect(() => { if (d?.status === "concluido") window.location.replace(flow.area); }, [d?.status, flow]);
  useEffect(() => {
    const end = () => setEnded(true);
    window.addEventListener("sessao", end);
    return () => window.removeEventListener("sessao", end);
  }, []);
  useEffect(() => {
    const read = () => { setTried(false); clear(); setAsked(steps.findIndex((s) => s.id === new URLSearchParams(window.location.search).get("etapa"))); };
    read();
    const t = setTimeout(() => setCover(false), COVER);
    const back = (e) => { if (e.persisted) window.location.reload(); };
    window.addEventListener("popstate", read);
    window.addEventListener("pageshow", back);
    return () => { clearTimeout(t); clearTimeout(timer.current); window.removeEventListener("popstate", read); window.removeEventListener("pageshow", back); };
  }, [steps, clear]);

  const filling = d?.status === "dados";
  const index = filling ? Math.min(asked < 0 ? d.max : asked, d.max) : last;
  const step = steps[index];
  // Etapa que a equipe pediu para rever.
  const fixStep = d?.status === "corrigir" && d.corrigir.includes(steps[asked]?.id) ? steps[asked] : null;
  const view = !d || lost || d.status === "concluido" ? "espera" : filling ? step.id : fixStep ? fixStep.id : d.status;
  const settled = ["analise", "aprovado"].includes(view);

  // Cada tela começa do alto, com o foco no título.
  useEffect(() => { scroll.current?.scrollTo(0, 0); if (!cover) title.current?.focus({ preventScroll: true }); }, [view, cover]);

  // Enviado de verdade; no pedido de correção, só vale o que subiu depois dele.
  const asks = d?.status === "corrigir" ? d.corrigir : [];
  const sent = Object.fromEntries(Object.entries(d?.arquivos || {}).filter(([id, a]) => !ups[id] && (!asks.includes(id) || a.em > d.decididoEm)).map(([id]) => [id, true]));
  const setFile = useCallback(async (id, photo) => {
    const turn = (turns.current[id] = (turns.current[id] || 0) + 1);
    const put = (up) => turn === turns.current[id] && setUps((u) => ({ ...u, [id]: up }));
    setFiles((f) => ({ ...f, [id]: photo }));
    put({ busy: true });
    try { await act("signupFile", store.sendFile, id, photo); put(undefined); } catch (e) {
      const { text, next: way } = explain(e);
      if (way === "entrar") window.dispatchEvent(new Event("sessao"));
      // Arquivo que não serve ou é grande demais: repetir não resolve, é trocar. Cadastro que já seguiu: é ver como ficou.
      const shut = e.code === "cadastro-fechado";
      put({ error: text, shut, again: shut || (e.status !== 400 && way !== "entrar" && way !== null) });
    }
  }, [store]);
  /** Tudo o que um campo de arquivo precisa saber. */
  const pick = (id) => ({
    value: files[id], onPick: (f) => setFile(id, f), missing: tried && !sent[id] && !ups[id], sent: !!sent[id], busy: !!ups[id]?.busy, hold: tried,
    fault: ups[id]?.error, retryName: ups[id]?.shut ? "Ver como ficou" : undefined,
    onRetry: !ups[id]?.again ? undefined : ups[id].shut ? refresh : () => setFile(id, files[id]),
  });
  /** O que falta corrigir: o que a equipe pediu, mesmo opcional ("doc:"), e o arquivo que passou a ser preciso. */
  const needed = d ? steps.flatMap((s) => kit.filesOf(s, d)) : [];
  const fixes = [...asks.filter((id) => steps.some((s) => s.id === id) || needed.includes(id) || id.startsWith("doc:")), ...(asks.length ? needed.filter((id) => !asks.includes(id) && (!d.arquivos[id] || ups[id])) : [])]
    .map((id) => { const s = steps.find((x) => x.id === id); return { id, step: s, ready: s ? !!d.revisto[id] && kit.okStep(s, d, sent) : !!sent[id] }; });
  const go = (id) => { window.history.pushState(null, "", id ? `${path}?etapa=${id}` : path); setTried(false); clear(); setAsked(steps.findIndex((s) => s.id === id)); };
  const deny = () => {
    setTried(true);
    setFailed((n) => n + 1);
    requestAnimationFrame(() => { const el = scroll.current.querySelector('[aria-invalid="true"], [data-falta]'); el?.focus({ preventScroll: true }); (el?.dataset.falta ? el : el?.closest("label, div"))?.scrollIntoView({ block: "center", behavior: "smooth" }); });
  };
  /** Faz e guarda qual campo a API recusou, para marcar na tela. */
  const job = (name, fn, ...args) => run(async () => {
    setSaid(null);
    try { await act(name, fn, ...args); } catch (e) { if (e.campo) setSaid({ campo: e.campo, text: e.message, value: kit.FIELDS[e.campo] && kit.valueOf(e.campo, d) }); throw e; }
  });
  const send = async () => {
    if (!(await job("signupSend", store.submit))) return;
    setSure(false); setTried(false); setAsked(-1);
    window.history.replaceState(null, "", path);
  };
  const next = async (e) => {
    e.preventDefault();
    if (sending !== "idle") return;
    if (view === "corrigir") return fixes.every((f) => f.ready) ? send() : deny();
    if (!kit.okStep(fixStep || step, d, sent)) return deny();
    if (fixStep) { if (await job("signupSave", store.saveStep, { revisto: { ...d.revisto, [fixStep.id]: true } })) go(""); return; }
    if (index < last) { if (await job("signupSave", store.saveStep, { max: Math.max(d.max, index + 1) })) go(steps[index + 1].id); return; }
    if (!sure || !steps.every((s) => kit.okStep(s, d, sent))) return deny();
    send();
  };
  const redo = () => { store.save({ status: "dados", max: last, revisao: false }); go(steps[0].id); };

  /** Aprovado: o que a pessoa preencheu vira a conta dela, e a área abre. */
  const enter = async () => {
    if (!(await job("signupEnter", store.enter))) return;
    if (!LIVE) flow.finish(d); // com a API, ela já criou a conta
    openSession(flow.area.slice(1));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setOut(true);
    if (!reduced) try { sessionStorage.setItem("painel", "1"); } catch {}
    timer.current = setTimeout(() => { store.clear(); window.location.href = flow.area; }, reduced ? 0 : ENTER);
  };

  const leave = () => { closeSession(flow.area.slice(1)); window.location.href = route("/entrar?etapa=entrar"); };
  const faulty = said && steps.find((s) => s.id === said.campo || s.fields.includes(said.campo) || kit.filesOf(s, d).includes(said.campo));
  const trap = problem && (
    <Problem problem={problem} onRetry={view === "aprovado" ? enter : ["recusado"].includes(view) ? () => job("signupReview", store.review, !d.revisao) : () => next({ preventDefault() {} })}>
      {faulty && filling && faulty.id !== view && <button type="button" onClick={() => go(faulty.id)}>Ir para {faulty.name}</button>}
      {["cadastro-fechado", "cadastro-pendente"].includes(problem.code) && problem.next !== "atualizar" && <button type="button" onClick={refresh}>Ver como ficou</button>}
    </Problem>
  );
  if (trouble === "carregar") return <Lost title="Seu cadastro não abriu." text="Pode ser a conexão ou algo do nosso lado. O que você já preencheu está guardado."><Button onClick={() => setTrouble("")}>Tentar de novo</Button></Lost>;

  const Form = AFTER[view] || flow.forms[view];
  const face = flow.face?.(files);
  const done = filling ? index / steps.length : 1;
  const phrase = filling || fixStep ? (fixStep || step).phrase : flow.phrases?.[view] || PHRASES[view];
  const form = filling || fixStep || view === "corrigir";
  const one = fixes.length === 1 && fixes[0].id === flow.review.fixes;
  const heading = view === "corrigir" ? (one ? flow.review.fixTitle : "Falta pouco") : flow.titles[view] || TITLES[view] || (fixStep || step).name;
  const label = view === "corrigir" ? (one ? flow.review.fixLabel : "Enviar de novo") : fixStep ? "Pronto" : index === last ? "Enviar cadastro" : "Continuar";
  return (
    <main className={`${styles.gate} ${styles[view]} ${cover ? styles.cover : ""} ${out ? styles.out : ""}`}>
      <aside className={styles.panel} aria-label="Seu cadastro">
        <div className={styles.top}>
          {flow.app ? <span className={styles.brand}><BrandMark /><span>ponto união</span></span>
            : <a className={styles.brand} href="/" aria-label="Ponto União, voltar ao site"><BrandMark /><span>ponto união</span></a>}
          <ThemeToggle theme={theme} onTheme={setTheme} />
        </div>
        <svg viewBox="0 0 64 64" className={styles.mark} aria-hidden="true">
          <defs><clipPath id="rosto"><circle r="9" /></clipPath></defs>
          <g key={failed} className={failed ? styles.no : ""}>
            <path className={styles.cup} d="M14 24v10a18 18 0 0 0 36 0V24" />
            <path className={`${styles.line} ${done ? "" : styles.zero}`} pathLength="1" style={{ strokeDashoffset: 1 - done }} d="M14 24v10a18 18 0 0 0 36 0V24" />
          </g>
          <g className={`${styles.dot} ${settled || cover ? styles.home : ""} ${face ? styles.face : ""}`} style={{ offsetDistance: `${(settled || cover ? 1 : done) * 100}%` }}>
            <g className={styles.size}>
            <circle r="9" />
            {face && <image key={face.length} href={face} x="-9" y="-9" width="18" height="18" preserveAspectRatio="xMidYMid slice" clipPath="url(#rosto)" />}
            </g>
          </g>
        </svg>
        <div className={styles.copy}>
          {phrase && <p key={view} className={styles.phrase}>{phrase.split(" ").map((w, i) => <span key={i} style={{ "--d": `${200 + i * 60}ms` }}>{w} </span>)}</p>}
          {filling && (
            <>
              <p className={styles.where}>Etapa {index + 1} de {steps.length}</p>
              <ol className={styles.steps}>
                {steps.map((s, i) => (
                  <li key={s.id}><button type="button" disabled={i > d.max} aria-current={i === index ? "step" : undefined} onClick={() => i !== index && go(s.id)}>
                    <span className={styles.tick}>{i < d.max && kit.okStep(s, d, sent) && <Icon name="check" size={14} />}</span>{s.name}
                  </button></li>
                ))}
              </ol>
            </>
          )}
          {view === "aprovado" && (
            <div className={styles.end}>
              <p>{flow.welcome(d)}</p>
              {trap}
              <Button variant="secondary" status={sending} onClick={enter}>Abrir minha área</Button>
              {!LIVE && <p className={styles.small}>{flow.demo}</p>}
            </div>
          )}
        </div>
      </aside>

      <form className={styles.side} onSubmit={next} noValidate>
        <div ref={scroll} className={styles.scroll}>
          {Form && (
            <div key={view} className={styles.inner}>
              <h1 ref={title} tabIndex={-1}>{heading}</h1>
              <Form flow={flow} kit={kit} d={d} save={store.save} files={files} sent={sent} ups={ups} pick={pick} fixes={fixes} said={said} tried={tried} go={go} sure={sure} setSure={setSure} redo={redo}
                reviewing={sending} onReview={(on) => job("signupReview", store.review, on)} leave={leave} {...(view === "recusado" && { trap })} />
              {!["aprovado", "recusado"].includes(view) && trap}
            </div>
          )}
        </div>
        {form && Form && (
          <div className={styles.foot}>
            <div>
              {filling && index > 0 && <Button key="v" variant="quiet" className={styles.back} onClick={() => go(steps[index - 1].id)}>Voltar</Button>}
              {fixStep && <Button key="c" variant="quiet" className={styles.back} onClick={() => go("")}>Voltar</Button>}
              {filling && index === 0 && <Button key="d" variant="quiet" href={flow.app ? `/${flow.app}/entrar` : "/entrar"} className={styles.back}>Continuar depois</Button>}
              <Button type="submit" status={sending} doneLabel="Enviado" className={styles.go}>{label}</Button>
            </div>
          </div>
        )}
      </form>
      {ended && <SessionEnd area={flow.area.slice(1)} />}
    </main>
  );
}
