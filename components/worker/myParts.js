/** O que aparece de cada parte para esta pessoa. Desligada, some; o que ela já tinha aberto fica até terminar. */
import { classesOf } from "@/services/classes";
import { meIn, shown } from "@/lib/classes";
import { partOn } from "@/lib/parts";
import { needsTraining } from "@/lib/worker";
import { openRoles } from "@/components/worker/WorkerProfile/sealData";

export default function myParts(values, data, settings) {
  const cursos = partOn("cursos", values), turmas = partOn("turmas", values);
  const classes = turmas || shown(classesOf(settings)).some(meIn);
  // Função que ainda pede curso: sem ele, a pessoa ficaria presa.
  const courses = cursos || openRoles().some((r) => needsTraining({ role: r.id }, data.worker.trainings));
  const card = settings.carteira?.situacao;
  return {
    seguro: partOn("seguro", values) || settings.pedidos.some((p) => p.tipo === "seguro" && p.situacao !== "encerrado"),
    camiseta: partOn("camiseta", values) || (!!settings.camiseta && settings.camiseta.estado !== "entregue"),
    comunidade: partOn("comunidade", values), vida: partOn("vida", values), antecipacao: partOn("antecipacao", values),
    turmas: classes, cursos: courses, aprender: courses || classes || card === "analise",
  };
}
