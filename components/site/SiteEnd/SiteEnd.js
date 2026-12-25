"use client";
/**
 * SiteEnd: a escolha final, com o mesmo gesto da tela de acesso.
 *
 * Driver:    apontar ou focar abre o lado de 50 para 60; clicar abre em 100
 * Resposta:  o ponto se aproxima do U ao apontar e encaixa ao clicar
 * Saída:     SiteLeave cobre a tela com a cor do lado e abre o cadastro
 * Mobile:    um lado sobre o outro; o toque abre na vertical
 */
import { useEffect, useState } from "react";
import Icon from "@/components/atoms/Icon/Icon";
import useReveal from "@/hooks/useReveal";
import styles from "./SiteEnd.module.css";

const SIDES = [
  { id: "trabalhar", title: "Quero trabalhar", text: "Crie a conta e veja as missões perto de você.", href: "/entrar?etapa=cadastro", color: "azul" },
  { id: "empresa", title: "Sou empresa", text: "Cadastre a loja e publique a primeira missão.", href: "/entrar?etapa=cadastro&tipo=empresa", color: "laranja" },
];

export default function SiteEnd() {
  const [section, seen] = useReveal();
  const [chosen, setChosen] = useState(null);

  useEffect(() => {
    // Voltar do cadastro pelo navegador encontra os dois lados fechados de novo.
    const reset = () => setChosen(null);
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  // Só a parte visual; quem cobre a tela e troca de página é o SiteLeave.
  const choose = (e, side) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) setChosen(side.id); };

  return (
    <section ref={section} id="comecar" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <h2 className={styles.heading}>Qual é o seu lugar?</h2>
      <div className={styles.gate}>
        {SIDES.map((s) => (
          <a key={s.id} href={s.href} data-cor={s.color} onClick={(e) => choose(e, s)}
            className={`${styles.side} ${styles[s.id]} ${chosen === s.id ? styles.chosen : ""} ${chosen && chosen !== s.id ? styles.closed : ""}`}>
            <svg viewBox="4 -8 56 68" className={styles.mark} aria-hidden="true">
              <path className={styles.cup} d="M14 24v10a18 18 0 0 0 36 0V24" />
              <circle className={styles.dot} cx="32" cy="18" r="9" />
            </svg>
            <span className={styles.copy}>
              <span className={styles.title}>{s.title}<Icon name="arrow" size={36} /></span>
              <span className={styles.text}>{s.text}</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
