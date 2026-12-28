/**
 * O menu do admin, em um lugar só. Dele saem o menu, o "Mais" do celular, as contagens, as abas entre páginas irmãs e os links do Início, da agenda e do sino.
 *
 * Para ligar a sua página: troque `ready: false` por `true` na linha dela. Nada mais.
 *   group  título do grupo; só o primeiro item de cada um leva
 *   bar    fica na barra do celular (quatro no máximo); os outros vão para "Mais"
 *   pages  a primeira pronta é a que o item abre; com duas prontas, elas viram abas no alto da tela
 *   filas  { fila de lib/admin/queues.js: filtro que mostra só ela }
 */
import { QUEUES } from "@/lib/admin/queues";

const page = (href, name, ready, filas = {}) => ({ href: `/admin${href}`, name, ready, filas });
export const MENU = [
  { group: "Dia a dia", name: "Início", icon: "home", bar: true, pages: [page("", "Início", true)] },
  { name: "Cadastros", icon: "doc", bar: true, pages: [
    page("/cadastros", "Cadastros", true, { cadastros: "", revisoes: "?tipo=revisao" }),
    page("/documentos", "Documentos", true, { documentos: "", carteiras: "?tipo=carteira" }),
    page("/verificacao", "Verificação", true, { alertas: "", vinculos: "?aba=gestores" }),
  ] },
  { name: "Missões", icon: "list", pages: [
    page("/missoes", "Missões", true),
    page("/missoes/decidir", "Para decidir", true, { horas: "?tipo=horas", negadas: "?tipo=entrada", suspensoes: "?tipo=falta" }),
  ] },
  { name: "Suporte", icon: "chat", bar: true, pages: [
    page("/suporte", "Pedidos", true, { suporte: "", contas: "?tipo=conta", seguro: "?tipo=acidente", lgpd: "?tipo=dados" }),
    page("/notas", "Notas", true, { avaliacoes: "" }),
    page("/camisetas", "Camisetas", true, { camisetas: "" }),
  ] },
  { group: "Dinheiro", name: "Pix", icon: "wallet", bar: true, pages: [
    page("/pix", "Pix", true, { pixDaSemana: "?tipo=semana", antecipacoes: "?tipo=antecipacao", pixComFalha: "?aba=falharam", pixComAlerta: "?tipo=chave", pixParados: "?tipo=parados" }),
    page("/retidos", "Retidos", true, { retidos: "" }),
    page("/contestacoes", "Contestados", true, { contestacoes: "" }),
  ] },
  { name: "Recargas", icon: "plus", pages: [
    page("/recargas", "Recargas", true, { recargas: "" }),
    page("/saldos", "Saldos", true),
    page("/faturas", "Faturas", true, { faturasVencidas: "?aba=vencidas" }),
  ] },
  { name: "Ganho", icon: "chart", pages: [page("/ganho", "Ganho", true), page("/efi", "Conta Efí", true)] },
  { name: "Relatórios", icon: "doc", pages: [page("/relatorios", "Relatórios", true)] },
  { group: "Pessoas", name: "Contas", icon: "user", pages: [
    page("/pessoas", "Autônomos", true),
    page("/empresas", "Empresas", true, { encerramentos: "?tipo=encerrar" }),
  ] },
  { name: "Cursos", icon: "book", pages: [page("/cursos", "Turmas", true, { turmas: "?aba=marcar" })] },
  { name: "Comunidade", icon: "team", pages: [
    page("/comunidade", "Publicações", true, { comunidade: "" }),
    page("/dicas", "Dicas", true, { dicas: "" }),
  ] },
  { group: "Ajustes", name: "Sistema", icon: "filter", pages: [page("/sistema", "Sistema", true), page("/comecar", "Primeiros passos", true)] },
  { name: "Registro", icon: "clock", pages: [page("/registro", "Registro", true), page("/uso", "Uso do aplicativo", true)] },
];
const BAR = 4;
const readyOf = (item) => item.pages.filter((p) => p.ready);
/** Itens com página pronta, na forma que a moldura usa. */
export const adminItems = (menu = MENU) => {
  let group = "", said = "";
  return menu.flatMap((it) => { if (it.group) group = it.group; const pages = readyOf(it); if (!pages.length) return []; const first = said !== group; said = group; return [{ href: pages[0].href, name: it.name, icon: it.icon, bar: it.bar, group, first, also: pages.slice(1).map((p) => p.href) }]; });
};
/** Os lugares da barra do celular. Cabendo todos, não há "Mais". Lugar de página que ainda não existe fica com o próximo item. */
export function barOf(items) {
  if (items.length <= BAR + 1) return items;
  const picked = new Set([...items.filter((i) => i.bar), ...items.filter((i) => !i.bar)].slice(0, BAR));
  return items.filter((i) => picked.has(i));
}
const PAGES = MENU.flatMap((it) => it.pages);
/** Da fila ao endereço, já no filtro certo. Vazio enquanto a página não existe: a linha aparece sem link. Aceita a fila do cartão ou a linha da agenda. */
export function hrefOf(row) {
  const id = row.fila || row.id, at = PAGES.find((p) => p.ready && id in p.filas);
  return at ? at.href + at.filas[id] : "";
}
const INSIDE = new Set(QUEUES.filter((q) => q.dentro).map((q) => q.id));
const countPage = (p, filas) => Object.keys(p.filas).reduce((n, id) => n + (INSIDE.has(id) ? 0 : filas[id]?.quantos || 0), 0);
/** { endereço do item: quantos esperam nas páginas prontas dele }. */
export const menuCounts = (filas, menu = MENU) => Object.fromEntries(menu.map((it) => [readyOf(it), it]).filter(([p]) => p.length).map(([p]) => [p[0].href, p.reduce((n, x) => n + countPage(x, filas), 0)]));
/** As páginas irmãs de um endereço, com a contagem de cada uma. Uma só: lista vazia, e não há abas. */
export function siblings(path, filas) {
  const at = (p) => path === p.href || path.startsWith(`${p.href}/`), item = MENU.find((it) => it.pages.some((p) => p.href !== "/admin" && at(p))), pages = item ? readyOf(item) : [];
  const now = [...pages].sort((a, b) => b.href.length - a.href.length).find(at);
  return pages.length > 1 ? pages.map((p) => ({ href: p.href, name: p.name, n: countPage(p, filas), on: p === now })) : [];
}
