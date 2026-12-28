"use client";
/**
 * WorkerLife: um texto curto por dia. A pessoa escolhe frase, versículo ou nada.
 * Começa em frase: versículo só para quem pedir.
 * Fica em settings.vida: { tipo: "frase" | "versiculo" | "nada", salvas: [ids] }.
 */
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { PageHead } from "@/components/app/Page/Page";
import Paged from "@/components/molecules/Paged/Paged";
import Segmented from "@/components/molecules/Segmented/Segmented";
import { Card } from "@/components/worker/WorkerEarnings/parts";
import useSettings from "@/hooks/useSettings";
import useTick from "@/components/worker/WorkerMission/useTick";
import { dayName, parse, today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { PHRASES, VERSES } from "./texts";
import styles from "./WorkerLife.module.css";

const KINDS = [{ id: "frase", name: "Frase" }, { id: "versiculo", name: "Versículo" }, { id: "nada", name: "Desligar" }];
const LISTS = { frase: PHRASES, versiculo: VERSES };
const DAY = 864e5;
const PAGE = 5;
const MOST = 300; // o mesmo limite da API
/** O mesmo dia mostra sempre o mesmo texto. O arredondamento cobre fuso e horário de verão. */
const ofDay = (list, day) => list[Math.round(parse(day).getTime() / DAY) % list.length];
const words = (t) => (t.ref ? `“${t.text}” ${t.ref}` : `“${t.text}”`);

async function share(t) {
  if (navigator.share) {
    try { await navigator.share({ text: words(t) }); } catch {} // a pessoa desistiu
    return;
  }
  try { await navigator.clipboard.writeText(words(t)); notify("Texto copiado."); } catch { notify("Não foi possível copiar."); }
}

export default function WorkerLife() {
  useTick(); // à meia-noite, o texto muda sozinho
  const [{ vida }, save] = useSettings();
  const { tipo = "frase", salvas = [] } = vida || {};
  const set = (change) => save("vida", { tipo, salvas, ...change });
  const now = LISTS[tipo] && ofDay(LISTS[tipo], today());
  const kept = salvas.map((id) => [...PHRASES, ...VERSES].find((t) => t.id === id)).filter(Boolean);
  const loved = now && salvas.includes(now.id);
  const keep = () => (salvas.length >= MOST ? notify("Você guardou o máximo. Tire alguma para guardar esta.") : set({ salvas: [now.id, ...salvas] }));
  const drop = (id) => set({ salvas: salvas.filter((x) => x !== id) });
  return (
    <>
      <PageHead title="Vida" back={{ href: "/autonomo/perfil", name: "Voltar ao Perfil" }} />
      <div data-guia="vida" className={styles.screen}>
        <section key={tipo} className={styles.hero} aria-live="polite">
          <svg viewBox="0 0 64 64" aria-hidden="true"><path d="M14 24v10a18 18 0 0 0 36 0V24" />{now && <circle cx="32" cy="18" r="9" />}</svg>
          {now ? (
            <div>
              <h2>{dayName(today())}</h2>
              <blockquote><p>{now.text}</p>{now.ref && <footer>{now.ref}</footer>}</blockquote>
              <div className={styles.act}>
                <button type="button" aria-pressed={!!loved} onClick={() => (loved ? drop(now.id) : keep())}><Icon name="heart" size={22} />{loved ? "Guardada" : "Guardar"}</button>
                <button type="button" onClick={() => share(now)}><Icon name="arrow" size={22} />Compartilhar</button>
              </div>
            </div>
          ) : (
            <div><h2>Desligado</h2><blockquote><p>Nenhum texto do dia para você.</p></blockquote><Button onClick={() => set({ tipo: "frase" })}>Voltar a mostrar</Button></div>
          )}
        </section>
        <div className={styles.cols}>
          <Card title="O que aparece aqui">
            <Segmented label="Texto do dia" options={KINDS} value={tipo} onChange={(v) => set({ tipo: v })} />
            <p>{tipo === "versiculo" ? "Um versículo por dia, da tradução de Almeida impressa em 1911, com a grafia de hoje." : tipo === "nada" ? "Nada aparece. As que você guardou continuam aqui." : "Uma frase curta por dia, escrita pela nossa equipe."}</p>
            <p className={styles.note}>Só você vê a sua escolha. Ela não vai para as lojas nem muda as suas missões.</p>
          </Card>
          <Card title="Guardadas">
            {kept.length ? (
              <Paged items={kept} size={PAGE} label="Páginas de textos guardados">{(part) => <ul className={styles.kept}>
                {part.map((t) => <li key={t.id}><p>{t.text}{t.ref && <span>{t.ref}</span>}</p>
                  <button type="button" aria-label={`Compartilhar: ${t.text}`} onClick={() => share(t)}><Icon name="arrow" size={20} /></button>
                  <button type="button" aria-label={`Tirar das guardadas: ${t.text}`} onClick={() => drop(t.id)}><Icon name="close" size={20} /></button></li>)}
              </ul>}</Paged>
            ) : <p>Gostou de alguma? Toque em Guardar e ela fica aqui para reler ou mandar para alguém.</p>}
          </Card>
        </div>
      </div>
    </>
  );
}
