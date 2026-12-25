"use client";
/** Saldo posto direto pela equipe, e a correção de uma entrada errada. Nada é apagado: corrigir é outro lançamento. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Select from "@/components/atoms/Select/Select";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Search, { has } from "@/components/molecules/Search/Search";
import { Rows, Row } from "@/components/app/Page/Page";
import Decide from "@/components/equipe/Decide/Decide";
import { Cash, Done, Effect, Facts, Note, Text } from "@/components/equipe/Kit/Kit";
import { asMoney, cents, toMoney, when } from "@/lib/equipe/say";
import { brl } from "@/lib/themes";
import { addBalance, fixBalance } from "@/services/equipe/actions";

const FEW = 6;
const Private = ({ value, onChange }) => <Text label="Anotação da equipe, se quiser" hint="Só a equipe vê. A empresa não lê." rows={2} value={value} onChange={onChange} />;

export default function AddBalance({ v, company, unit: from, onClose }) {
  const [chosen, setChosen] = useState(company || null);
  const [query, setQuery] = useState("");
  const [unit, setUnit] = useState(from || company?.unidades[0]?.id || "");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(null);
  const [before, setBefore] = useState(null);
  const n = toMoney(text), e = chosen && v.empresa(chosen.id), u = e?.unidades.find((x) => x.id === unit);
  const saldo = before ?? u?.saldo ?? 0;
  const found = v.empresas.filter((x) => x.situacao === "ativa" && has(`${x.nome} ${x.cnpj}`, query)).slice(0, FEW);
  const pick = (x) => { setChosen(x); setUnit(x.unidades[0]?.id || ""); };
  return (
    <Sheet title={done ? "Saldo" : "Adicionar saldo"} onClose={onClose}>
      {(close) => done ? <Done title="Saldo adicionado" text={`${brl(done)} entraram no saldo de ${e.nome}, ${u?.nome}.`} onClose={close} /> : !e ? (
        <>
          <p>Para qual empresa?</p>
          <Search label="Buscar empresa ou CNPJ" value={query} onChange={setQuery} />
          <Rows>{found.map((x) => <Row key={x.id} title={x.nome} text={`Saldo de ${brl(x.saldo)}`}><button type="button" onClick={() => pick(x)}>Escolher<span className="sr-only">, {x.nome}</span></button></Row>)}</Rows>
          {!found.length && <Note>Nenhuma empresa ativa com esse nome.</Note>}
        </>
      ) : (
        <>
          <Facts items={[["Empresa", e.nome], ["Loja", e.unidades.length === 1 ? u?.nome : ""], ["Saldo de agora", brl(saldo)]]} />
          {!company && <Button variant="quiet" full onClick={() => setChosen(null)}>Trocar de empresa</Button>}
          {e.unidades.length > 1 && <Select label="Loja" options={e.unidades.map((x) => [x.id, `${x.nome}, ${brl(x.saldo)}`])} value={unit} onChange={setUnit} />}
          <Decide name="addBalance" options={[{ id: "por" }]} label="Motivo que a empresa vai ler" hint="Aparece no extrato dela. Exemplo: Pix recebido em 25/12." ready={() => n > 0} button={n > 0 ? `Adicionar ${brl(n)}` : "Adicionar saldo"}
            extra={(_, asked) => <><Cash label="Quanto chegou na sua conta" value={text} onChange={setText} error={asked && !(n > 0) && "Digite um valor, como 500,00."} /><Private value={note} onChange={setNote} /></>}
            effect={() => n > 0 && <Effect lines={[[`Saldo de ${u?.nome}`, brl(saldo), brl(cents(saldo + n))]]} />} run={async (_, why) => { setBefore(u.saldo); await addBalance(e, unit, n, why, note.trim()); }} onDone={() => setDone(n)} />
        </>
      )}
    </Sheet>
  );
}

/** move: a entrada errada. Se a loja já gastou, mostra quanto falta e só segue com o sim da pessoa. */
export function FixBalance({ v, company, move, onClose }) {
  const [text, setText] = useState(asMoney(move.valor));
  const [note, setNote] = useState("");
  const [short, setShort] = useState(null);
  const [sure, setSure] = useState(false);
  const [done, setDone] = useState(null);
  const [saldo] = useState(company.unidades.find((u) => u.id === move.unidade)?.saldo || 0);
  const n = toMoney(text), good = n > 0 && n <= move.valor, left = cents(saldo - (n || 0));
  const loja = v.unidade(company.id, move.unidade);
  const type = (t) => { setText(t); setShort(null); setSure(false); };
  const work = async (_, why) => {
    try { await fixBalance(company, move, n, why, note.trim(), sure); } catch (e) { if (e.code === "sem-fundo") setShort(e.falta); throw e; }
  };
  return (
    <Sheet title={done ? "Saldo" : "Corrigir entrada"} onClose={onClose}>
      {(close) => done ? <Done title="Saldo corrigido" text={`${brl(done)} saíram do saldo de ${company.nome}, ${loja}.`} onClose={close} /> : (
        <>
          <Facts items={[["Empresa", company.nome], ["Loja", loja], ["Entrou em", when(move.em)], ["Valor que entrou", brl(move.valor)], ["Motivo da entrada", move.texto]]} />
          <Note>A entrada continua no extrato. A correção aparece embaixo dela, com o seu motivo.</Note>
          <Decide name="fixBalance" options={[{ id: "corrigir" }]} label="Motivo que a empresa vai ler" hint="Aparece no extrato dela. Exemplo: o valor foi lançado duas vezes." ready={() => good && (short === null || sure)} button={good ? `Tirar ${brl(n)}` : "Corrigir"} onChange={() => {}}
            extra={(_, asked) => <><Cash label="Quanto tirar" value={text} onChange={type} error={asked && !good && `Digite até ${brl(move.valor)}.`} /><Private value={note} onChange={setNote} /></>}
            effect={() => good && <><Effect lines={[[`Saldo de ${loja}`, brl(saldo), brl(left)]]}>{left < 0 && <p>A loja já usou parte desse dinheiro. Ela fica devendo {brl(-left)} e só publica de novo depois de pagar.</p>}</Effect>{short !== null && <Checkbox checked={sure} onChange={setSure}>Entendi que faltam {brl(short)} e quero corrigir mesmo assim.</Checkbox>}</>} run={work} onDone={() => setDone(n)} />
        </>
      )}
    </Sheet>
  );
}
