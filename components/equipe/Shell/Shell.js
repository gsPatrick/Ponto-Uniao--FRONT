"use client";
/**
 * Shell: a moldura do painel da equipe. Mesmo visual das outras áreas, com o menu dela.
 * No celular, quatro lugares embaixo e "Mais"; no computador, tudo ao lado, com quantos itens esperam em cada um.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Bar from "@/components/app/Bar/Bar";
import Lost from "@/components/app/Lost/Lost";
import Offline from "@/components/app/Offline/Offline";
import Wait from "@/components/app/Wait/Wait";
import Segmented from "@/components/molecules/Segmented/Segmented";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Simulator from "@/components/equipe/Simulator/Simulator";
import useTheme from "@/hooks/useTheme";
import useTrouble from "@/hooks/useTrouble";
import useTeam from "@/lib/equipe/useTeam";
import { notify } from "@/lib/notify";
import { isInside, leaveTeam } from "@/services/equipe/store";
import { setTrouble } from "@/services/trouble";
import base from "@/components/app/AppShell/AppShell.module.css";
import styles from "./Shell.module.css";

const TOAST = 3600;
const ITEMS = [
  { href: "/equipe", name: "Início", icon: "home" },
  { href: "/equipe/dinheiro", name: "Dinheiro", icon: "wallet", count: (f) => f.recargas.length + f.semana.length + f.antecipacoes.length },
  { href: "/equipe/missoes", name: "Missões", icon: "list", count: (f) => f.disputas.length },
  { href: "/equipe/contas", name: "Contas", icon: "team", count: (f) => f.alertas.length },
  { href: "/equipe/cadastros", name: "Cadastros", icon: "doc", more: true, count: (f) => f.cadastros.length },
  { href: "/equipe/pedidos", name: "Pedidos", icon: "chat", more: true, count: (f) => f.pedidos.length },
  { href: "/equipe/cursos", name: "Cursos", icon: "calendar", more: true, count: (f) => f.turmas.length },
  { href: "/equipe/regras", name: "Regras", icon: "settings", more: true },
  { href: "/equipe/registro", name: "Registro", icon: "clock", more: true },
];
const FRONT = ITEMS.filter((it) => !it.more).length;
const inside = (path, href) => path === href || (href !== "/equipe" && path.startsWith(`${href}/`));
const short = (n) => (n > 99 ? "99+" : n);
const THEMES = [{ id: "encontro", name: "Claro" }, { id: "tarde", name: "Escuro" }, { id: "auto", name: "Automático" }];

export default function Shell({ children }) {
  const path = usePathname();
  const router = useRouter();
  const v = useTeam();
  const [, setTheme, theme] = useTheme();
  const trouble = useTrouble();
  const [allowed, setAllowed] = useState(false);
  const [toast, setToast] = useState(null);
  const [open, setOpen] = useState("");
  const index = ITEMS.findIndex((it) => inside(path, it.href));

  useEffect(() => { if (isInside()) setAllowed(true); else router.replace("/equipe/entrar"); }, [router]);
  useEffect(() => { setOpen(""); }, [path]);
  useEffect(() => {
    let t;
    const on = (e) => { clearTimeout(t); setToast({ text: e.detail, id: Date.now() }); t = setTimeout(() => setToast(null), TOAST); };
    const end = () => { leaveTeam(); setTrouble(""); router.replace("/equipe/entrar?motivo=sessao"); };
    window.addEventListener("aviso", on);
    window.addEventListener("sessao", end);
    return () => { clearTimeout(t); window.removeEventListener("aviso", on); window.removeEventListener("sessao", end); };
  }, [router]);

  const again = () => { setTrouble(""); notify("Tudo atualizado."); };
  const leave = () => { leaveTeam(); router.replace("/equipe/entrar"); };
  const ready = v && allowed;
  const counts = ITEMS.map((it) => (ready && it.count ? it.count(v.filas) : 0));
  const extra = counts.slice(FRONT).reduce((t, n) => t + n, 0);
  const pill = (n) => n > 0 && <b className={styles.pill}><span className="sr-only">, </span>{short(n)}<span className="sr-only"> esperando você</span></b>;
  return (
    <div className={`${base.shell} ${styles.shell}`}>
      <div className={base.rail}>
        <header className={base.top}>
          <Link href="/equipe" className={base.brand} aria-label="Painel do Ponto União, início"><BrandMark key={path} state="join" /><span className={base.label}>ponto união</span></Link>
          <button type="button" className={base.gear} aria-label="Sua conta" onClick={() => setOpen("conta")}><Icon name="user" size={26} /></button>
        </header>
        <nav className={`${base.nav} ${styles.nav}`} aria-label="Menu" style={{ "--i": Math.max(0, index), "--j": Math.min(Math.max(0, index), FRONT), "--n": FRONT + 1 }}>
          <span className={base.runner} aria-hidden="true"><span key={index} className={base.dot} /></span>
          {ITEMS.map((it, i) => (
            <Link key={it.href} href={it.href} aria-current={i === index ? "page" : undefined} className={`${base.item} ${i === index ? base.active : ""} ${it.more ? styles.more : ""}`}>
              <Icon name={it.icon} size={22} /><span>{it.name}</span>{pill(counts[i])}
            </Link>
          ))}
          <button type="button" className={`${base.item} ${styles.plus} ${index >= FRONT ? base.active : ""}`} aria-expanded={open === "mais"} onClick={() => setOpen("mais")}><Icon name="menu" size={22} /><span>Mais</span>{pill(extra)}</button>
        </nav>
        <button type="button" className={styles.me} onClick={() => setOpen("conta")}><Icon name="user" size={22} /><span><strong>Equipe</strong>Aparência e sair</span></button>
      </div>
      <Offline />
      <main className={base.main}>
        {ready && trouble === "velho" && <div className={base.bars}><Bar onClick={again} title="Mostrando dados de antes">Não conseguimos atualizar agora. Toque para tentar de novo.</Bar></div>}
        {!ready ? <Wait /> : <div key={path} className={`${base.page} ${styles.page}`}>{trouble === "carregar" ? <Lost inside title="Esta tela não abriu." text="Pode ser a conexão ou algo do nosso lado. Nada do que você fez se perdeu."><Button onClick={again}>Tentar de novo</Button></Lost> : children}</div>}
      </main>
      <div className={`${base.toasts} ${styles.toasts}`} role="status">{toast && <p key={toast.id} className={base.toast}><BrandMark state="join" />{toast.text}</p>}</div>
      {open === "mais" && <Sheet title="Mais" onClose={() => setOpen("")}><ul className={styles.list}>{ITEMS.map((it, i) => it.more && <li key={it.href}><Link href={it.href} aria-current={i === index ? "page" : undefined} onClick={() => i === index && setOpen("")}><Icon name={it.icon} size={24} /><span>{it.name}</span>{pill(counts[i])}<Icon name="next" /></Link></li>)}</ul></Sheet>}
      {open === "conta" && (
        <Sheet title="Sua conta" onClose={() => setOpen("")}>
          <div className={styles.part}><h3>Aparência</h3><Segmented label="Aparência" options={THEMES} value={theme} onChange={setTheme} /></div>
          <div className={styles.part}><h3>Demonstração</h3><p>Os dados são inventados e ficam neste aparelho. Veja o painel vazio, cheio ou com problemas.</p><Button full variant="quiet" onClick={() => setOpen("simular")}>Simular situações</Button></div>
          <Button full variant="secondary" onClick={leave}>Sair do painel</Button>
        </Sheet>
      )}
      {open === "simular" && <Simulator onClose={() => setOpen("")} />}
    </div>
  );
}
