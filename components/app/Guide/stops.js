/** O que o guia pergunta e o que ele mostra, em cada área. Só textos e condições: quem desenha é Setup.js e Tour.js. */
import { partOn } from "@/lib/parts";
import { canPublish } from "@/lib/blocked";
import { can, prepaid, walletOf } from "@/lib/company";

/** As perguntas do primeiro acesso: só o que o cadastro não pediu ou a pessoa deixou em branco. push: o estado de hooks/usePush.js. */
export function asksOf(area, settings, { name = "", push = "" } = {}) {
  const has = (v) => !!String(v ?? "").trim(), avisos = ["perguntar", "desligado"].includes(push) && "avisos";
  if (area === "empresa") {
    if (!can(settings, "conta")) return [avisos].filter(Boolean);
    return [!settings.foto && "logo", !has(settings.sobre) && "sobre", settings.unidades.some((u) => !has(u.chegada)) && "chegada", avisos].filter(Boolean);
  }
  const full = has(name) && settings.apelido?.trim() === name.trim() && /\s/.test(name.trim()); // a conta nasce com o nome do documento
  return [!settings.foto && "foto", (!has(settings.apelido) || full) && "apelido", !has(settings.contatoTelefone) && "contato", avisos].filter(Boolean);
}

/** O passeio: { at: data-guia da parte da tela, title, text }. A parte que não está na tela é pulada. */
const WORKER = [
  { at: "perto", title: "Escolha uma missão", text: "Aqui ficam as abertas perto de você. Toque para ver valor, horário e endereço, e arraste para reservar." },
  { at: "agora", title: "Acompanhe a sua", text: "A missão reservada aparece aqui. É onde você confirma presença e faz check-in e check-out." },
  { at: "dinheiro", title: "Veja o seu dinheiro", text: "Quanto você já ganhou e quando sai o próximo Pix." },
  { at: "atalhos", title: "Peça ajuda", text: "Extrato, suporte e telefones de emergência ficam a um toque." },
  { at: "/autonomo/missoes", title: "Todas as missões", text: "As abertas, as suas e as que você salvou." },
  { at: "/autonomo/perfil", part: "cursos", title: "Libere mais funções", text: "Algumas funções pedem um curso rápido ou a carteira de trabalho. Você faz os dois no Perfil, em Cursos." },
];
const COMPANY = [
  { at: "/empresa/faturas", when: prepaid, title: "Comece pelo saldo", text: "Cada missão usa uma parte do saldo. Peça a recarga aqui, antes de publicar." },
  { at: "/empresa/nova", title: "Publique a missão", text: "Escolha a função, o dia e quantas pessoas. O valor total aparece antes de você publicar." },
  { at: "dia", title: "Siga a semana", text: "Toque em um dia para ver as missões e quantos lugares já têm gente." },
  { at: "resolver", title: "Resolva o que espera", text: "Horas para confirmar e lugares vazios aparecem aqui. Confirmar as horas libera o Pix de quem trabalhou." },
  { at: "hoje", title: "Veja quem vem hoje", text: "Quem está a caminho e quem já chegou. O código de entrada fica em cada missão." },
  { at: "/empresa/conta", title: "Cuide da conta", text: "Unidades, gestores e dados da empresa." },
];
export const stopsOf = (area, settings) => (area === "empresa" ? COMPANY : WORKER).filter((s) => (!s.part || partOn(s.part)) && (!s.when || s.when(settings)));

/** Para onde a pessoa vai no fim: o primeiro passo de verdade. */
export function firstStep(area, settings, data) {
  if (area !== "empresa") return { name: "Ver missões", href: "/autonomo/missoes", text: "Agora é escolher a primeira missão." };
  if (!settings.unidades.length && can(settings, "conta")) return { name: "Cadastrar unidade", href: "/empresa/conta?aba=unidades", text: "Agora é cadastrar a primeira unidade." };
  const empty = !settings.unidades.some((u) => walletOf(data, u.id) > 0);
  if (prepaid(settings) && empty && can(settings, "dinheiro")) return { name: "Adicionar saldo", href: "/empresa/faturas", text: "Agora é pôr saldo para publicar a primeira missão." };
  if (canPublish(settings)) return { name: "Publicar missão", href: "/empresa/nova", text: "Agora é publicar a primeira missão." };
  return { name: "Ver missões", href: "/empresa/missoes", text: "As missões da empresa já estão aqui." };
}
