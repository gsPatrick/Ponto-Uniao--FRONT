/**
 * Roda no alto da página, antes da primeira pintura.
 *
 * Aplicativo: aberto pelo ícone, começa no acesso (ou na área, se a pessoa já
 *   entrou) e nunca mostra o site público. html[data-app] diz qual é.
 *   A primeira tela nasce coberta pela cor da abertura, para não haver corte.
 * Aparência: aplica o que está salvo, para a tela não piscar.
 *   "chegada" é a cor que cobria o site no clique; a tela de acesso começa por ela.
 *   "volta" é o caminho inverso: o site começa coberto e a cor se recolhe na logo.
 *   "painel" abre a área com a cor da tela de acesso; "abertura", com a do ícone.
 *   "menu", "barra", "texto", "contraste", "movimento", "negrito", "leitura", "foco" e "semana" vêm de Configurações (hooks/usePrefs).
 * O convite de instalação pode chegar antes do React: fica em window.__instalar (hooks/useInstall).
 * O site público é sempre Encontro: só as rotas da lista aceitam o modo escuro.
 */
function boot() {
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); window.__instalar = e; dispatchEvent(new Event("instalar")); });
  const root = document.documentElement;
  const path = location.pathname;
  const get = (store, key) => { try { return store.getItem(key); } catch { return null; } };
  const own = /^\/(autonomo|empresa|admin)(?:\/(entrar|cadastro|baixar))?(?=\/|$)/.exec(path);
  const door = /\/entrar\/?$/.test(path);
  let first = false;

  if (matchMedia("(display-mode: standalone)").matches || navigator.standalone) {
    const app = own ? own[1] : get(sessionStorage, "ponto.app") || "autonomo";
    root.dataset.app = app;
    first = !get(sessionStorage, "ponto.app");
    const inside = get(localStorage, "ponto.sessao." + app);
    const to = !own ? `/${app}/${path.startsWith("/cadastro") && app !== "admin" ? "cadastro" : "entrar"}`
      : own[2] === "baixar" || (app === "admin" && own[2] === "cadastro") || (!own[2] && !inside) ? `/${app}/entrar`
      : own[2] === "entrar" && inside && !location.search.includes("etapa") ? `/${app}` : "";
    if (to) { root.style.visibility = "hidden"; location.replace(to); return; }
    try { sessionStorage.setItem("ponto.app", app); } catch {}
  }
  // Uma entrada só: no navegador, o acesso do admin é o de todos. O endereço próprio existe para o aplicativo instalado.
  else if (own && own[1] === "admin" && own[2]) { root.style.visibility = "hidden"; location.replace("/entrar" + location.search); return; }

  const area = own && !own[2];
  if (/^\/(entrar|cadastro|convite|design-system|autonomo|empresa|admin)/.test(path) && !(own && own[2] === "baixar")) {
    let t = new URLSearchParams(location.search).get("tema") || get(localStorage, "tema");
    if (t === "auto") t = matchMedia("(prefers-color-scheme: dark)").matches ? "tarde" : "encontro";
    if (t === "tarde" || t === "encontro") root.dataset.theme = t;
  }
  if (area || (own && root.dataset.app)) ["menu", "barra", "texto", "contraste", "movimento", "negrito", "leitura", "foco", "semana"].forEach((k) => { const v = get(localStorage, k); if (v) root.dataset[k] = v; });
  if (door) {
    const c = get(sessionStorage, "chegada") || (first && { autonomo: "azul", empresa: "laranja" }[own[1]]);
    if (["azul", "laranja", "tema"].includes(c)) root.dataset.chegada = c;
    try { sessionStorage.removeItem("chegada"); } catch {}
  }
  if (area && (first || get(sessionStorage, "painel"))) {
    root.dataset.painel = "1";
    if (first) root.dataset.abertura = own[1];
    try { sessionStorage.removeItem("painel"); } catch {}
  }
  if (path === "/") {
    const v = get(sessionStorage, "volta");
    try { sessionStorage.removeItem("volta"); } catch {}
    if (v === "dia" || v === "noite") root.dataset.volta = v;
  }
}
/** Texto do script. Nada dele pode usar o que está fora da função. */
const BOOT = `(${boot.toString()})()`;
export default BOOT;
