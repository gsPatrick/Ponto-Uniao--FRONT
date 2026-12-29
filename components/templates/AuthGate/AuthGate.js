"use client";
/**
 * AuthGate: dois lados que dividem a tela e mudam de proporção a cada etapa.
 *
 *   inicio    marca 60 | botões 40     (a porta: entrar ou criar conta)
 *   entrar    marca 60 | formulário 40
 *   cadastro  formulário 60 | marca 40   (a marca atravessa a tela)
 *   esqueci   50 | 50
 *   codigo    60 | 40
 *   nova      50 | 50
 *   sucesso   marca 100
 *
 * app: a porta de um dos aplicativos (/autonomo/entrar, /empresa/entrar, /admin/entrar). Não volta
 * ao site, e o cadastro já é do tipo certo. No do admin não há cadastro.
 *
 * Antes de tudo vêm os termos (Door): sem aceitar, ninguém entra nem cria conta. A equipe não passa por eles.
 *
 * `view` move os painéis na hora; `shown` troca o formulário depois que o
 * anterior sai, para um nunca aparecer por cima do outro.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import AuthPanel from "@/components/organisms/AuthPanel/AuthPanel";
import { CodeForm, ForgotForm, LoginForm, NewPasswordForm, RegisterForm, StartForm } from "@/components/organisms/AuthForms/AuthForms";
import Door from "@/components/app/Terms/Door";
import useTheme from "@/hooks/useTheme";
import { clean, openSession } from "@/lib/apps";
import { takeBack } from "@/lib/back";
import { startRules } from "@/services/rules";
import styles from "./AuthGate.module.css";

const FORMS = { inicio: StartForm, entrar: LoginForm, cadastro: RegisterForm, esqueci: ForgotForm, codigo: CodeForm, nova: NewPasswordForm };
const LINKABLE = ["entrar", "cadastro", "esqueci"];
const EXIT = 170;
const ARRIVE = 280;
const LEAVE = 960;
const ENTER = 360;
const CELEBRATE = 620;
const NEXT = 1900; // tempo de ler antes de seguir sozinho para o cadastro

export default function AuthGate({ app = "" }) {
  const base = app ? `/${app}/entrar` : "/entrar";
  const [theme, setTheme] = useTheme();
  const [step, setStep] = useState({ view: "inicio", email: "", reason: "" });
  const [shown, setShown] = useState(step);
  const [progress, setProgress] = useState(0);
  const [joined, setJoined] = useState(false);
  const [failed, setFailed] = useState(0);
  const [lean, setLean] = useState(false);
  const [message, setMessage] = useState("");
  const [area, setArea] = useState("");
  const [out, setOut] = useState(false);
  const timer = useRef();
  const follow = useRef();
  useEffect(startRules, []); // a versão dos termos muda junto com as regras
  useEffect(() => () => clearTimeout(follow.current), []);
  const fail = useCallback(() => setFailed((n) => n + 1), []);

  const show = useCallback((next) => {
    clearTimeout(timer.current);
    clearTimeout(follow.current);
    setStep(next);
    setJoined(next.view === "sucesso");
    setFailed(0);
    setLean(false);
    timer.current = setTimeout(() => { setProgress(0); setShown(next); }, EXIT);
  }, []);

  // O botão voltar do navegador percorre as etapas.
  useEffect(() => {
    const read = () => {
      const view = new URLSearchParams(window.location.search).get("etapa");
      show({ view: LINKABLE.includes(view) && !(app === "admin" && view === "cadastro") ? view : "inicio", email: "", reason: "" });
    };
    if (new URLSearchParams(window.location.search).has("etapa")) read();
    window.addEventListener("popstate", read);
    return () => { window.removeEventListener("popstate", read); clearTimeout(timer.current); };
  }, [show, app]);

  // Vindo do site, a marca cobre a tela inteira; aqui ela solta e abre a porta.
  useEffect(() => {
    const t = setTimeout(() => { delete document.documentElement.dataset.chegada; }, ARRIVE);
    return () => clearTimeout(t);
  }, []);

  // Voltar para cá pelo navegador pode trazer a tela da memória, ainda aberta.
  useEffect(() => {
    const reset = (e) => { if (e.persisted) window.location.reload(); };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  /** Volta ao site: a marca abre em 100%, o ponto encaixa e a página troca. */
  const leave = (e) => {
    clearTimeout(follow.current);
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    if (out) return;
    setOut(true);
    setJoined(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      try { sessionStorage.setItem("volta", theme === "tarde" ? "noite" : "dia"); } catch {}
      window.location.href = "/";
    }, LEAVE);
  };

  /** Entra na área: a cor já cobre a tela, e lá ela se recolhe na logo. */
  const enter = (id) => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const back = takeBack(id); // a sessão venceu no meio do uso: volta para aquela tela
    if (!id.startsWith("cadastro")) openSession(id);
    if (!reduced) setOut(true);
    if (!reduced && !id.startsWith("cadastro")) try { sessionStorage.setItem("painel", "1"); } catch {}
    clearTimeout(timer.current);
    timer.current = setTimeout(() => { window.location.href = app && id.startsWith("cadastro") ? `/${app}/cadastro` : back || `/${id}`; }, reduced ? 0 : ENTER);
  };

  const go = (view, email = "", reason = "") => {
    window.history.pushState(null, "", view === "inicio" ? base : `${base}?etapa=${view}`);
    show({ view, email, reason });
  };
  // O ponto cai no U antes de o painel abrir.
  const finish = (text, dest = "") => {
    const to = app && dest && !dest.startsWith("cadastro") ? app : dest;
    if (to && !to.startsWith("cadastro")) clean(to); // já aqui: a pessoa pode fechar antes de abrir a área
    setMessage(text);
    setArea(to);
    setJoined(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      // Trocar de endereço e tirar o formulário é o sinal que o navegador espera para perguntar "Salvar senha?".
      window.history.replaceState(null, "", `${base}?etapa=sucesso`);
      show({ view: "sucesso", email: "", reason: "" });
      if (to.startsWith("cadastro")) { clearTimeout(follow.current); follow.current = setTimeout(() => enter(to), NEXT); }
    }, CELEBRATE);
  };

  const Form = FORMS[shown.view];
  const leaving = step !== shown;
  return (
    <main className={`${styles.gate} ${styles[step.view]} ${out ? styles.saindo : ""}`}>
      <AuthPanel view={step.view} progress={leaving ? 0 : progress} joined={joined} failed={failed} lean={lean} out={out} onLeave={app ? undefined : leave}
        theme={theme} onTheme={setTheme} message={message} onRestart={() => go("entrar")} area={area} onEnter={enter} />
      <section className={styles.side} onFocus={(e) => setLean(e.target.matches("input"))} onBlur={() => setLean(false)}>
        <div className={`${styles.inner} ${leaving || out ? styles.leaving : ""}`}>
          {Form && (
            <Form key={shown.view} email={shown.email} reason={shown.reason} go={go} finish={finish} leave={app ? undefined : leave} app={app} onProgress={setProgress} onFail={fail} />
          )}
        </div>
      </section>
      {app !== "admin" && !out && step.view !== "sucesso" && <Door app={app} onLeave={app ? undefined : leave} />}
    </main>
  );
}
