"use client";
/** Uma conta: dados, saldo por loja com as entradas, desativar e reativar. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import { Row, Rows } from "@/components/app/Page/Page";
import Paged from "@/components/molecules/Paged/Paged";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Decide from "@/components/equipe/Decide/Decide";
import { Done, Effect, Facts, Note, Part } from "@/components/equipe/Kit/Kit";
import KeyChange from "./KeyChange";
import AddBalance, { FixBalance } from "@/components/equipe/Money/AddBalance";
import { ACCOUNT, blockedBy, maskKey, sinceText, when } from "@/lib/equipe/say";
import { brl } from "@/lib/themes";
import { blockShop, setAccount } from "@/services/equipe/actions";

const SAID = {
  off: (n) => ["Conta desativada", `${n} lê o motivo quando tentar entrar.`], on: (n) => ["Conta reativada", `${n} já pode usar o aplicativo.`],
  block: (n) => ["Empresa bloqueada", `${n} lê o motivo e não publica até você liberar.`], free: (n) => ["Empresa liberada", `${n} já pode publicar.`],
};
export default function Account({ v, shop, id, onClose }) {
  const c = shop ? v.empresa(id) : v.pessoa(id), active = c.situacao !== "desativada", blocked = c.situacao === "bloqueada";
  const [blocking, setBlocking] = useState(false);
  const [keying, setKeying] = useState(false);
  const [turning, setTurning] = useState(false);
  const [adding, setAdding] = useState("");
  const [fixing, setFixing] = useState(null);
  const [done, setDone] = useState("");
  const facts = shop
    ? [["Razão social", c.razao], ["CNPJ", c.cnpj], ["Responsável", c.responsavel], ["E-mail", c.email], ["Telefone", c.telefone], ["Cidade", c.cidade], ["Missões publicadas", c.missoes]]
    : [["CPF", c.cpf], ["E-mail", c.email], ["Celular", c.celular], ["Cidade", c.cidade], ["Nota", c.nota?.toLocaleString("pt-BR")], ["Missões feitas", c.feitas], ["Faltas", c.faltas], ["Chave Pix", maskKey(c.pix)], ["A receber", brl(c.receber || 0)]];
  const alert = !shop && v.filas.alertas.find((a) => a.conta === id), waiting = !shop && v.repasses.some((r) => r.pessoa === id && r.situacao === "enviando");
  const can = shop ? "Publicar missões" : "Reservar missões";
  const effect = () => <Effect lines={active ? [["Conta", "Ativa", "Desativada"], [can, "Não pode mais"], shop ? ["Saldo", `${brl(c.saldo)}, continua dela`] : ["A receber", `${brl(c.receber || 0)}, continua da pessoa`]] : [["Conta", "Desativada", "Ativa"], [can, "Volta a poder"]]} />;
  const move = (m) => <Row key={m.id} title={`${m.valor > 0 ? "+ " : "- "}${brl(Math.abs(m.valor))}`} text={`${v.unidade(c.id, m.unidade)}, ${when(m.em)}. ${m.texto}${m.nota ? `. Anotação da equipe: ${m.nota}` : ""}`}>{m.tipo === "recarga" && <button type="button" onClick={() => setFixing(m)}>Corrigir</button>}</Row>;
  return (
    <Sheet title={done ? "Conta" : c.nome} onClose={onClose}>
      {(close) => done ? <Done title={SAID[done](c.nome)[0]} text={SAID[done](c.nome)[1]} onClose={close} /> : (
        <>
          <Facts items={[["Situação", ACCOUNT[c.situacao]?.[1]], ["Bloqueio", blockedBy(c)], ["Motivo", c.motivo], ["Alerta", alert && `Suspeita aberta ${sinceText(alert.em, v.agora).toLowerCase()}`], ["Conta criada em", when(c.desde)], ...facts]} />
          {shop && <Part title="Saldo por loja"><Rows>{c.unidades.map((u) => <Row key={u.id} title={u.nome} text={brl(u.saldo)}>{active && <button type="button" onClick={() => setAdding(u.id)}>Adicionar<span className="sr-only"> saldo em {u.nome}</span></button>}</Row>)}</Rows></Part>}
          {!shop && !active && <Button full variant="secondary" onClick={() => setKeying(true)}>{c.pix ? "Trocar a chave Pix" : "Cadastrar a chave Pix"}</Button>}
          {shop && <Part title="Movimentos do saldo">{c.movimentos.length ? <Paged items={c.movimentos} size={5} label="Páginas de movimentos">{(part) => <Rows>{part.map(move)}</Rows>}</Paged> : <Note>Nenhum movimento ainda.</Note>}</Part>}
          {shop && active && blocked && c.origem !== "equipe" && <Note>Quando a empresa pagar, a conta volta sozinha. Se você bloquear também, só você libera.</Note>}
          {shop && active && !blocking && (!blocked || c.origem === "divida") && <Button full variant="quiet" onClick={() => setBlocking("block")}>Bloquear publicações</Button>}
          {shop && active && blocked && !blocking && <Button full variant="secondary" onClick={() => setBlocking("free")}>Liberar publicações</Button>}
          {blocking && <Decide key={blocking} name="account" options={[{ id: blocking }]} hint="A empresa vai ler." need={() => blocking === "block"} button={blocking === "block" ? "Bloquear" : "Liberar"}
            effect={() => <Effect lines={blocking === "block" ? [["Publicar missões", "Não pode mais"], ["Missões já publicadas", "Continuam"], ["Quem libera", "Só a equipe"]] : [["Publicar missões", "Volta a poder"]]} />} run={(_, why) => blockShop(c, blocking === "block", why)} onDone={setDone} />}
          {!turning ? <Button full variant={active ? "quiet" : "secondary"} onClick={() => setTurning(true)}>{active ? "Desativar a conta" : "Reativar a conta"}</Button>
            : <Decide name="account" options={[{ id: active ? "off" : "on" }]} hint={shop ? "A empresa vai ler." : "A pessoa vai ler."} need={() => active} effect={effect} button={active ? "Desativar" : "Reativar"} run={(_, why) => setAccount(shop ? "empresa" : "autonomo", c, !active, why)} onDone={setDone} />}
          {keying && <KeyChange c={c} waiting={waiting} onClose={() => setKeying(false)} />}
          {adding && <AddBalance v={v} company={c} unit={adding} onClose={() => setAdding("")} />}
          {fixing && <FixBalance v={v} company={c} move={fixing} onClose={() => setFixing(null)} />}
        </>
      )}
    </Sheet>
  );
}
