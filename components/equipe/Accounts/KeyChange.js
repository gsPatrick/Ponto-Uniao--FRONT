"use client";
/**
 * Trocar a chave Pix de uma conta desativada, a pedido pelo suporte. É por aqui que alguém tentaria desviar dinheiro:
 * pede como a identidade foi conferida e a senha de quem está no painel, e avisa a pessoa.
 */
import { useState } from "react";
import Chips from "@/components/molecules/Chips/Chips";
import PasswordField from "@/components/molecules/PasswordField/PasswordField";
import Sheet from "@/components/molecules/Sheet/Sheet";
import TextField from "@/components/molecules/TextField/TextField";
import Decide from "@/components/equipe/Decide/Decide";
import { Done, Effect, Facts, Note } from "@/components/equipe/Kit/Kit";
import { KEY_FIELD, KEY_TYPES } from "@/lib/equipe/pixKey";
import { maskKey } from "@/lib/equipe/say";
import { changeKey } from "@/services/equipe/actions";

export default function KeyChange({ c, waiting, onClose }) {
  const [tipo, setTipo] = useState("email");
  const [chave, setChave] = useState("");
  const [senha, setSenha] = useState("");
  const [done, setDone] = useState(false);
  const [old] = useState(maskKey(c.pix));
  const { ok, format, error, ...field } = KEY_FIELD[tipo], right = ok(chave);
  return (
    <Sheet title={done ? "Chave Pix" : "Trocar chave Pix"} onClose={onClose}>
      {(close) => done ? <Done title="Chave trocada" text={`Avisamos ${c.nome} por e-mail e no aplicativo.`} onClose={close} /> : (
        <>
          <Facts items={[["Pessoa", c.nome], ["CPF", c.cpf], ["E-mail", c.email], ["Chave de hoje", old]]} />
          <Note>Só troque se a pessoa pediu pelo suporte e você já conferiu que é ela.</Note>
          <Decide name="changeKey" options={[{ id: "trocar" }]} label="Como você conferiu a identidade" hint="Fica no registro, só para a equipe. Exemplo: chamada de vídeo com o documento na mão." button="Trocar a chave" ready={() => right && !!senha}
            extra={(_, asked) => (
              <>
                <Chips label="Tipo de chave" options={KEY_TYPES} value={tipo} onChange={(t) => { setTipo(t); setChave(""); }} />
                <TextField key={tipo} tight {...field} autoComplete="off" autoCapitalize="none" value={chave} onChange={(e) => setChave(format(e.target.value))} state={asked && !right ? "error" : right ? "ok" : "idle"} error={error} />
                <PasswordField label="Sua senha" hint="A senha que você usa no painel." autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} state={asked && !senha ? "error" : "idle"} error="Digite a sua senha." />
              </>
            )}
            effect={() => right && <Effect lines={[["Chave Pix", old, chave.trim()], ["Pix esperando você", waiting ? "Vão para a chave nova" : "Nenhum"], ["Pix já feitos", "Não mudam"], ["A pessoa", "Recebe e-mail e aviso"]]} />}
            run={(_, why) => changeKey(c, { tipo, chave: chave.trim() }, why, senha)} onDone={() => setDone(true)} />
        </>
      )}
    </Sheet>
  );
}
