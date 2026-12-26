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
import { useLive } from "@/lib/regras-agora";
import { companyText, fitHours, period, shown } from "@/lib/siteRules";
import { brl } from "@/lib/themes";
import { SITE } from "@/lib/siteTexts";
import styles from "./SiteCompany.module.css";

const { empresas: t, botoes } = SITE;

const ROLES = ["caixa", "reposicao", "estoque"];
const HOURS = 4;
const PEOPLE = 6;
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
  const rules = useLive(), roles = shown(rules, ROLES), hours = fitHours(rules, HOURS), latest = Math.max(6, Math.floor(24 - hours)), most = Math.min(PEOPLE, rules.SEATS_MAX);
  const [picked, setRole] = useState("caixa");
  const role = roles.find((r) => r.id === picked) ?? roles[0];
  const [from, setStart] = useState(14), start = Math.min(from, latest);
  const [crew, setPeople] = useState(4), people = Math.min(crew, most);
  const [step, setStep] = useState("editando");
  const [filled, setFilled] = useState(0);
  const card = useRef(null);
  const timers = useRef([]);
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);

  const pay = role.rate * hours * people; // sem a taxa nem o total: esta página também é lida por quem trabalha
  const full = step === "completa";
  const time = period(start, hours);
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
        <h2 className={styles.title}>{t.titulo}</h2>
        <p className={styles.text}>{companyText(rules)}</p>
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
            <div className={styles.roles}><Segmented label="Função" options={roles.map(({ id, name }) => ({ id, name }))} value={role.id} onChange={setRole} /></div>
          </div>
          <Stepper label="Horário" value={start} text={time} min={6} max={latest} onChange={setStart} less="Começar mais cedo" more="Começar mais tarde" />
          <Stepper label="Pessoas" value={people} text={String(people)} min={1} max={most} onChange={setPeople} less="Menos uma pessoa" more="Mais uma pessoa" />
        </fieldset>
        <dl className={styles.bill}>
          <div><dt>{people === 1 ? "A pessoa recebe" : "As pessoas recebem"}</dt><dd>{brl(pay)}</dd></div>
          <div><dt>Taxa</dt><dd>{t.taxa}</dd></div>
        </dl>
        <div className={styles.actions}>
          {full ? (
            <>
              <Button full href="/entrar?etapa=cadastro&tipo=empresa">{botoes.cadastrar}</Button>
              <button type="button" className={styles.link} onClick={again}>Publicar outra</button>
            </>
          ) : (
            <Button full doneLabel="Publicada" onClick={publish}
              status={step === "editando" ? "idle" : step === "enviando" ? "loading" : "done"}>Publicar missão</Button>
          )}
        </div>
        <p className={styles.note}>{t.nota}</p>
      </div>
    </section>
  );
}
