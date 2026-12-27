/** Versão, data e resumo dos textos legais. O conteúdo fica em lib/regras-texto/textos/meta.js, igual ao da API. */
import { fill, history, onConfig, onRules, textoDe } from "@/lib/regras-agora";
import { versaoLegal } from "@/lib/regras-texto/frases";
import { mudancaDeDono, mudancasDesde, mudancasLegais } from "@/lib/regras-texto/mudancas";
import CONTA_PROPRIA from "@/lib/regras-texto/textos/conta-propria";
import PRIVACIDADE from "@/lib/regras-texto/textos/privacidade";
import TERMOS from "@/lib/regras-texto/textos/termos";
import { DATA, MUDANCAS, VERSAO } from "@/lib/regras-texto/textos/meta";
import { configNow, onFirst, ownersNow } from "@/services/config";

/** Versão enviada junto com o aceite. Sobe quando muda o texto, uma regra citada nele, a razão social ou o CNPJ. Não é número: "0.2.4-31".
 * Subiu, quem já aceitou vê a folha de novo aceite. */
export let LEGAL_VERSION = VERSAO;
export let LEGAL_DATE = DATA;
const day = (at) => new Date(at).toLocaleDateString("pt-BR", { day: "numeric", month: "long", year: "numeric" });
/** A versão do texto de agora e o resumo dela: os do código, ou os da última troca feita no painel. */
const baseNow = () => textoDe("versao", VERSAO), resumo = (area) => fill(textoDe("mudancas", MUDANCAS)[area], area === "empresa");
function read() {
  const daApi = configNow().legal; // com a API, quem conta a versão é ela: é a única que ela aceita
  if (daApi.versao) { LEGAL_VERSION = daApi.versao; LEGAL_DATE = daApi.data; return; }
  const all = history(), donos = ownersNow();
  const base = baseNow();
  LEGAL_VERSION = versaoLegal(base, all, donos);
  const [regra, dono] = LEGAL_VERSION.slice(base.length).replace(".", "").split("-").map(Number);
  const trocas = [all.find((v) => v.versao === regra), donos.find((d) => d.versao === dono)].filter(Boolean).map((v) => Date.parse(v.em));
  LEGAL_DATE = trocas.length ? day(Math.max(...trocas)) : textoDe("data", DATA);
}
onRules(read);
onConfig(read);
onFirst(read);
read();

/** O nome é o da página, que a equipe pode trocar em Sistema. */
export const LEGAL_LINKS = [
  { href: "/termos", get name() { return textoDe("termos", TERMOS).title; } },
  { href: "/privacidade", get name() { return textoDe("privacidade", PRIVACIDADE).title; } },
  { href: "/conta-propria", get name() { return textoDe("contaPropria", CONTA_PROPRIA).title; } },
];
/** Os textos que cada área aceita. */
export const legalFor = (area) => (area === "empresa" ? LEGAL_LINKS.filter((l) => l.href !== "/conta-propria") : LEGAL_LINKS);
/** O que mudou nesta versão, em poucas palavras. Primeiro as regras trocadas, depois o texto. */
const changes = (area) => configNow().legal.mudancas?.[area] ?? [
  ...mudancaDeDono(ownersNow()),
  ...mudancasLegais(area, history()),
  ...resumo(area),
];
/** Só o que veio depois da versão aceita. */
export const legalSince = (area, accepted) => mudancasDesde(area, accepted, { base: baseNow(), versoes: history(), donos: ownersNow(), textos: resumo(area) });
export const LEGAL_CHANGES = { get autonomo() { return changes("autonomo"); }, get empresa() { return changes("empresa"); } };
