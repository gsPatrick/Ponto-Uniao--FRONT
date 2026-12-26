"use client";
/** Endereço, campo por campo, como no cadastro. O CEP preenche rua, bairro, cidade e estado; a pessoa completa o número. */
import { useEffect, useRef, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import useAction from "@/hooks/useAction";
import useCheck from "@/hooks/useCheck";
import { PARTS, lineOf, partsOf } from "@/lib/address";
import { notify } from "@/lib/notify";
import { isCep, isUf, maskCep } from "@/lib/validate";
import { act } from "@/services/act";
import { findCep } from "@/services/onboarding";
import { saveProfile } from "@/services/profile";
import styles from "./Sheets.module.css";

// Os mesmos limites e textos do cadastro e da API.
const FIELDS = {
  rua: { label: "Rua", maxLength: 120, autoComplete: "address-line1", error: "Escreva o nome da rua." },
  numero: { label: "Número", maxLength: 12, autoComplete: "off", error: "Sem número? Escreva SN." },
  complemento: { label: "Complemento", maxLength: 60, autoComplete: "address-line2", hint: "Opcional" },
  bairro: { label: "Bairro", maxLength: 80, autoComplete: "address-level3", error: "Escreva o bairro." },
  cidade: { label: "Cidade", maxLength: 80, autoComplete: "address-level2", error: "Escreva a cidade." },
  uf: { label: "Estado", maxLength: 2, autoComplete: "address-level1", placeholder: "SP", error: "Use a sigla." },
};
const good = (k, v) => (k === "complemento" ? true : k === "uf" ? isUf(v) : !!v.trim());

/** Sem o CEP, a distância das missões some: endereço novo sempre leva o CEP dele. */
export default function AddressSheet({ settings, onClose }) {
  const first = useRef(partsOf(settings)).current;
  const [cep, setCep] = useState(settings.cep || "");
  const [d, setD] = useState(first);
  const [tried, setTried] = useState(false);
  const form = useRef(null), typed = useRef(false);
  const { run, status, problem } = useAction();
  const moved = cep !== (settings.cep || "");
  const look = useCheck(cep, isCep(cep) && (moved || !first.uf), findCep);
  const found = look.status === "ok" && look.data;
  useEffect(() => {
    if (!found) return;
    const { rua, bairro, cidade, uf } = found;
    // Mesmo CEP: só completa o que faltava. CEP novo é outro lugar, e o número antigo não vale mais.
    setD((x) => (moved ? { rua, bairro, cidade, uf, numero: x.numero === first.numero ? "" : x.numero, complemento: x.complemento === first.complemento ? "" : x.complemento }
      : { ...x, rua: x.rua || rua, bairro: x.bairro || bairro, cidade, uf }));
    if (typed.current) { typed.current = false; form.current?.elements[rua ? "numero" : "rua"]?.focus(); }
  }, [found, moved, first]);
  const okCep = isCep(cep) && !["busy", "error"].includes(look.status);
  const same = !moved && PARTS.every((k) => d[k].trim() === first[k]);
  const type = (v) => {
    const next = maskCep(v);
    typed.current = true;
    setCep(next);
    if (next === settings.cep) setD(first);
  };
  const send = async (close) => {
    setTried(true);
    const wrong = !okCep ? "cep" : PARTS.find((k) => !good(k, d[k]));
    if (wrong) return form.current?.elements[wrong]?.focus();
    if (same) return close();
    const enderecoPartes = Object.fromEntries(PARTS.map((k) => [k, d[k].trim()]));
    if (!(await run(() => act("saveProfile", saveProfile, { cep, enderecoPartes, endereco: lineOf(enderecoPartes) })))) return;
    notify("Endereço salvo.");
    close();
  };
  const field = (k) => {
    const { error, ...rest } = FIELDS[k];
    return (
      <TextField tight name={k} value={d[k]} {...rest} error={error} state={tried && !good(k, d[k]) ? "error" : "idle"} readOnly={!!found && (k === "cidade" || k === "uf")}
        onChange={(e) => { const v = e.target.value; setD((x) => ({ ...x, [k]: k === "uf" ? v.replace(/[^a-z]/gi, "").toUpperCase() : v })); }} />
    );
  };
  return (
    <Sheet title="Endereço" onClose={onClose}>
      {(close) => (
        <form ref={form} className={styles.form} noValidate onSubmit={(e) => { e.preventDefault(); send(close); }}>
          <TextField label="CEP" name="cep" value={cep} maxLength={9} inputMode="numeric" autoComplete="postal-code" placeholder="00000-000" onChange={(e) => type(e.target.value)}
            hint={look.status === "busy" ? "Buscando endereço..." : look.status === "ok" && !look.data ? "A busca está fora do ar. Preencha abaixo." : "É ele que diz a distância até as missões."}
            state={look.status === "error" ? "error" : look.status === "busy" ? "busy" : tried && !okCep ? "error" : isCep(cep) ? "ok" : "idle"} error={look.error || "O CEP tem 8 números."} />
          {field("rua")}
          <div className={styles.pair}>{field("numero")}{field("complemento")}</div>
          {field("bairro")}
          <div className={`${styles.pair} ${styles.city}`}>{field("cidade")}{field("uf")}</div>
          <p className={styles.note}>As lojas não veem o seu endereço.</p>
          <Problem problem={problem} onRetry={() => send(close)} />
          <Button full type="submit" status={status}>Salvar</Button>
        </form>
      )}
    </Sheet>
  );
}
