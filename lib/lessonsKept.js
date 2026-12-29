/** Demonstração: até onde a pessoa foi em cada curso, neste aparelho. */
const KEY = "ponto-aulas";
export const kept = () => { try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { return {}; } };
export const keepLesson = (course, lesson) => { const all = kept(); try { localStorage.setItem(KEY, JSON.stringify({ ...all, [course]: [...new Set([...(all[course] ?? []), lesson])] })); } catch { /* sem espaço: vale até fechar */ } };
