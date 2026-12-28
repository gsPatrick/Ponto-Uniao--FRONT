/**
 * Configurações da empresa: só como o aplicativo se comporta.
 * Dados do negócio ficam em Conta. O que é igual ao do autônomo vem de lá.
 */
import { LIVE } from "@/lib/api";
import SHARED from "@/components/app/Settings/topics";

const shared = (id, change = {}) => ({ ...SHARED.find((t) => t.id === id), ...change });
const without = (id, ...out) => shared(id).groups.map((g) => ({ ...g, items: g.items.filter((i) => !out.includes(i.id)) })).filter((g) => g.items.length);

/** Qualquer papel pode sair. O último Responsável lê, na folha, o que fazer antes. */
const LEAVE = { t: "action", id: "deixar", name: "Deixar a empresa", text: "Você perde o acesso. O que você fez continua no histórico.", label: "Deixar", danger: true };

/** billing: a empresa recebe fatura. A equipe pode trocar com o aplicativo aberto. */
const topics = (billing) => [
  shared("seguranca"),
  shared("avisos", {
    groups: without("avisos", "antes", "comprovante"),
    extra: [["vagas", "Lugares vazios perto do início", "aviso vagas"], ["chegadas", "Chegadas", "aviso check-in"], ["horas", "Horas para confirmar", "aviso"], ["faturas", billing ? "Faturas e limite" : "Saldo e limite", "aviso"]],
    note: `O sino do Início já segue estas escolhas. Os avisos no aparelho saem sozinhos, com os dados deste aparelho.${LIVE ? "" : " Demonstração: o e-mail entra com o sistema."}`,
  }),
  shared("aplicativo", { groups: without("aplicativo", "geolocation") }),
  shared("personalizacao"),
  shared("acessibilidade"),
  shared("privacidade", {
    text: "Seus dados", groups: without("privacidade", "ocultar", "localizacao", "fotoLojas").map((g) => ({ ...g, items: g.items.flatMap((i) => (i.id === "central" ? [{ ...i, href: "/empresa/documentos" }] : i.id === "excluir" ? [LEAVE, i] : [i])) })),
    note: LIVE ? undefined : "A cópia dos dados já é de verdade. Excluir apaga só o que está neste aparelho.",
  }),
  shared("armazenamento", {
    words: ["Simular empresa nova", "Simular termos novos", "Simular documento pedido", "Simular conta desativada"],
    groups: shared("armazenamento").groups.map((g) => ({ ...g, items: g.items.map((i) => (i.id === "simular" ? { ...i, text: "Empresa nova, recargas, termos novos, documento pedido e outras." } : i.id === "recomecar" ? { ...i, text: "Missões e saldo voltam ao começo, e as simulações são desfeitas." } : i)) })),
  }),
  shared("termos", { words: ["Termos de uso", "Política de privacidade"] }),
  shared("ajuda", { groups: shared("ajuda").groups.map((g) => ({ ...g, items: g.items.map((i) => (i.id === "regras" ? { ...i, text: "Publicar, presença, horas e pagamento.", href: "/empresa/regras" } : i.id === "guia" ? { ...i, href: "/empresa?guia=1" } : i)) })) }),
  shared("sobre"),
];
const OWNER = ["central", "excluir"];
/** Documentos e exclusão são de quem responde pela conta. Os outros baixam só o que é deles. */
export const topicsFor = (owner, billing) => (owner ? topics(billing) : topics(billing).map((t) => ({ ...t, groups: t.groups.map((g) => ({ ...g, items: g.items.filter((i) => !OWNER.includes(i.id)).map((i) => (i.id === "baixar" ? { ...i, text: "Seu cadastro de gestor e as unidades que você cuida." } : i)) })).filter((g) => g.items.length),
  ...(t.id === "privacidade" && { text: "Permissões e uso de dados", note: "Quem baixa os dados da empresa ou exclui a conta é o Responsável." }) })));

/** O que se procura em Configurações, mas mora em outra tela. need: o que a pessoa precisa poder ver. */
export const elsewhereFor = (billing) => [
  ["Dados da empresa", "nome telefone e-mail logo razão social", ""], ["CNPJ", "cadastro receita", ""],
  ["Unidades", "endereço loja filial cep chegada", "?aba=unidades"], ["Gestores", "permissões convidar gerente financeiro acesso", "?aba=gestores"],
  ["Pessoas", "favoritos bloqueados bloquear receber equipe profissionais", "?aba=pessoas", "pessoas"],
  ["Cobrança", "fatura pix pagamento saldo limite gasto horas", "?aba=cobranca", "dinheiro"],
].map(([name, words, tab, need]) => ({ need, name, words, where: "Conta", href: `/empresa/conta${tab}` })).concat([
  { need: "dinheiro", name: "Saldo", words: "recarga recarregar créditos unidade pagar antes", where: billing ? "Faturas" : "Saldo", href: "/empresa/faturas?aba=saldo" },
  { need: "dinheiro", name: "Estornos", words: "devolução valor devolvido crédito cancelada", where: billing ? "Faturas" : "Saldo", href: "/empresa/faturas?aba=estornos" },
  { need: "conta", name: "Documentos", words: "contrato social cnpj fatura termo baixar", where: "Documentos e dados", href: "/empresa/documentos" },
  { need: "conta", name: "LGPD e autorizações", words: "privacidade direitos consentimento encarregado", where: "Documentos e dados", href: "/empresa/documentos?aba=lgpd" },
]);
