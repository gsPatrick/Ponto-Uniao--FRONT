/**
 * Configurações do admin: só como o aplicativo se comporta para ele. O que é igual ao das outras áreas vem de lá.
 * Taxas, prazos, contatos, listas e textos são regra do negócio: ficam na página Sistema.
 */
import { LIVE } from "@/lib/api";
import SHARED from "@/components/app/Settings/topics";

const shared = (id, change = {}) => ({ ...SHARED.find((t) => t.id === id), ...change });
const without = (id, ...out) => shared(id).groups.map((g) => ({ ...g, items: g.items.filter((i) => !out.includes(i.id)) })).filter((g) => g.items.length);
const swap = (groups, id, change) => groups.map((g) => ({ ...g, items: g.items.map((i) => (i.id === id ? { ...i, ...change } : i)) }));

const TOPICS = [
  { id: "conta", section: "Conta", name: "Seus dados", icon: "user", text: "Foto, nome e e-mail", groups: [
    { title: "Quem é você", items: [
      { t: "field", id: "nome", name: "Nome", text: "Aparece no menu e no registro do que você faz.", max: 60, need: true },
      { t: "setting", id: "email", name: "E-mail de acesso", text: "Para trocar, um dono dá acesso ao e-mail novo em Sistema, Quem entra no painel." },
    ] },
  ] },
  shared("seguranca", { text: "Senha, código e aparelhos", words: ["Verificação em duas etapas", "Código de acesso"],
    groups: swap(shared("seguranca").groups, "duasEtapas", { t: "info", sure: false, text: "Todo acesso de admin pede o código do e-mail. Não dá para desligar.", value: "Sempre ligada" }) }),
  shared("avisos", { groups: swap(without("avisos", "antes", "comprovante", "silencio", "silencioDe", "silencioAte"), "canalApp", { text: "Pagamento com o prazo vencido aparece sempre." }), words: ["Notificações", "Sino"],
    extra: [["dinheiro", "Dinheiro", "aviso pix recarga antecipação fatura"], ["cadastros", "Cadastros e documentos", "aviso"], ["atendimento", "Atendimento", "aviso suporte contestação lgpd"], ["operacao", "Missões e cursos", "aviso horas falta turma"]],
    note: `O sino do Início já segue estas escolhas.${LIVE ? "" : " Demonstração: o e-mail entra com o sistema."}` }),
  shared("aplicativo", { text: "Instalação, internet e permissões", words: ["Instalar", "Baixar o aplicativo"], groups: swap(without("aplicativo", "geolocation", "notifications", "fila", "telas", "guardar"), "camera", { text: "Para a sua foto de perfil." }), note: "Esta área não guarda telas nem dados de pessoas no aparelho: sem internet, ela não abre." }),
  shared("personalizacao"),
  shared("acessibilidade"),
  shared("privacidade", { text: "O que aparece na sua tela", groups: swap(without("privacidade", "localizacao", "fotoLojas", "central", "baixar", "excluir"), "ocultar", { text: "O Início abre com os valores escondidos." }), note: "Você vê dados de outras pessoas nesta área. Saia da conta ao terminar em um aparelho que não é seu." }),
  shared("armazenamento", { text: LIVE ? "Limpeza" : "Limpeza e demonstração", note: undefined, words: LIVE ? [] : ["Simular primeiro dia", "Simular muitos dados", "Simular sessão vencida"], groups: swap(swap(without("armazenamento", "economia"), "simular", { text: "Primeiro dia, dia comum, muitos dados e problemas." }), "recomecar", { text: "O Início volta ao dia comum, e as simulações são desfeitas." }) }),
  { id: "espaco", section: "Privacidade", name: "Espaço dos arquivos", icon: "chart", text: "Quanto ocupa e quanto sobra", words: ["Gigas", "GB", "Cloudflare", "Armazenamento", "Documentos", "Fotos", "Anexos", "Limite"], groups: [] },
  shared("termos", { text: "Os textos que as pessoas aceitam" }),
  shared("ajuda", { text: "O guia e o que as pessoas leem", words: ["Guia", "Primeiros passos", "Como usar"], groups: [
    { title: "Aprender a usar", items: [
      { t: "link", id: "guia", name: "Como usar o painel", text: "Um guia pelo sistema, com uma conta de exemplo.", href: "/admin?guia=1", label: "Ver" },
      { t: "link", id: "comecar", name: "Primeiros passos", text: "O que preencher para abrir o sistema.", href: "/admin/comecar", label: "Abrir" },
    ] },
    { title: "Páginas públicas", items: [
      { t: "link", id: "site", name: "Site", text: "Como quem ainda não tem conta vê.", href: "/", label: "Ver", out: true },
      { t: "link", id: "duvidas", name: "Dúvidas frequentes", text: "Pagamento, cancelamento e cadastro.", href: "/#duvidas", label: "Ver", out: true },
    ] },
  ] }),
  shared("sobre", { text: "Versão do aplicativo", groups: without("sobre", "novo", "compartilhar", "nota") }),
];
export default TOPICS;
