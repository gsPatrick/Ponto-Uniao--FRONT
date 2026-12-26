"use client";
/** O ponto da Comunidade: o U com o ponto da marca no lugar do coração. Um por pessoa; tocar de novo tira. Não muda a Pontuação de 0 a 100. */
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import { pointsText } from "@/lib/community";
import styles from "./Point.module.css";

/** A mesma marca duas vezes, uma sobre a outra: a de cima esvazia o U e deixa só o contorno. Dado o ponto, as duas se juntam e ele fica cheio. */
const Mark = () => <span className={styles.mark}><BrandMark /><BrandMark /></span>;
/** give ausente: é da própria pessoa, ou ela só pode ler. Aí fica só o número, e zero não aparece. */
export default function Point({ item: p, give }) {
  const { pontos: n, meuPonto: mine, autor } = p;
  if (!give) return n > 0 ? <p className={styles.text}><BrandMark />{pointsText(n)}</p> : null;
  return (
    <button type="button" className={`${styles.point} ${mine ? styles.in : styles.out}`} aria-pressed={mine} aria-label={`Dar um ponto para ${autor.nome}${n ? `. ${pointsText(n)}` : ""}`} onClick={give}>
      <Mark /><span>{n ? pointsText(n) : "Dar um ponto"}</span>
    </button>
  );
}
/** A soma da pessoa, junto do nome. Quem esconde vem com null. */
export const Total = ({ n }) => (n > 0 ? <span className={styles.total}><BrandMark />{n.toLocaleString("pt-BR")}<span className="sr-only">{n === 1 ? " ponto" : " pontos"} da Comunidade</span></span> : null);
