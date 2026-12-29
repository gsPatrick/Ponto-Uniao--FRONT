/** O curso aberto por quem trabalha: as aulas inteiras e até onde a pessoa foi. */
import { api, LIVE } from "@/lib/api";
import { keepLesson, kept } from "@/lib/lessonsKept";
import { tidyLessons } from "@/lib/lessons";
import { link } from "@/services/live/ligar";
import { sampleOn } from "@/services/sample";

const words = (v) => (typeof v === "string" ? v.trim() : "");
/** O resumo do curso já está na tela; aqui vem o texto e o arquivo de cada aula. */
export async function openCourse(course) {
  if (!LIVE || sampleOn()) return { lessons: course.lessons, done: kept()[course.id] ?? [] };
  const r = await api("GET", `/cursos/${encodeURIComponent(course.id)}`, undefined, { area: "autonomo" });
  return { lessons: tidyLessons(r.curso?.lessons, words), done: Array.isArray(r.aulasFeitas) ? r.aulasFeitas : [] };
}
export const finishLesson = link("finishLesson", keepLesson);
