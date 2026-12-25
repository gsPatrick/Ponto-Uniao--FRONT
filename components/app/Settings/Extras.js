"use client";
/** Tópicos com desenho próprio: exemplos dos avisos e resumo dos textos legais. */
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import { PushCard } from "@/components/app/Push/Push";
import Switch from "@/components/atoms/Switch/Switch";
import useSettings from "@/hooks/useSettings";
import contaPropria from "@/lib/legal/contaPropria";
import { legalFor } from "@/lib/legal/meta";
import privacidade from "@/lib/legal/privacidade";
import termos from "@/lib/legal/termos";
import { useShell } from "@/components/app/AppShell/AppShell";
import styles from "./Extras.module.css";

const NOTICES = [
  { id: "perto", name: "Missões perto de você", text: "Quando abrir uma missão na sua região.", sample: "Operador de caixa a 1,1 km de você. Amanhã, 14h às 18h." },
  { id: "lembrete", name: "Lembrete da missão", text: "Para confirmar presença e não perder a hora.", sample: "Sua missão começa em 3 horas. Confirme que você vai." },
  { id: "pagamentos", name: "Pagamentos", text: "Horas confirmadas, antecipação paga e Pix enviado.", sample: "A loja confirmou suas horas. O valor entra no próximo Pix." },
  { id: "novidades", name: "Novidades", text: "Mudanças e recursos novos do Ponto União.", sample: "Agora você escolhe como o menu funciona." },
];
/** Um cartão por tipo de aviso, com um exemplo da mensagem. */
export function NoticeTiles({ list }) {
  const [settings, save] = useSettings();
  return (
    <>
    <PushCard />
    <ul className={`${styles.tiles} ${styles.four}`}>
      {list.map((n) => (
        <li key={n.id} className={styles.tile}>
          <Switch checked={settings[n.id]} onChange={(on) => save(n.id, on)} label={<><strong>{n.name}</strong>{n.text}</>} />
          <p className={`${styles.sample} ${settings[n.id] ? "" : styles.off}`}>
            <BrandMark key={String(settings[n.id])} state={settings[n.id] ? "join" : "empty"} /><span><span className="sr-only">Exemplo: </span>{n.sample}</span>
          </p>
        </li>
      ))}
    </ul>
    </>
  );
}

export const Notices = () => <NoticeTiles list={NOTICES} />;

const DOCS = { "/termos": termos, "/privacidade": privacidade, "/conta-propria": contaPropria };
export function Legal() {
  const links = legalFor(useShell().area);
  return (
  <ul className={`${styles.tiles} ${links.length === 2 ? styles.two : ""}`}>
    {links.map((l) => (
      <li key={l.href} className={styles.tile}>
        <span><strong>{l.name}</strong></span>
        <ul className={styles.points}>{DOCS[l.href].summary.map((s) => <li key={s}>{s}</li>)}</ul>
        <a href={l.href} target="_blank" rel="noopener">Ler tudo<span className="sr-only">, {l.name} (abre em outra aba)</span></a>
      </li>
    ))}
  </ul>
  );
}
