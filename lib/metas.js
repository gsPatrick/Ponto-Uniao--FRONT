/** As 16 conquistas. As metas são do painel; o nome e o texto acompanham o número. Mesma conta de src/config/conteudo/metas.js, na API. */
const POUCOS = ["", "Uma", "Duas", "Três", "Quatro", "Cinco", "Seis", "Sete", "Oito", "Nove", "Dez"], DEZENAS = { 20: "Vinte", 25: "Vinte e cinco", 30: "Trinta", 50: "Cinquenta", 100: "Cem" };
const escrito = (n, macho) => (macho && n < 3 ? ["", "Um", "Dois"][n] : POUCOS[n] ?? DEZENAS[n] ?? n.toLocaleString("pt-BR"));
const baixo = (s) => s.toLowerCase(), um = (n, a, b) => (n === 1 ? a : b);

/** r: as regras de agora. conta: de onde vem o que a pessoa já fez. */
export default function metas(r, funcoes) {
  const de = (group, name, text, max, conta) => ({ group, name, text, max, conta });
  return [
    ...r.GOAL_DONE.map((n) => de("Missões", n === 1 ? "Primeira missão" : DEZENAS[n] ?? `${escrito(n)} missões`, `${escrito(n)} ${um(n, "missão cumprida", "missões cumpridas")}`, n, "feitas")),
    de("Missões", "Faz de tudo", `Missões em ${baixo(escrito(r.GOAL_ROLES))} ${um(r.GOAL_ROLES, "função", "funções diferentes")}`, r.GOAL_ROLES, "funcoesFeitas"),
    de("Missões", `${escrito(r.GOAL_PAYOUTS, true)} Pix`, `${escrito(r.GOAL_PAYOUTS, true)} ${um(r.GOAL_PAYOUTS, "repasse recebido", "repasses recebidos")}`, r.GOAL_PAYOUTS, "pixRecebidos"),
    de("Reputação", "Presença certa", "Nenhuma falta", 1),
    de("Reputação", "Muito bem avaliado", `Nota ${r.GOAL_RATING.toLocaleString("pt-BR")} ou mais`, 1, "nota"),
    ...r.GOAL_FIVES.map((n) => de("Reputação", um(n, "Primeira nota cinco", `${escrito(n)} vezes cinco`), `${escrito(n)} ${um(n, "avaliação", "avaliações")} com cinco estrelas`, n, "cincoEstrelas")),
    ...r.GOAL_COURSES.map((n, i) => de("Aprendizado", i ? "Sempre aprendendo" : "Primeiro curso", `${escrito(n, true)} ${um(n, "curso concluído", "cursos concluídos")}`, n, "cursos")),
    de("Aprendizado", "Portas abertas", "Todas as funções liberadas", funcoes),
    de("Perfil", "Rosto conhecido", "Foto de perfil no lugar", 1),
    de("Perfil", "Boa apresentação", "Contou quem é e onde já trabalhou", 1),
  ];
}
