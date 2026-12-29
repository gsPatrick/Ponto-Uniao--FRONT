/** O que a função e a empresa pedem para reservar: o que a pessoa já tem, o que falta e como conseguir. */
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import { courseName, trainingsNow } from "@/components/worker/WorkerTraining/WorkerTraining";
import { howTo } from "@/lib/training";
import { role } from "@/lib/missions";
import { needsShirt, shirtToBook } from "@/lib/booking";
import { SEALS } from "@/lib/rules";
import { grade, hasSeal, lowRating, presence } from "@/lib/worker";
import useSettings from "@/hooks/useSettings";
import { rulesFor } from "@/services/rules";
import styles from "./MissionNeeds.module.css";


function needsOf(m, data, { camisetaEm }) {
  const { worker } = data;
  const { training, seal } = role(m.role);
  const courses = [...new Set([...(training ? [m.role] : []), ...(m.needs?.trainings || [])])];
  const wanted = [...new Set([seal, m.needs?.seal].filter(Boolean))];
  const now = [worker.rating ? `nota ${grade(worker)}` : "ainda sem nota", `${worker.done} ${worker.done === 1 ? "missão feita" : "missões feitas"}`, ...(presence(data).isNew ? [] : [`${Math.round(presence(data).rate * 100)}% de presença`])].join(", ");
  return [
    ...(needsShirt(rulesFor(m.role)) ? [{ id: "camiseta", ok: !!camisetaEm, name: "Camiseta", text: camisetaEm ? "Você já recebeu" : `${shirtToBook(rulesFor(m.role)) ? "Você precisa dela para reservar." : "Dá para reservar, mas o check-in só abre depois que você receber a sua."} Peça a sua ou envie uma foto da que você já tem, em Camiseta.` }] : []),
    ...courses.map((id) => {
      const ok = worker.trainings.includes(id);
      return { id: `curso-${id}`, ok, name: `Curso: ${courseName(id)}`, text: ok ? "Concluído" : howTo(trainingsNow().find((t) => t.id === id)) };
    }),
    ...wanted.map((id) => {
      const item = SEALS.find((s) => s.id === id);
      const ok = hasSeal(data, id);
      return item && { id: `conquista-${id}`, ok, name: `Conquista: ${item.name}`, text: ok ? "Você já tem" : `${item.text}. Você tem: ${now}.` };
    }).filter(Boolean),
    ...(m.needs?.rating ? [{ id: "nota", ok: !lowRating(m, data), name: `Nota ${m.needs.rating.toLocaleString("pt-BR")} ou mais`, text: worker.rating ? `Sua nota é ${grade(worker)}.` : "Você ainda não tem nota. Ela vem com as primeiras missões." }] : []),
  ];
}

export default function MissionNeeds({ mission, data }) {
  const [settings] = useSettings(), list = needsOf(mission, data, settings);
  if (!list.length) return null;
  return (
    <section className={styles.root}>
      <h3>O que esta missão pede</h3>
      <ul>
        {list.map((n) => (
          <li key={n.id} className={n.ok ? styles.ok : ""}>
            <BrandMark key={String(n.ok)} state={n.ok ? "join" : "empty"} />
            <span><strong>{n.name}</strong>{!n.ok && <span className="sr-only">Falta. </span>}{n.text}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
