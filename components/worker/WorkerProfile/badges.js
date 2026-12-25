/** Conquistas: cada uma é um lugar; o ponto cai quando a pessoa chega lá. */
import { ROLES } from "@/lib/missions";
import { presence, received } from "@/lib/worker";
import { reviews } from "@/services/missions";
import { freeRoles } from "./sealData";

export const SHOWN = 6;
export const GROUPS = ["Missões", "Reputação", "Aprendizado", "Perfil"];

export default function badges(data, s) {
  const { done, missed } = presence(data);
  const n = data.numeros; // da API: as listas daqui trazem só as mais novas
  const { rating } = data.worker;
  // Função que abriu pela carteira de trabalho não é curso feito.
  const trainings = data.worker.trainings.filter((id) => !s.carteira?.liberadas.includes(id));
  const list = reviews(data);
  const five = n?.cincoEstrelas ?? list.filter((r) => r.stars === 5).length;
  const roles = n?.funcoesFeitas ?? new Set(list.map((r) => r.role)).size;
  const free = freeRoles(data).length;
  const step = (group, name, text, now, max) => ({ group, name, text, now: Math.min(now, max), max, ok: now >= max, left: `${Math.min(now, max)} de ${max}` });
  const yes = (group, name, text, ok, left = "Ainda não") => ({ group, name, text, now: ok ? 1 : 0, max: 1, ok, left });
  return [
    step("Missões", "Primeira missão", "Uma missão cumprida", done, 1),
    step("Missões", "Dez missões", "Dez missões cumpridas", done, 10),
    step("Missões", "Vinte e cinco", "Vinte e cinco missões cumpridas", done, 25),
    step("Missões", "Cinquenta", "Cinquenta missões cumpridas", done, 50),
    step("Missões", "Cem", "Cem missões cumpridas", done, 100),
    step("Missões", "Faz de tudo", "Missões em três funções diferentes", roles, 3),
    step("Missões", "Cinco Pix", "Cinco repasses recebidos", n?.pixRecebidos ?? received(data).length, 5),
    yes("Reputação", "Presença certa", "Nenhuma falta", done > 0 && !missed, done ? "Com falta" : "Ainda não"),
    yes("Reputação", "Muito bem avaliado", "Nota 4,8 ou mais", rating >= 4.8, rating ? `Sua nota é ${rating.toLocaleString("pt-BR")}` : "Ainda sem nota"),
    step("Reputação", "Dez vezes cinco", "Dez avaliações com cinco estrelas", five, 10),
    step("Reputação", "Trinta vezes cinco", "Trinta avaliações com cinco estrelas", five, 30),
    step("Aprendizado", "Primeiro curso", "Um curso concluído", trainings.length, 1),
    step("Aprendizado", "Sempre aprendendo", "Três cursos concluídos", trainings.length, 3),
    step("Aprendizado", "Portas abertas", "Todas as funções liberadas", free, ROLES.length),
    yes("Perfil", "Rosto conhecido", "Foto de perfil no lugar", !!s.foto),
    yes("Perfil", "Boa apresentação", "Contou quem é e onde já trabalhou", !!s.bio && s.experiencias.length > 0),
  ];
}
