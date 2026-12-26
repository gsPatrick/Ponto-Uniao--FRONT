"use client";
/** O que impede o próximo Pix de chegar: o banco devolveu o último, ou falta a chave. */
import Link from "next/link";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { sentence, shortDate } from "@/lib/missions";
import { Money, mask } from "./parts";
import styles from "./Holds.module.css";

/** Conta desativada: por que os botões sumiram, e com quem falar. */
export function OffCard({ advance }) {
  return (
    <section className={`${styles.card} ${styles.off}`} aria-label="Conta desativada">
      <div className={styles.one}>
        <span className={styles.mark}><Icon name="lock" size={26} /></span>
        <div>
          <h2>O que você ganhou continua seu</h2>
          <p>Com a conta desativada, não dá para {advance && "antecipar, "}contestar nem anotar gastos. A chave Pix só muda pelo suporte, depois de confirmar que é você.</p>
        </div>
        <Button as={Link} variant="secondary" href="/autonomo">Falar com o suporte</Button>
      </div>
    </section>
  );
}

export default function PixAlert({ off, failed, pix, ready, next, onKey, onAdvance }) {
  if (!failed && (pix || !ready)) return null;
  // A chave de hoje já é outra: a pessoa resolveu, só falta o Pix sair.
  const fixed = failed && pix && mask(failed.chave || "") !== mask(pix);
  return (
    <section className={styles.card} aria-label="Problema com o Pix">
      <div className={styles.one}>
        <span className={styles.mark}><Icon name="wallet" size={26} /></span>
        {failed ? (
          <div>
            <h2>O Pix de <Money value={failed.total} /> foi devolvido</h2>
            <p>{sentence(failed.motivo) || "O banco devolveu o valor."} {fixed ? "Você já trocou a chave." : `Confira a chave: ele ia para ${mask(failed.chave || "")}.`}</p>
            <p>O valor não se perdeu: está no próximo Pix, em {shortDate(next)}.</p>
          </div>
        ) : (
          <div>
            <h2>Falta a sua chave Pix</h2>
            <p>Sem ela, os <Money value={ready} /> já confirmados ficam guardados aqui e não saem em {shortDate(next)}.</p>
          </div>
        )}
        {!off && (fixed ? ready > 0 && onAdvance && <Button variant="secondary" onClick={onAdvance}>Receber agora</Button> : <Button variant="secondary" onClick={onKey}>{pix ? "Trocar chave" : "Cadastrar chave"}</Button>)}
      </div>
    </section>
  );
}
