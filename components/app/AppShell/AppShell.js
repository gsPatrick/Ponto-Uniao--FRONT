"use client";
/**
 * AppShell: a moldura das três áreas. No celular o menu fica embaixo; no
 * computador, ao lado, do jeito escolhido em Configurações (html[data-menu]):
 *   aberto      sempre inteiro
 *   recolhido   só ícones, com o nome em uma etiqueta; a aba na borda expande
 *   escondido   some; a aba no canto da tela traz de volta
 * No celular vale html[data-barra]: fixo, icones ou some (ao rolar para baixo).
 *
 * counts: { [endereço]: quantos esperam }, o número ao lado do item do menu. Quem abre a área do admin é components/admin/AdminFrame.
 *
 * Chegada:  html[data-painel] cobre a tela e se recolhe na logo
 * Saída:    a foto da pessoa pousa no U (Farewell) e a tela de acesso continua dali
 * Camadas:  página (0) · menu (20) · aviso (40) · cobertura (100)
 */
import { Fragment, createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import PullRefresh from "@/components/app/PullRefresh/PullRefresh";
import Offline from "@/components/app/Offline/Offline";
import Wait from "@/components/app/Wait/Wait";
import AccountMenu from "@/components/app/AccountMenu/AccountMenu";
import Bar from "@/components/app/Bar/Bar";
import Disabled from "@/components/app/Disabled/Disabled";
import Guide from "@/components/app/Guide/Guide";
import { docOf, inReview } from "@/components/app/ExtraDoc/docs";
import OldApp from "@/components/app/OldApp/OldApp";
import { isOld } from "@/components/app/OldApp/version";
import Farewell from "@/components/app/Farewell/Farewell";
import { PageHead } from "@/components/app/Page/Page";
import AutoPush from "@/components/app/Push/AutoPush"; // só na demonstração: com a API, quem avisa é ela
import { LIVE } from "@/lib/api";
import { PushInvite } from "@/components/app/Push/Push";
import Refused, { useRefused } from "@/components/app/Refused/Refused";
import SessionEnd from "@/components/app/SessionEnd/SessionEnd";
import Lost from "@/components/app/Lost/Lost";
import { sawRules } from "@/lib/regras-vistas";
import { owesTerms } from "@/components/app/Terms/now";
import Terms from "@/components/app/Terms/Terms";
import { publishStop } from "@/lib/blocked";
import { BlockedBar } from "@/components/company/Blocked/Blocked";
import Lock from "@/components/app/Lock/Lock";
import LockInvite from "@/components/app/Lock/LockInvite";
import NoAccess, { askText } from "@/components/company/NoAccess/NoAccess";
import { wantsCode } from "@/lib/lock";
import useLock from "@/hooks/useLock";
import useOnline from "@/hooks/useOnline";
import useDraft from "@/hooks/useDraft";
import useDemo from "@/hooks/useDemo";
import usePrefs from "@/hooks/usePrefs";
import useSettings, { SettingsStore } from "@/hooks/useSettings";
import useSharedLook from "@/hooks/useSharedLook";
import useTrouble from "@/hooks/useTrouble";
import useTheme from "@/hooks/useTheme";
import { closeSession, route } from "@/lib/apps";
import { adminItems, barOf } from "@/lib/admin/menu";
import { ACCESS, actor, can, prepaid } from "@/lib/company";
import { shortDate, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { countScreen } from "@/services/usage";
import { useRules } from "@/services/rules";
import { companyDraft, workerDraft } from "@/services/onboarding";
import { ME } from "@/services/missions";
import { setTrouble } from "@/services/trouble";
import { PERSON, storeOf } from "@/services/settings";
import More from "./More";
import styles from "./AppShell.module.css";

const HOLD = 160;
const CLOSE = 800;
const TOAST = 3600;

const Shell = createContext({});
export const useShell = () => useContext(Shell);

const AREAS = {
  autonomo: [
    { href: "/autonomo", name: "Início", icon: "home" },
    { href: "/autonomo/missoes", name: "Missões", icon: "list" },
    { href: "/autonomo/ganhos", name: "Ganhos", icon: "wallet" },
    { href: "/autonomo/relatorios", name: "Relatórios", icon: "doc" },
    { href: "/autonomo/perfil", name: "Perfil", icon: "user" },
    { href: "/autonomo/configuracoes", name: "Configurações", icon: "settings", extra: true },
  ],
  empresa: [
    { href: "/empresa", name: "Início", icon: "home" },
    { href: "/empresa/missoes", name: "Missões", icon: "list" },
    { href: "/empresa/nova", name: "Publicar", icon: "plus", need: "publicar" },
    { href: "/empresa/faturas", name: "Saldo", bill: "Faturas", icon: "wallet", need: "dinheiro" },
    { href: "/empresa/relatorios", name: "Relatórios", icon: "doc" },
    { href: "/empresa/conta", name: "Conta", icon: "user" },
    { href: "/empresa/configuracoes", name: "Configurações", icon: "settings", extra: true },
  ],
  // Em grupos: cada página do painel se liga em lib/admin/menu.js.
  admin: [...adminItems(), { href: "/admin/configuracoes", name: "Configurações", icon: "settings", group: "Ajustes", extra: true }],
};

/** Telas que não estão no menu e o item a que pertencem. */
const HOME = {
  "/autonomo/pausa": "/autonomo", "/autonomo/documentos": "/autonomo/perfil", "/autonomo/camiseta": "/autonomo/perfil",
  "/autonomo/comunidade": "/autonomo/perfil", "/autonomo/vida": "/autonomo/perfil", "/autonomo/regras": "/autonomo/configuracoes", "/empresa/regras": "/empresa/configuracoes", "/empresa/documentos": "/empresa/conta",
};
const inside = (path, href) => path === href || path.startsWith(`${href}/`);
/** Item aceso no menu; -1 em um endereço que não é de nenhum. O Início só vale para ele mesmo. */
function placeOf(items, path) {
  const home = Object.keys(HOME).find((k) => inside(path, k));
  const at = home ? HOME[home] : path;
  return items.findIndex((it, i) => (i ? inside(at, it.href) || it.also?.some((h) => inside(at, h)) : at === it.href));
}
/** O que cada tela da empresa pede de quem usa a conta. Faturas não entra: ela mesma explica, e na conta com saldo mostra o das unidades da pessoa. */
const ROOMS = {
  "/empresa/nova": { need: "publicar", name: "Publicar", title: "Publicar não é do seu papel" },
  "/empresa/documentos": { need: "conta", name: "Documentos e dados", title: "Os documentos ficam com outra pessoa" },
};
/** Com a conta desativada, ainda dá para acertar o dinheiro e levar os dados. */
const AFTER = { autonomo: ["/autonomo/ganhos", "/autonomo/relatorios", "/autonomo/documentos"], empresa: ["/empresa/faturas", "/empresa/relatorios", "/empresa/documentos"], admin: [] };

const ROOM = 5; // itens que cabem na barra do celular
const KIND = { autonomo: "Autônomo", empresa: "Empresa", admin: "Admin" };
const most = (n) => (n > 99 ? "99+" : n);

export default function AppShell({ area, counts = {}, children }) {
  const path = usePathname();
  const store = storeOf(area);
  const [settings] = useSettings(store);
  useEffect(() => { countScreen(area, path, settings.melhorar); }, [area, path, settings.melhorar]);
  const company = area === "empresa", admin = area === "admin";
  const off = settings.conta === "desativada";
  const me = company && actor(settings);
  const { version: rules, values: { BILLING } } = useRules(); // a equipe pode trocar com o aplicativo aberto
  const online = useOnline();
  useEffect(() => { if (online) sawRules(); }, [online, rules]); // sem internet, Regras diz de quando são
  const items = AREAS[area].map((it) => (it.bill && BILLING ? { ...it, name: it.bill } : it)).filter((it, i) => (!it.need || can(settings, it.need) || (it.need === "dinheiro" && prepaid(settings))) && (!off || !i || it.extra || AFTER[area].includes(it.href)));
  const index = placeOf(items, path);
  const few = items.length < 3 && !off; // com uma tela só, Configurações entra na barra do celular
  const main = items.filter((it) => !it.extra), bar = few ? main : admin ? barOf(main) : main.length > ROOM ? main.slice(0, ROOM - 1) : main, more = bar.length < main.length; // celular: o que não cabe na barra vai para "Mais"
  const spot = few ? index : more && !bar.includes(items[index]) ? bar.length : bar.indexOf(items[index]), rest = main.filter((it) => !bar.includes(it)).reduce((n, it) => n + (counts[it.href] || 0), 0);
  const titles = main.filter((it) => it.first).length, above = items.slice(0, index + 1).filter((it) => it.first).length;
  const [menuOpen, setMenuOpen] = useState(false);
  const room = company && ROOMS[Object.keys(ROOMS).find((k) => inside(path, k))];
  const shut = room && !can(settings, room.need);
  const settled = off && AFTER[area].some((k) => inside(path, k));
  const owes = !admin && owesTerms(settings, area);
  const stale = isOld(settings.appMinimo); // versão que o servidor não atende mais
  const signs = !company || can(settings, "conta");
  const ask = signs && !inReview(settings.docPedido) && settings.docPedido;
  // A faixa que diz por que não dá para publicar já conta do documento: não sai outra igual.
  const stop = company && publishStop(settings)?.id;
  const told = ask && ((stop === "verificacao" && ask.suporte) || (stop === "procuracao" && ask.doc === "procuracao"));
  const data = useDemo();
  const demo = data !== null;
  // O convite dos avisos só faz sentido para quem já tem missão marcada.
  const booked = demo && data.missions.some((m) => !m.canceled && (company ? m.company === "modelo" && m.date >= data.day : m.people.some((p) => p.id === ME && ["reservada", "confirmada"].includes(p.status))));
  const invites = !admin && !off && booked && [`/${area}`, `/${area}/missoes`].includes(path);
  // Cadastro ainda não aprovado: volta para ele em vez de abrir a área.
  const signup = area === "empresa" ? companyDraft : workerDraft;
  const blocked = !!useDraft(signup) && !admin && signup.isPending();
  const [locked, unlock] = useLock(area), [entered, setEntered] = useState(false); // depois de aberto uma vez, a tela fica guardada atrás do código
  const [noCode, setNoCode] = useState(false); // falta criar o código: vem antes do guia
  useEffect(() => { if (locked !== false) return; setEntered(true); setNoCode(wantsCode(area)); }, [locked, area]);
  const ready = demo && !blocked && entered;
  useEffect(() => { if (blocked) window.location.replace(route(area === "empresa" ? "/cadastro/empresa" : "/cadastro")); }, [blocked, area]);
  const [theme, showTheme, themeChoice] = useTheme();
  const [prefs, savePref] = usePrefs();
  const [away, setAway] = useState(false);
  const [wide, setWide] = useState(false); // recolhido, mas aberto pela aba
  const [tip, setTip] = useState(null);
  const [drawer, setDrawer] = useState(false);
  const rail = useRef(null);
  const opener = useRef(null);
  const [exit, setExit] = useState(null);
  const [account, setAccount] = useState(false);
  // Na empresa, quem aparece no menu é a loja, não a pessoa.
  const person = (company || admin ? settings.nome : settings.apelido) || PERSON;
  const photo = settings.foto;
  const [toast, setToast] = useState(null);
  const [ended, setEnded] = useState(false); // sessão vencida
  const trouble = useTrouble();
  const refused = useRefused();
  const again = () => { setTrouble(""); notify("Tudo atualizado."); };

  useEffect(() => {
    const root = document.documentElement;
    if (!root.dataset.painel) return;
    const open = setTimeout(() => { root.dataset.painel = "abrindo"; }, HOLD);
    const end = setTimeout(() => { delete root.dataset.painel; delete root.dataset.abertura; }, HOLD + CLOSE);
    return () => { clearTimeout(open); clearTimeout(end); };
  }, []);

  useEffect(() => {
    let t;
    const on = (e) => { clearTimeout(t); setToast({ text: e.detail, id: Date.now() }); t = setTimeout(() => setToast(null), TOAST); };
    const reset = () => setExit(null);
    const end = () => setEnded(true);
    window.addEventListener("aviso", on);
    window.addEventListener("sessao", end);
    window.addEventListener("pageshow", reset);
    return () => { clearTimeout(t); window.removeEventListener("aviso", on); window.removeEventListener("sessao", end); window.removeEventListener("pageshow", reset); };
  }, []);

  // Etiqueta do menu recolhido: segue o ícone sob o mouse ou com foco.
  const point = (e, name) => { const b = e.currentTarget.getBoundingClientRect(); setTip({ name, y: b.top + b.height / 2 }); };
  const unpoint = () => setTip(null);

  // Com a API, a aparência segue a conta em todo aparelho.
  const pick = useSharedLook(settings, store, (key, id, event) => (key === "tema" ? showTheme(id, event) : savePref(key, id)));
  const setTheme = (id, event) => pick("tema", id, event);
  const setPref = (key, id) => { pick(key, id); if (key === "menu") { setDrawer(false); setWide(false); } };
  const pulled = prefs.menu === "recolhido" ? wide : drawer;
  const pull = () => { setTip(null); setAccount(false); (prefs.menu === "recolhido" ? setWide : setDrawer)(!pulled); };

  // O guia mostra o menu de verdade: aberto no computador, com "Mais" ou a barra à vista no celular.
  const showMenu = useCallback((step) => {
    const desk = window.matchMedia("(min-width: 861px)").matches, walking = step !== "fim";
    setTip(null); setAccount(false); setAway(false);
    setWide(desk && walking && prefs.menu === "recolhido");
    setDrawer(desk && step === "item" && prefs.menu === "escondido");
    setMenuOpen(!desk && step === "mais");
  }, [prefs.menu]);

  // Celular: o menu de baixo sai ao descer a página e volta ao subir.
  useEffect(() => {
    setAway(false);
    if (prefs.barra !== "some") return;
    let last = window.scrollY;
    const on = () => {
      const y = Math.max(0, window.scrollY);
      const end = y + window.innerHeight >= document.documentElement.scrollHeight - 8;
      if (Math.abs(y - last) < 8 && !end) return;
      setAway(y > last && y > 60 && !end);
      last = y;
    };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [prefs.barra, path]);

  // Menu escondido: abre com foco no item atual; Esc fecha e devolve o foco.
  useEffect(() => { setDrawer(false); setAccount(false); setTip(null); setMenuOpen(false); }, [path]);
  useEffect(() => {
    if (!drawer) return;
    rail.current.querySelector("nav [aria-current]")?.focus({ preventScroll: true });
    const key = (e) => { if (e.key === "Escape") { setDrawer(false); opener.current?.focus(); } };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [drawer]);

  // currentTarget é de onde a foto parte: a própria foto no menu ou o botão Sair.
  const leave = ({ currentTarget }) => {
    if (exit) return;
    if (document.documentElement.dataset.movimento === "menos" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) { closeSession(area); window.location.href = route("/entrar"); return; }
    const b = currentTarget.getBoundingClientRect();
    const x = b.left + b.width / 2;
    const y = b.top + b.height / 2;
    setExit({ x, y, size: Math.min(44, b.height), r: Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) });
  };
  const gone = () => { closeSession(area); try { sessionStorage.setItem("chegada", "tema"); } catch {} window.location.href = route("/entrar"); };

  // Uma tela só no lugar da página: aplicativo antigo, conta desativada ou papel sem acesso.
  const view = trouble === "carregar" ? <Lost inside title="Esta tela não abriu." text="Pode ser a conexão ou algo do nosso lado. Nada do que você fez se perdeu."><Button onClick={again}>Tentar de novo</Button></Lost>
    : stale ? <OldApp area={area} />
    : off && !settled ? <Disabled area={area} onLeave={leave} />
    : shut ? <><PageHead title={room.name} /><NoAccess settings={settings} what={room.need} title={room.title}><Button as={Link} href={`/${area}`}>Ir para o Início</Button></NoAccess></>
      : children;
  const bars = [
    refused.length > 0 && <Refused key="refused" />,
    trouble === "velho" && <Bar key="old" onClick={again} title="Mostrando dados de antes">Não conseguimos atualizar agora. Toque para tentar de novo.</Bar>,
    settled && <Bar key="off" href={`/${area}`} title="Conta desativada">Ver o motivo e o que ainda dá para fazer</Bar>,
    // Sempre montada: ela decide quando aparece, e o comprovante continua aberto depois do pagamento.
    company && <BlockedBar key="blocked" />,
    !off && owes && !signs && <Bar key="terms" title="Os termos mudaram">{askText(settings, "conta")} O novo aceite é de quem responde pela conta.</Bar>,
    !off && ask && !told && !path.endsWith("/documentos") && <Bar key="doc" href={`/${area}/documentos`} title={`${ask.suporte ? "Documento não aceito" : ask.recusado ? "Envie de novo" : "Falta um documento"}: ${docOf(area, ask.doc).name}`}>{ask.suporte ? "Fale com o suporte para saber o que fazer." : !ask.ate ? "Veja como enviar." : ask.ate < today() ? `O prazo terminou em ${shortDate(ask.ate)}.` : `Envie até ${shortDate(ask.ate)}.`}</Bar>,
    invites && <PushInvite key="push" area={area} />,
  ].filter(Boolean);

  return (
    <SettingsStore.Provider value={store}>
    <Shell.Provider value={{ area, theme, setTheme, themeChoice, prefs, setPref, leave }}>
      <div className={`${styles.shell} ${styles[area]} ${wide ? styles.wide : ""}`}>
        <button ref={opener} type="button" className={`${styles.handle} ${pulled ? styles.pulled : ""}`} aria-label={pulled ? "Fechar menu" : "Abrir menu"} aria-expanded={pulled} aria-controls="menu" onClick={pull}><Icon name="next" size={18} /></button>
        <div className={`${styles.scrim} ${drawer ? styles.on : ""}`} onClick={() => { setDrawer(false); setAccount(false); }} aria-hidden="true" />
        <div ref={rail} id="menu" className={`${styles.rail} ${drawer ? styles.drawer : ""}`}>
          <header className={styles.top}>
            <Link href={items[0].href} className={styles.brand} aria-label="Ponto União, início"><BrandMark key={path} state="join" /><span className={styles.label}>ponto união</span></Link>
            <Link href={items.at(-1).href} data-guia={items.at(-1).href} className={`${styles.gear} ${off || few ? styles.none : ""}`} aria-label="Configurações" aria-current={index === items.length - 1 ? "page" : undefined}><Icon name="settings" size={26} /></Link>
          </header>
          <nav className={`${styles.nav} ${!items[index] || (items[index].extra && !few) ? styles.outside : ""} ${away ? styles.gone : ""} ${admin ? styles.grouped : ""}`} aria-label="Menu" style={{ "--i": Math.max(0, index), "--g": above, "--p": Math.max(0, spot), "--n": few ? items.length : bar.length + more, ...(admin && { "--all": main.length, "--titles": titles }) }}>
            <span className={styles.runner} aria-hidden="true"><span key={index} className={styles.dot} /></span>
            {items.map((it, i) => (
              <Fragment key={it.href}>
              {it.first && <span className={styles.group}><span className={styles.label}>{it.group}</span></span>}
              <Link href={it.href} data-guia={it.href} onMouseEnter={(e) => point(e, it.name)} onMouseLeave={unpoint} onBlur={unpoint} onClick={() => i === index && path === it.href && window.scrollTo({ top: 0, behavior: "smooth" })}
                onFocus={(e) => e.currentTarget.matches(":focus-visible") && point(e, it.name)} aria-current={i === index ? "page" : undefined}
                className={`${styles.item} ${i === index ? styles.active : ""} ${it.extra ? styles.extra : ""} ${few ? styles.few : ""} ${more && !bar.includes(it) ? styles.tucked : ""}`}>
                <Icon name={it.icon} size={22} /><span className={styles.label}>{it.name}</span>
                {ready && counts[it.href] > 0 && <span className={styles.count}><span className="sr-only">, </span>{most(counts[it.href])}<span className="sr-only"> esperando você</span></span>}
              </Link>
              </Fragment>
            ))}
            {more && <button type="button" data-guia="mais" className={`${styles.item} ${styles.more} ${spot === bar.length ? styles.active : ""}`} aria-haspopup="dialog" onClick={() => setMenuOpen(true)}>
              <Icon name="menu" size={22} /><span className={styles.label}>Mais</span>{ready && rest > 0 && <span className={styles.count}><span className="sr-only">, </span>{most(rest)}<span className="sr-only"> esperando você</span></span>}
            </button>}
          </nav>
        </div>
        <div className={`${styles.account} ${drawer ? styles.shown : ""}`}>
          <AccountMenu name={person} src={photo} kind={KIND[area]} who={me && [me.nome, ACCESS[me.papel][0]]} papers={signs} off={off} base={items.at(-1).href} guide={items.at(-1).href} active={!!items[index]?.extra} open={account} known={demo} wide={wide}
            onOpen={setAccount} onLeave={leave} onPoint={point} onUnpoint={unpoint} />
        </div>
        {menuOpen && <More items={items} active={items[index]} counts={ready ? counts : {}} most={most} onClose={() => setMenuOpen(false)} />}
        {tip && <div className={styles.tip} style={{ transform: `translateY(${tip.y}px)` }} aria-hidden="true"><span>{tip.name}</span></div>}
        <Offline />
        {ready && !admin && !LIVE && <AutoPush area={area} />}
        <PullRefresh />
        <main className={styles.main}>
          {ready && !stale && bars.length > 0 && trouble !== "carregar" && <div className={styles.bars}>{bars}</div>}
          {ready ? <div key={`${path}${off}`} className={styles.page}>{view}</div> : <Wait />}
        </main>
        <div className={styles.toasts} role="status">
          {toast && <p key={toast.id} className={styles.toast}><BrandMark state="join" />{toast.text}</p>}
        </div>
        {ready && owes && !stale && !off && signs && !exit && <Terms area={area} who={me ? me.nome : ""} onLeave={leave} />}
        <Guide area={area} ready={ready} items={items} folded={main.filter((it) => !bar.includes(it)).map((it) => it.href)} onMenu={showMenu} ok={!noCode && !owes && !stale && !off && !trouble && !exit && !ended} />
        {ready && !owes && !stale && !off && !trouble && !exit && !ended && !locked && noCode && <LockInvite area={area} onDone={() => setNoCode(false)} />}
        {locked && !ended && !exit && <Lock area={area} onOpen={unlock} />}
        <div className={styles.cover} aria-hidden="true" />
        {ended && !exit && <SessionEnd area={area} />}
        {exit && <Farewell from={exit} name={person} src={photo} theme={theme} onEnd={gone} />}
      </div>
    </Shell.Provider>
    </SettingsStore.Provider>
  );
}
