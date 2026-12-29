import { forgetCode } from "@/lib/lock";
import { LIVE } from "@/lib/api";
import { logout } from "@/services/auth";
import { unregister } from "@/services/live/aparelho";

/**
 * Os aplicativos. Cada um vive no próprio caminho, sem se sobrepor: é o que
 * o Google recomenda para aplicativos no mesmo domínio, e deixa o site
 * público do lado de fora. Nome e ícones em public/*.webmanifest.
 * `short` é o nome embaixo do ícone no iPhone, que corta o nome completo antes do sufixo: os três ficariam iguais.
 */
export const APPS = {
  autonomo: { id: "autonomo", name: "Ponto União - Autônomo", short: "Ponto Autônomo", path: "/autonomo/baixar", home: "/autonomo" },
  empresa: { id: "empresa", name: "Ponto União - Empresa", short: "Ponto Empresa", path: "/empresa/baixar", home: "/empresa" },
  // O do admin não aparece no site: instala-se de dentro da área, em Configurações.
  admin: { id: "admin", name: "Ponto União - Administração", short: "Ponto Admin", path: "/admin/configuracoes?topico=aplicativo", home: "/admin" },
};

/** Telas de abertura do iPhone e do iPad: largura, altura e densidade (public/abertura). */
const SCREENS = [
  [440, 956, 3], [430, 932, 3], [428, 926, 3], [420, 912, 3], [414, 896, 3], [414, 896, 2], [414, 736, 3], [402, 874, 3], [393, 852, 3], [390, 844, 3], [375, 812, 3], [375, 667, 2], [320, 568, 2],
  [744, 1133, 2], [768, 1024, 2], [810, 1080, 2], [820, 1180, 2], [834, 1112, 2], [834, 1194, 2], [834, 1210, 2], [1024, 1366, 2], [1032, 1376, 2],
];

/** O que o navegador lê para instalar o aplicativo. splash: só nas páginas de onde o iPhone instala. */
export const appMetadata = (id, splash = false) => ({
  manifest: `/${id}.webmanifest`,
  appleWebApp: {
    capable: true, title: APPS[id].short, statusBarStyle: "default",
    ...(splash && { startupImage: SCREENS.map(([w, h, x]) => ({ url: `/abertura/${id}-${w * x}x${h * x}.png`, media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${x}) and (orientation: portrait)` })) }),
  },
  icons: { icon: "/icon.svg", apple: `/icones/${id}-180.png` },
});

/** Em qual aplicativo a pessoa está; vazio no navegador. Quem descobre é o script do layout. */
export const inApp = () => (typeof document === "undefined" ? "" : document.documentElement.dataset.app || "");

/**
 * Endereço certo para onde a pessoa está. No navegador, não muda nada. No
 * aplicativo, acesso e cadastro são os dele, e o site público vira o acesso.
 */
export function route(path) {
  const app = inApp();
  if (!app || path === `/${app}` || path.startsWith(`/${app}/`) || path.startsWith(`/${app}?`)) return path;
  const query = path.includes("?") ? path.slice(path.indexOf("?")) : "";
  if (path.startsWith("/cadastro") && app !== "admin") return `/${app}/cadastro${query}`;
  return `/${app}/entrar${path.startsWith("/entrar") ? query : ""}`;
}

/** Desliga o push deste aparelho para uma das áreas. Ligar é com hooks/usePush. */
export async function forget(id) {
  try { const reg = await navigator.serviceWorker?.getRegistration(`/${id}`); const sub = await reg?.pushManager?.getSubscription(); if (!sub) return; if (LIVE) unregister(id, sub); else fetch("/api/avisos/agenda", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sub, area: id, items: [] }) }).catch(() => {}); await sub.unsubscribe(); } catch {}
}

/** Quem entrou continua conectado no aplicativo até sair. */
const SESSION = "ponto.sessao.";
export const hasSession = (id) => { try { return !!localStorage.getItem(SESSION + id); } catch { return false; } };
/** Quem sai, ou entra com outra conta, não deixa nada do que a API mandou para a próxima pessoa. */
export const clean = (id) => { if (LIVE) try { localStorage.removeItem(`ponto.base.${id}`); localStorage.removeItem(`ponto.regras.${id}`); } catch {} };
export const openSession = (id) => { clean(id); forgetCode(id); try { localStorage.setItem(SESSION + id, "1"); } catch {} };
export const closeSession = (id) => {
  try { localStorage.removeItem(SESSION + id); } catch {}
  clean(id);
  forgetCode(id);
  logout(id);
  forget(id); // quem saiu não recebe mais avisos neste aparelho
};
