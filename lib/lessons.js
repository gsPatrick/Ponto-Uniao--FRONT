/** As aulas de um curso: tipos, nomes e endereço do arquivo. type igual ao da API. */
export const KINDS = {
  leitura: { name: "Leitura", icon: "book", text: "Você escreve, e a pessoa lê. Dá para pôr uma foto." },
  video: { name: "Vídeo", icon: "play", text: "Anexe um vídeo do celular ou do computador." },
  arquivo: { name: "PDF", icon: "doc", text: "Anexe uma cartilha ou um manual pronto." },
};
export const LESSON_LIMITS = { lessons: 30, title: 80, text: 8000 };
const CODE = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** blob: é o arquivo deste aparelho, na demonstração. */
export const isFile = (f) => typeof f === "string" && (CODE.test(f) || f.startsWith("blob:"));
export const lessonSrc = (file, area) => (!CODE.test(file ?? "") ? file : area === "admin" ? `/api/v1/equipe/cursos/arquivos/${file}` : `/api/v1/cursos/arquivos/${file}`);
export const clock = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60; return [h && `${h} h`, m && `${m} min`, r && !h && `${r} s`].filter(Boolean).join(" ") || "0 s"; };
export const lessonSay = (l) => [KINDS[l.type].name, l.type === "video" && l.seconds && clock(l.seconds)].filter(Boolean).join(", ");
export const lessonCount = (n) => `${n} ${n === 1 ? "aula" : "aulas"}`;
export const paragraphs = (t = "") => t.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
/** O que veio da API ou do aparelho, sem confiar no formato. O resumo não traz texto nem arquivo. */
export function tidyLessons(list, words) {
  return (Array.isArray(list) ? list : []).filter((l) => l && KINDS[l.type] && words(l.id) && words(l.title)).map((l) => ({
    id: words(l.id), type: l.type, title: words(l.title), ...(words(l.text) && { text: words(l.text) }), ...(isFile(l.file) && { file: l.file }), ...(words(l.name) && { name: words(l.name) }), ...(l.seconds > 0 && { seconds: Math.round(l.seconds) }),
  }));
}
/** O que falta em uma aula, em uma frase, ou "". check: a conferência de texto do painel. */
export const lessonProblem = (l, check) => check(l.title, LESSON_LIMITS.title) || (l.type === "leitura" ? check(l.text ?? "", LESSON_LIMITS.text) : !l.file ? (l.type === "video" ? "Anexe o vídeo." : "Anexe o PDF.") : l.text ? check(l.text, LESSON_LIMITS.text) : "");
