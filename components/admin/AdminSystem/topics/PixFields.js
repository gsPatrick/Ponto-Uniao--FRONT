"use client";
/**
 * Para onde a empresa paga: o tipo da chave primeiro, e cada tipo com o próprio campo. Também em AdminStart.
 * firm: { razao, cnpj } da empresa, para não escrever de novo. lacks: o que falta, por campo, quando a pessoa já tentou salvar.
 */
import { useState } from "react";
import Select from "@/components/atoms/Select/Select";
import Chips from "@/components/molecules/Chips/Chips";
import TextField from "@/components/molecules/TextField/TextField";
import { BANKS, KEY_TYPE, KEY_TYPES, payProblem, typeOfKey } from "@/lib/admin/payTo";
import { maskCnpj } from "@/lib/validate";
import styles from "./PixFields.module.css";

const OTHER = "outro", OPTIONS = [["", "Escolha o banco"], ...BANKS.map((b) => [b, b]), [OTHER, "Outro banco"]];
export default function PixFields({ value, firm, lacks = {}, onChange }) {
  const [other, setOther] = useState(false), [typing, setTyping] = useState(false);
  const { chave = "", titular = "", banco = "" } = value, tipo = value.tipo || typeOfKey(chave), type = KEY_TYPE[tipo];
  const pick = (t) => {
    if (t === tipo) return;
    const mine = t === "cnpj" && firm?.cnpj;
    onChange({ tipo: t, chave: mine ? maskCnpj(firm.cnpj) : "", ...(mine && !titular.trim() && firm.razao && { titular: firm.razao }) });
  };
  const bad = lacks.chave || (!typing && payProblem({ tipo, chave })), open = other || (banco && !BANKS.includes(banco));
  const err = (k) => (lacks[k] ? { state: "error", error: lacks[k] } : {});
  return (
    <>
      <div className={styles.group} data-falta={lacks.tipo ? "" : undefined}>
        <strong>Tipo da chave</strong>
        <Chips label="Tipo da chave" options={KEY_TYPES} value={tipo} onChange={pick} />
        <p className={lacks.tipo ? styles.bad : styles.note} role={lacks.tipo ? "alert" : undefined}>{lacks.tipo || (type ? "Trocar o tipo limpa a chave." : "Escolha como a sua chave está cadastrada no banco.")}</p>
      </div>
      {type && <TextField key={tipo} label={type.label} autoComplete="off" {...type.input} value={chave} hint={type.hint ?? "Igual à cadastrada no seu banco."} state={bad ? "error" : type.ok(chave) ? "ok" : "idle"} error={bad || ""}
        onFocus={() => setTyping(true)} onBlur={() => setTyping(false)} onChange={(e) => onChange({ tipo, chave: (type.format ?? ((v) => v))(e.target.value) })} />}
      <TextField label="Nome de quem recebe" hint="Como aparece no banco. A empresa confere antes de pagar." value={titular} maxLength={120} autoComplete="off" onChange={(e) => onChange({ titular: e.target.value })} {...err("titular")} />
      <div className={styles.group} data-falta={lacks.banco && !open ? "" : undefined}>
        <strong>Banco</strong>
        <Select label="Banco" options={OPTIONS} value={open ? OTHER : banco} onChange={(v) => { setOther(v === OTHER); onChange({ banco: v === OTHER ? "" : v }); }} />
        {lacks.banco && !open && <p className={styles.bad} role="alert">{lacks.banco}</p>}
      </div>
      {open && <TextField label="Nome do banco" value={banco} maxLength={120} autoComplete="off" onChange={(e) => onChange({ banco: e.target.value })} {...(lacks.banco ? { state: "error", error: "Escreva o nome do banco." } : {})} />}
    </>
  );
}
