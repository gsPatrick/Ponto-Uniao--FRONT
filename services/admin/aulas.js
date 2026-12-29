/** Anexa o arquivo de uma aula. O vídeo vai em pedaços: se a internet cair, só o pedaço da vez é repetido. */
import { api, LIVE } from "@/lib/api";
import { rulesNow } from "@/services/rules";
import { sendTo } from "@/services/live/enviar";

const wait = (ms) => new Promise((r) => { setTimeout(r, ms); }), no = (message) => Object.assign(new Error(message), { code: "arquivo", status: 400 });
const TRIES = 4;
/** Duração, e se este navegador abre a imagem. O iPhone pode gravar em um formato que alguns celulares não mostram. */
export const readVideo = (file) => new Promise((done) => {
  const v = document.createElement("video"), src = URL.createObjectURL(file), end = (r) => { clearTimeout(late); URL.revokeObjectURL(src); done(r); }, late = setTimeout(() => end({ odd: true }), 8000);
  v.preload = "metadata"; v.muted = true; v.onloadedmetadata = () => end({ seconds: Number.isFinite(v.duration) ? Math.max(1, Math.round(v.duration)) : undefined, odd: !v.videoWidth }); v.onerror = () => end({ odd: true }); v.src = src;
});
const isVideo = async (f) => new TextDecoder("latin1").decode(await f.slice(4, 8).arrayBuffer()) === "ftyp";
const newer = async (f) => { const t = new TextDecoder("latin1"), look = async (a, b) => /hvc1|hev1/.test(t.decode(await f.slice(a, b).arrayBuffer())); return (await look(0, 2 ** 20)) || look(Math.max(0, f.size - 2 ** 21), f.size); };
async function sendParts(file, onStep, signal) {
  const area = "admin", place = await api("POST", "/equipe/cursos/videos", { tamanho: file.size }, { area });
  for (let i = 0; i < place.partes; i++) {
    const piece = file.slice(i * place.parteBytes, (i + 1) * place.parteBytes, "application/octet-stream");
    for (let t = 1; ; t++) {
      if (signal.aborted) throw no("Envio cancelado.");
      try { await api("PUT", `/equipe/cursos/videos/${place.id}/partes/${i}`, piece, { area }); break; } catch (e) { if (t >= TRIES || (e.status && e.status < 500 && e.status !== 429)) throw e; await wait(e.wait || 1000 * 2 ** t); }
    }
    onStep((i + 1) / place.partes);
  }
  await api("POST", `/equipe/cursos/videos/${place.id}/concluir`, {}, { area });
  return place.id;
}
/** kind: "video", "arquivo" ou "foto". Devolve o que a aula guarda, e odd quando o vídeo pode não abrir em todo celular. */
export async function sendLesson(kind, picked, { onStep, signal }) {
  const file = picked.file ?? picked;
  if (kind !== "video") { const id = LIVE ? (await sendTo("admin", ["POST", "/equipe/cursos/arquivos"], picked)).id : picked.src || URL.createObjectURL(file); return { file: id, name: file.name?.slice(-120) }; }
  const most = rulesNow().values.COURSE_VIDEO_MB;
  if (!(await isVideo(file))) throw no("Escolha um vídeo MP4 ou MOV. É o que o celular grava.");
  if (file.size > most * 2 ** 20) throw no(`O vídeo passa de ${most} MB. Envie um menor, ou aumente o limite em Sistema, Cursos.`);
  const { seconds, odd } = await readVideo(file), risky = odd || (await newer(file));
  if (LIVE) return { file: await sendParts(file, onStep, signal), name: file.name.slice(-120), seconds, odd: risky };
  for (let i = 1; i <= 8; i++) { await wait(120); onStep(i / 8); }
  return { file: URL.createObjectURL(file), name: file.name.slice(-120), seconds, odd: risky };
}
