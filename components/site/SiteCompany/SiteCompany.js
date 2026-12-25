"use client";
/**
 * SiteCompany: a empresa publica e vê a equipe se formar.
 *
 * Camadas:   fundo azul (0) · lugares e texto (1) · cartão claro (1)
 * Driver:    mudar pessoas cria ou tira um U; publicar solta os pontos
 * Estados:   editando → enviando → enchendo → completa
 * Mobile:    texto, lugares e cartão, para o resultado ficar acima do botão
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Segmented from "@/components/molecules/Segmented/Segmented";
import useReveal from "@/hooks/useReveal";
import { role as roleOf } from "@/lib/missions";
import { brl } from "@/lib/themes";
import styles from "./SiteCompany.module.css";

const ROLES = ["caixa", "reposicao", "estoque"];
const HOURS = 4;
const SEND = 1100;
const FIRST = 700;
const EACH = 620;

function Stepper({ label, value, text, min, max, onChange, less, more }) {
  return (
    <div className={styles.field}>
      <span className={styles.label}>{label}</span>
      <div className={styles.stepper}>
        <button type="button" aria-label={less} disabled={value <= min} onClick={() => onChange(value - 1)}><Icon name="minus" /></button>
        <output className={styles.value}><span key={text}>{text}</span></output>
        <button type="button" aria-label={more} disabled={value >= max} onClick={() => onChange(value + 1)}><Icon name="plus" /></button>
      </div>
    </div>
  );
}

export default function SiteCompany() {
  const [section, seen] = useReveal();
  const [role, setRole] = useState("caixa");
  const [start, setStart] = useState(14);
  const [people, setPeople] = useState(4);
  const [step, setStep] = useState("editando");
  const [filled, setFilled] = useState(0);
  const card = useRef(null);
  const timers = useRef([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  const pay = roleOf(role).rate * HOURS * people; // sem a taxa nem o total: esta página também é lida por quem trabalha
  const full = step === "completa";
  const time = `${start}h às ${start + HOURS}h`;
  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  // O botão some quando a equipe fecha; o foco do teclado fica no cartão.
  const keepFocus = () => { if (card.current?.contains(document.activeElement)) card.current.focus({ preventScroll: true }); };

  const publish = () => {
    clear();
    setStep("enviando");
    later(() => setStep("enchendo"), SEND);
    for (let i = 1; i <= people; i++) later(() => setFilled(i), SEND + FIRST + (i - 1) * EACH);
    later(() => { keepFocus(); setStep("completa"); }, SEND + FIRST + people * EACH);
  };
  const again = () => { clear(); keepFocus(); setFilled(0); setStep("editando"); };

  const status = full
    ? "Equipe completa."
    : step === "enchendo" ? `${filled} de ${people} confirmadas`
    : `${people} ${people === 1 ? "lugar" : "lugares"}, das ${time}`;

  return (
    <section ref={section} id="empresas" className={`${styles.section} ${seen ? "" : styles.wait}`}>
      <div className={styles.copy}>
        <h2 className={styles.title}>Publique a missão. Veja a equipe se formar.</h2>
        <p className={styles.text}>Você define a função, o horário e quantas pessoas precisa. Paga antes, com saldo, e vê o total antes de publicar.</p>
      </div>

      <div className={`${styles.result} ${full ? styles.full : ""}`}>
        <div className={styles.seats} aria-hidden="true">
          {Array.from({ length: people }, (_, i) => (
            <span key={i} className={styles.seat} style={{ "--i": i }}>
              <BrandMark key={String(i < filled)} state={i < filled ? "join" : "empty"} />
            </span>
          ))}
        </div>
        <p className={styles.status} aria-live="polite">{status}</p>
      </div>

      <div ref={card} tabIndex={-1} data-theme="encontro" className={styles.card} role="group" aria-label="Exemplo de publicação">
        <fieldset className={styles.fields} disabled={step !== "editando"}>
          <div className={styles.field}>
            <span className={styles.label}>Função</span>
            <div className={styles.roles}><Segmented label="Função" options={ROLES.map((id) => ({ id, name: roleOf(id).name }))} value={role} onChange={setRole} /></div>
          </div>
          <Stepper label="Horário" value={start} text={time} min={6} max={20} onChange={setStart} less="Começar mais cedo" more="Começar mais tarde" />
          <Stepper label="Pessoas" value={people} text={String(people)} min={1} max={6} onChange={setPeople} less="Menos uma pessoa" more="Mais uma pessoa" />
        </fieldset>
        <dl className={styles.bill}>
          <div><dt>{people === 1 ? "A pessoa recebe" : "As pessoas recebem"}</dt><dd>{brl(pay)}</dd></div>
          <div><dt>Taxa</dt><dd>Você vê antes de publicar</dd></div>
        </dl>
        <div className={styles.actions}>
          {full ? (
            <>
              <Button full href="/entrar?etapa=cadastro&tipo=empresa">Cadastrar minha empresa</Button>
              <button type="button" className={styles.link} onClick={again}>Publicar outra</button>
            </>
          ) : (
            <Button full doneLabel="Publicada" onClick={publish}
              status={step === "editando" ? "idle" : step === "enviando" ? "loading" : "done"}>Publicar missão</Button>
          )}
        </div>
        <p className={styles.note}>Simulação, com valores de exemplo. Na prática, o tempo depende de quem está disponível.</p>
      </div>
    </section>
  );
}
