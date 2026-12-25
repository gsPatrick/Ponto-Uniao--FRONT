/**
 * Configurações da empresa: só como o aplicativo se comporta.
 * Dados do negócio ficam em Conta. O que é igual ao do autônomo vem de lá.
 */
import SHARED from "@/components/app/Settings/topics";

const shared = (id, change = {}) => ({ ...SHARED.find((t) => t.id === id), ...change });
const without = (id, ...out) => shared(id).groups.map((g) => ({ ...g, items: g.items.filter((i) => !out.includes(i.id)) })).filter((g) => g.items.length);

const TOPICS = [
  shared("seguranca"),
  shared("avisos", {
    groups: without("avisos", "antes", "comprovante"),
    extra: [["vagas", "Vagas perto do início", "aviso"], ["chegadas", "Chegadas", "aviso check-in"], ["horas", "Horas para confirmar", "aviso"], ["faturas", "Faturas e limite", "aviso"]],
    note: "O sino do Início já segue estas escolhas. Os avisos no aparelho saem sozinhos, com os dados deste aparelho. Demonstração: e-mail e WhatsApp entram com o sistema.",
  }),
  shared("aplicativo", { groups: without("aplicativo", "geolocation") }),
  shared("personalizacao"),
  shared("acessibilidade"),
  shared("privacidade", {
    text: "Seus dados", groups: without("privacidade", "ocultar", "localizacao", "fotoLojas").map((g) => ({ ...g, items: g.items.map((i) => (i.id === "central" ? { ...i, href: "/empresa/documentos" } : i)) })),
    note: "A cópia dos dados já é de verdade. Excluir apaga só o que está neste aparelho.",
  }),
  shared("armazenamento", {
    words: ["Simular empresa nova", "Simular empresa bloqueada", "Simular termos novos", "Simular documento pedido", "Simular conta desativada"],
    groups: shared("armazenamento").groups.map((g) => ({ ...g, items: g.items.map((i) => (i.id === "simular" ? { ...i, text: "Empresa nova, bloqueio, termos novos, documento pedido e outras." } : i.id === "recomecar" ? { ...i, text: "Missões e faturas voltam ao começo, e as simulações são desfeitas." } : i)) })),
  }),
  shared("termos", { words: ["Termos de uso", "Política de privacidade"] }),
  shared("ajuda"),
  shared("sobre"),
];
const OWNER = ["central", "excluir"];
/** Documentos e exclusão são de quem responde pela conta. Os outros baixam só o que é deles. */
export const topicsFor = (owner) => (owner ? TOPICS : TOPICS.map((t) => ({ ...t, groups: t.groups.map((g) => ({ ...g, items: g.items.filter((i) => !OWNER.includes(i.id)).map((i) => (i.id === "baixar" ? { ...i, text: "Seu cadastro de gestor e as unidades que você cuida." } : i)) })).filter((g) => g.items.length),
  ...(t.id === "privacidade" && { text: "Permissões e uso de dados", note: "Quem baixa os dados da empresa ou exclui a conta é o Responsável." }) })));

/** O que se procura em Configurações, mas mora em outra tela. need: o que a pessoa precisa poder ver. */
export const ELSEWHERE = [
  ["Dados da empresa", "nome telefone e-mail logo razão social", ""], ["CNPJ", "cadastro receita", ""],
  ["Unidades", "endereço loja filial cep chegada", "?aba=unidades"], ["Gestores", "permissões convidar gerente financeiro acesso", "?aba=gestores"],
  ["Pessoas", "favoritos bloqueados bloquear receber equipe profissionais", "?aba=pessoas", "pessoas"],
  ["Cobrança", "fatura boleto pix pagamento limite gasto horas", "?aba=cobranca", "dinheiro"],
].map(([name, words, tab, need]) => ({ need, name, words, where: "Conta", href: `/empresa/conta${tab}` })).concat([
  { need: "dinheiro", name: "Saldo", words: "recarga recarregar créditos unidade pagar antes", where: "Faturas", href: "/empresa/faturas?aba=saldo" },
  { need: "dinheiro", name: "Estornos", words: "devolução valor devolvido crédito cancelada", where: "Faturas", href: "/empresa/faturas?aba=estornos" },
  { need: "conta", name: "Documentos", words: "contrato social cnpj fatura termo baixar", where: "Documentos e dados", href: "/empresa/documentos" },
  { need: "conta", name: "LGPD e autorizações", words: "privacidade direitos consentimento encarregado", where: "Documentos e dados", href: "/empresa/documentos?aba=lgpd" },
]);
