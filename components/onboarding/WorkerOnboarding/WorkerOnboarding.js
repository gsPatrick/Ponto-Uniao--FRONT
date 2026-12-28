"use client";
/** O cadastro de quem quer trabalhar: o que muda na casca comum. */
import { PARTS, lineOf } from "@/lib/address";
import { startEmpty } from "@/services/missions";
import { workerDraft } from "@/services/onboarding";
import { saveSettings } from "@/services/settings";
import { kit, pixOf, STEPS } from "../Onboarding/fields";
import Onboarding from "../Onboarding/Onboarding";
import { Endereco } from "../Onboarding/parts";
import { Dados, Documento, Recebimento, Revisao, Selfie, Trabalho } from "../Onboarding/Steps";

const flow = {
  store: workerDraft, steps: STEPS, kit, path: "/cadastro", start: "/entrar?etapa=cadastro", area: "/autonomo",
  forms: { dados: Dados, endereco: Endereco, documento: Documento, selfie: Selfie, trabalho: Trabalho, recebimento: Recebimento, revisao: Revisao },
  titles: { selfie: "Agora, uma selfie", trabalho: "Como você quer trabalhar" },
  face: (files) => files.selfie?.src,
  review: {
    checks: [["E-mail", true], ["Dados enviados", true], ["Documento"], ["Selfie"]],
    fixes: "selfie", fixTitle: "Falta só uma foto", fixLabel: "Enviar foto", fixAsk: "Pedir outra selfie",
    fixText: "A selfie ficou escura e não deu para comparar com o documento. O resto está certo, não precisa refazer.",
    files: {
      selfie: { photo: true, round: true, camera: "user", label: "Outra selfie", hint: "De frente para uma janela costuma dar certo." },
      frente: { photo: true, label: "Outra foto da frente", hint: "O lado com a sua foto." },
      verso: { photo: true, flip: true, label: "Outra foto do verso", hint: "O lado com os números." },
    },
    many: { verso: "O verso ficou cortado.", dados: "O nome não é igual ao do documento." }, // exemplo da demonstração
    refused: "O nome do documento está diferente do nome do cadastro.",
    redo: "Corrija os dados ou troque a foto e envie de novo.",
  },
  welcome: (d) => `Cadastro aprovado, ${d.nome.split(" ")[0]}. Agora você já pode reservar missões.`,
  demo: "Demonstração: sua conta começa sem histórico, e as missões são de exemplo.",
  /** O que a pessoa preencheu vira a conta dela. */
  finish: (d) => {
    saveSettings({
      guia: "dados",
      apelido: d.nome, telefone: d.celular, email: d.email, cep: d.cep, endereco: lineOf(d), enderecoPartes: Object.fromEntries(PARTS.map((k) => [k, d[k] || ""])),
      contatoNome: d.contatoNome, contatoTelefone: d.contatoTelefone, pix: pixOf(d),
      funcoes: d.funcoes, distancia: d.distancia, dias: d.dias, transporte: d.transporte, experiencias: d.experiencias,
    });
    startEmpty(d.nome);
  },
};
/** Dentro do aplicativo, o cadastro mora no caminho dele. */
const inside = { ...flow, app: "autonomo", path: "/autonomo/cadastro", start: "/autonomo/entrar?etapa=cadastro" };
export default function WorkerOnboarding({ app }) { return <Onboarding flow={app ? inside : flow} />; }
