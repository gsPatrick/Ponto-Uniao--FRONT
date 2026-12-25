import { CANCEL_UNTIL, CONFIRM_FROM, CONFIRM_UNTIL, EXTRA_MAX } from "@/lib/rules";

/** Versão enviada junto com o aceite do cadastro. Texto publicado mudou? Mude aqui, e quem já aceitou vê a folha de novo aceite. */
export const LEGAL_VERSION = "0.1";
export const LEGAL_DATE = "24 de dezembro de 2026";
export const LEGAL_LINKS = [
  { href: "/termos", name: "Termos de uso" },
  { href: "/privacidade", name: "Política de privacidade" },
  { href: "/conta-propria", name: "Trabalho por conta própria" },
];
/** Os textos que cada área aceita. */
export const legalFor = (area) => (area === "empresa" ? LEGAL_LINKS.filter((l) => l.href !== "/conta-propria") : LEGAL_LINKS);
/** O que mudou nesta versão, em poucas palavras. Aparece na folha de novo aceite. */
export const LEGAL_CHANGES = {
  autonomo: [
    ["Você recebe pelo tempo trabalhado", "Conta do check-in ao check-out, dentro do horário combinado."],
    ["A presença tem prazo", `Confirme entre ${CONFIRM_FROM} e ${CONFIRM_UNTIL} horas antes. Depois disso, o lugar é liberado e não conta como falta.`],
    ["Falta suspende as reservas", `Cancelar até ${CANCEL_UNTIL} horas antes não conta como falta.`],
    ["Os dois lados podem bloquear", "Você deixa de ver uma loja, e uma empresa pode deixar de receber você."],
    ["Quem vê os seus horários", "A loja da missão vê a sua entrada e saída. Outras empresas veem as suas avaliações."],
  ],
  empresa: [
    ["A empresa paga pelo tempo trabalhado", "Conta do check-in ao check-out, dentro do horário combinado."],
    ["Quem não confirma perde o lugar", `A confirmação fecha ${CONFIRM_UNTIL} horas antes, e a vaga volta para a lista.`],
    ["Fatura ou saldo", "O pagamento pode ser depois, por fatura, ou antes, com saldo por unidade."],
    ["Hora extra só com o sim da pessoa", `São no máximo ${EXTRA_MAX} horas por missão.`],
    ["Falta de pagamento bloqueia", "Com fatura vencida, a empresa não publica novas missões."],
  ],
};
