"use client";
/**
 * Simulate: todos os atalhos da demonstração em uma folha.
 *
 * starts: de onde a conta começa: [{ id, name, text, run }]
 * cases:  situações que ligam e desligam: [{ id, name, text, on, set, href, off }]
 *         `off` explica por que não dá para ligar agora; sem `set`, `run` só acontece uma vez
 *
 * problems: só estes problemas; sem ele, todos. hint: como ver cada um
 *
 * Problemas: um de cada vez, até desligar ou fechar a aba.
 */
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Switch from "@/components/atoms/Switch/Switch";
import Sheet from "@/components/molecules/Sheet/Sheet";
import useTrouble from "@/hooks/useTrouble";
import { notify } from "@/lib/notify";
import { setTrouble, TROUBLES } from "@/services/trouble";
import styles from "./Simulate.module.css";

export default function Simulate({ starts, cases = [], problems, hint = "Ligue um, feche e use a área: reserve, publique, pague.", onReset, onClose }) {
  const trouble = useTrouble();
  return (
    <Sheet title="Simular" onClose={onClose}>
      <p>Veja a área em outras situações. Vale só neste aparelho.</p>
      {cases.length > 0 && <section className={styles.group}>
        <h3>Situações</h3>
        <ul>
          {cases.map((c) => (
            <li key={c.id}>
              {c.set ? <Switch checked={c.on} onChange={(on) => (on && c.off ? notify(c.off) : c.set(on))} label={<span className={styles.text}><strong>{c.name}</strong>{c.text}</span>} />
                : <div className={styles.once}><span className={styles.text}><strong>{c.name}</strong>{c.text}</span>{!c.on && <button type="button" onClick={c.run}>Simular<span className="sr-only">, {c.name}</span></button>}</div>}
              {c.on && c.href && <Link href={c.href} className={styles.see}>Ver na tela<span className="sr-only">, {c.name}</span><Icon name="arrow" size={18} /></Link>}
            </li>
          ))}
        </ul>
      </section>}
      <section className={styles.group}>
        <h3>Problemas</h3>
        <p className={styles.hint}>{hint}</p>
        <ul>
          {TROUBLES.filter((t) => !problems || problems.includes(t.id)).map((t) => <li key={t.id}><Switch checked={trouble === t.id} onChange={(on) => setTrouble(on ? t.id : "")} label={<span className={styles.text}><strong>{t.name}</strong>{t.text}</span>} /></li>)}
        </ul>
      </section>
      <section className={styles.group}>
        <h3>Começar como</h3>
        <ul>
          {starts.map((s) => (
            <li key={s.id}><button type="button" className={styles.start} onClick={s.run}><span className={styles.text}><strong>{s.name}</strong>{s.text}</span><Icon name="next" /></button></li>
          ))}
        </ul>
      </section>
      <Button full variant="quiet" onClick={onReset}>Recomeçar e desfazer tudo</Button>
    </Sheet>
  );
}
