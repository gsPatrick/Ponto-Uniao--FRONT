"use client";
/** O que impede o próximo Pix de chegar: o banco devolveu o último, ou falta a chave. */
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { shortDate } from "@/lib/missions";
import { Money, mask } from "./parts";
import styles from "./Holds.module.css";

export default function PixAlert({ failed, pix, ready, next, onKey, onAdvance }) {
  if (!failed && (pix || !ready)) return null;
  // A chave de hoje já é outra: a pessoa resolveu, só falta o Pix sair.
  const fixed = failed && pix && mask(failed.chave || "") !== mask(pix);
  return (
    <section className={styles.card} aria-label="Problema com o Pix">
      <div className={styles.one}>
        <span className={styles.mark}><Icon name="wallet" size={26} /></span>
        {failed ? (
          <div>
            <h2>O Pix de <Money value={failed.total} /> não saiu</h2>
            <p>{failed.motivo || "O banco devolveu o valor."} {fixed ? "Você já trocou a chave." : `Ele ia para a chave ${mask(failed.chave || "")}.`}</p>
            <p>O valor não se perdeu: está no próximo Pix, em {shortDate(next)}.</p>
          </div>
        ) : (
          <div>
            <h2>Falta a sua chave Pix</h2>
            <p>Sem ela, os <Money value={ready} /> já confirmados ficam guardados aqui e não saem em {shortDate(next)}.</p>
          </div>
        )}
        {fixed ? ready > 0 && <Button variant="secondary" onClick={onAdvance}>Receber agora</Button> : <Button variant="secondary" onClick={onKey}>{pix ? "Trocar chave" : "Cadastrar chave"}</Button>}
      </div>
    </section>
  );
}
