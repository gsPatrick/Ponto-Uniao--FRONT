/** Versão, data e resumo dos textos legais. O conteúdo fica em lib/regras-texto/textos/meta.js, igual ao da API. */
import { fill, history, onRules } from "@/lib/regras-agora";
import { versaoLegal } from "@/lib/regras-texto/frases";
import { mudancasDesde, mudancasLegais } from "@/lib/regras-texto/mudancas";
import { DATA, MUDANCAS, VERSAO } from "@/lib/regras-texto/textos/meta";

/** Versão enviada junto com o aceite. Sobe quando o texto muda e quando muda uma regra citada nele: quem já aceitou vê a folha de novo aceite. */
export let LEGAL_VERSION = VERSAO;
export let LEGAL_DATE = DATA;
const day = (at) => new Date(at).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
function read() {
  const all = history();
  LEGAL_VERSION = versaoLegal(VERSAO, all);
  LEGAL_DATE = LEGAL_VERSION === VERSAO ? DATA : day(all.find((v) => v.versao === Number(LEGAL_VERSION.split(".")[2])).em);
}
onRules(read);
read();

export const LEGAL_LINKS = [
  { href: "/termos", name: "Termos de uso" },
  { href: "/privacidade", name: "Política de privacidade" },
  { href: "/conta-propria", name: "Trabalho por conta própria" },
];
/** Os textos que cada área aceita. */
export const legalFor = (area) => (area === "empresa" ? LEGAL_LINKS.filter((l) => l.href !== "/conta-propria") : LEGAL_LINKS);
/** O que mudou nesta versão, em poucas palavras. Primeiro as regras trocadas, depois o texto. */
const changes = (area) => [
  ...mudancasLegais(area, history()),
  ...fill(MUDANCAS[area], area === "empresa"),
];
/** Só o que veio depois da versão aceita. */
export const legalSince = (area, accepted) => mudancasDesde(area, accepted, { base: VERSAO, versoes: history(), textos: fill(MUDANCAS[area], area === "empresa") });
export const LEGAL_CHANGES = { get autonomo() { return changes("autonomo"); }, get empresa() { return changes("empresa"); } };
