"use client";
/**
 * CNPJ, razão social e endereço da sede. O CNPJ vem primeiro: completo, a Receita preenche os outros dois, e dá para corrigir.
 * lacks: o que falta, por campo, quando a pessoa já tentou salvar.
 * short: no primeiro acesso, os outros só aparecem depois da consulta. value: os dados de agora; onChange recebe só o que mudou.
 */
import { useEffect, useRef, useState } from "react";
import { isCnpj, maskCnpj } from "@/lib/validate";
import { companyByCnpj } from "@/services/admin/receita";
import { Field } from "./Contacts";

const FULL = 14;
export default function CompanyFields({ value, short, lacks = {}, onChange }) {
  const [look, setLook] = useState({ status: "idle" }), now = useRef(null), turn = useRef(0);
  now.current = { value, onChange };
  useEffect(() => () => { turn.current = -1; }, []);
  const type = async (cnpj) => {
    onChange({ cnpj });
    const mine = ++turn.current;
    if (cnpj.length < FULL || !isCnpj(cnpj)) return setLook({ status: "idle" });
    const before = { razao: value.razao, endereco: value.endereco };
    setLook({ status: "busy" });
    const r = await companyByCnpj(cnpj);
    if (turn.current !== mine) return; // trocou o número ou saiu da tela
    // O que a pessoa escreveu durante a espera fica.
    const fill = Object.fromEntries(Object.entries(r.fill).filter(([k]) => now.current.value[k] === before[k]));
    if (Object.keys(fill).length) now.current.onChange(fill);
    setLook({ status: "done", ...r });
  };
  const { cnpj, razao, endereco } = value, bad = cnpj.length >= FULL && !isCnpj(cnpj) ? "Confira o CNPJ." : look.problem || lacks.cnpj, busy = look.status === "busy", done = look.status === "done";
  const hint = busy ? "Buscando na Receita..." : done && look.closed ? `Na Receita, esta empresa está ${look.closed}. Fale com o contador antes de abrir.` : done && look.found ? "Preenchemos com os dados da Receita. Confira abaixo." : done ? "A consulta não respondeu. Escreva os dados abaixo." : "Aparece nos termos e nos papéis.";
  return (
    <>
      <Field id="cnpj" icon="shield" name="CNPJ" value={cnpj} show={maskCnpj} keep={(v) => maskCnpj(v).replace(/[^A-Z0-9]/g, "")} state={busy ? "busy" : bad ? "error" : done && look.found ? "ok" : "idle"} error={bad} hint={hint} empty="Digite o número, e o resto se preenche sozinho." onChange={type} />
      {(!short || done || razao || endereco || lacks.razao || lacks.endereco) && <>
        <Field id="razao" icon="doc" name="Razão social" value={razao} hint="Igual à do CNPJ." empty="Preencha antes de começar: os termos precisam dela." onChange={(v) => onChange({ razao: v })} {...(lacks.razao && { state: "error", error: lacks.razao })} />
        <Field id="sede" icon="home" name="Endereço da sede" value={endereco} hint="Aparece nos termos. Confira o número e o complemento." empty="Preencha antes de começar: os termos precisam dele." onChange={(v) => onChange({ endereco: v })} {...(lacks.endereco && { state: "error", error: lacks.endereco })} />
      </>}
    </>
  );
}
