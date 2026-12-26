/** O que pede atenção hoje, junto da semana: a turma marcada e a missão salva com o último lugar. Sem nada, não ocupa espaço. */
import Link from "next/link";
import Icon from "@/components/atoms/Icon/Icon";
import { fullTime, reachable } from "@/components/worker/WorkerMission/say";
import { myClasses, whenOf } from "@/lib/classes";
import { bySoonest, dayShort, role } from "@/lib/missions";
import { available, isHidden } from "@/lib/worker";
import { classesOf } from "@/services/classes";
import styles from "./Soon.module.css";

export default function Soon({ data, settings, onMission }) {
  const lesson = myClasses(classesOf(settings))[0];
  const last = available(data.missions).filter((m) => settings.salvas.includes(m.id) && m.seats - m.people.length === 1 && !isHidden(m, settings) && reachable(m, data, settings)).sort(bySoonest)[0];
  if (!lesson && !last) return null;
  return (
    <ul className={styles.root} aria-label="Para não perder">
      {last && <li><button type="button" onClick={() => onMission(last.id)}><Icon name="save" /><span><strong>Resta 1 lugar em uma missão salva</strong>{role(last.role).name}, {last.place}. {dayShort(last.date)}, {fullTime(last)}</span><Icon name="next" size={20} /></button></li>}
      {lesson && <li><Link href="/autonomo/perfil?aba=cursos&tipo=presencial"><Icon name="calendar" /><span><strong>Seu curso presencial: {lesson.name}</strong>{whenOf(lesson)}. {lesson.place}</span><Icon name="next" size={20} /></Link></li>}
    </ul>
  );
}
