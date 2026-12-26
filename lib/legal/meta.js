/** Versão, data e resumo dos textos legais. O conteúdo fica em lib/regras-texto/textos/meta.js, igual ao da API. */
import { fill, history, onConfig, onRules } from "@/lib/regras-agora";
import { versaoLegal } from "@/lib/regras-texto/frases";
import { mudancaDeDono, mudancasDesde, mudancasLegais } from "@/lib/regras-texto/mudancas";
import { DATA, MUDANCAS, VERSAO } from "@/lib/regras-texto/textos/meta";
import { ownersNow } from "@/services/config";

/** Versão enviada junto com o aceite. Sobe quando muda o texto, uma regra citada nele, a razão social ou o CNPJ. Não é número: "0.2.4-31".
 * Subiu, quem já aceitou vê a folha de novo aceite. */
export let LEGAL_VERSION = VERSAO;
export let LEGAL_DATE = DATA;
const day = (at) => new Date(at).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
function read() {
  const all = history(), donos = ownersNow();
  LEGAL_VERSION = versaoLegal(VERSAO, all, donos);
  const [regra, dono] = LEGAL_VERSION.slice(VERSAO.length).replace(".", "").split("-").map(Number);
  const trocas = [all.find((v) => v.versao === regra), donos.find((d) => d.versao === dono)].filter(Boolean).map((v) => Date.parse(v.em));
  LEGAL_DATE = trocas.length ? day(Math.max(...trocas)) : DATA;
}
onRules(read);
onConfig(read);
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
  ...mudancaDeDono(ownersNow()),
  ...mudancasLegais(area, history()),
  ...fill(MUDANCAS[area], area === "empresa"),
];
/** Só o que veio depois da versão aceita. */
export const legalSince = (area, accepted) => mudancasDesde(area, accepted, { base: VERSAO, versoes: history(), donos: ownersNow(), textos: fill(MUDANCAS[area], area === "empresa") });
export const LEGAL_CHANGES = { get autonomo() { return changes("autonomo"); }, get empresa() { return changes("empresa"); } };
