"use client";
/** O cadastro da empresa: o que muda na casca comum. */
import { today } from "@/lib/missions";
import { BILLING } from "@/lib/rules";
import { emptyCompany } from "@/services/missions";
import { companyDraft } from "@/services/onboarding";
import { companyStore } from "@/services/settings";
import Onboarding from "../Onboarding/Onboarding";
import { kit, STEPS } from "./fields";
import { Cobranca, Documentos, Empresa, Equipe, Responsavel, Revisao, Unidade } from "./Steps";

const flow = {
  store: companyDraft, steps: STEPS, kit, path: "/cadastro/empresa", start: "/entrar?etapa=cadastro&tipo=empresa", area: "/empresa",
  forms: { empresa: Empresa, responsavel: Responsavel, documentos: Documentos, unidade: Unidade, equipe: Equipe, cobranca: Cobranca, revisao: Revisao },
  titles: { empresa: "Sobre a empresa", responsavel: "Quem responde por ela", unidade: "Sua primeira unidade", equipe: "Quem mais vai usar", get cobranca() { return BILLING ? "Como você quer pagar" : "Como funciona o pagamento"; } },
  phrases: { aprovado: "Agora é chamar a equipe." },
  review: {
    checks: [["CNPJ na Receita", true], ["Dados enviados", true], ["Contrato social"], ["Responsável"]],
    fixes: "contrato", fixTitle: "Falta só um documento", fixLabel: "Enviar documento", fixAsk: "Pedir outro contrato",
    fixText: "O contrato social ficou cortado e não deu para ler os sócios. O resto está certo, não precisa refazer.",
    files: {
      contrato: { label: "Outro contrato social", hint: "Todas as páginas, em PDF ou foto." },
      procuracao: { label: "Procuração", hint: "Em nome de quem responde pela empresa." },
      frente: { photo: true, label: "Outra foto da frente", hint: "O lado com a foto." },
      verso: { photo: true, flip: true, label: "Outra foto do verso", hint: "O lado com os números." },
    },
    many: { contrato: "Faltou a página com os sócios.", responsavel: "O nome não aparece entre os sócios." }, // exemplo da demonstração
    refused: "O nome de quem responde não aparece entre os sócios no contrato social.",
    redo: "Corrija o responsável, ou marque “Tenho procuração” e envie o documento.",
  },
  welcome: (d) => `${d.nome} está aprovada. Agora você já pode publicar missões.`,
  demo: "Demonstração: a conta começa vazia, e ninguém analisou os documentos de verdade.",
  /** O que foi preenchido vira a conta. Do CPF e dos arquivos, nada fica guardado. */
  finish: (d) => {
    const unidade = d.unidade.trim();
    companyStore.save({
      ...companyStore.defaults,
      nome: d.nome.trim(), razao: d.razao, cnpj: d.cnpj, telefone: d.telefone, email: d.email, segmento: d.segmento,
      unidades: [{ id: unidade, nome: unidade, cep: d.cep, endereco: `${d.rua}, ${d.numero}${d.complemento ? `, ${d.complemento}` : ""}, ${d.bairro}, ${d.cidade}, ${d.uf}`, chegada: d.chegada.trim() }],
      gestores: [{ id: "g0", nome: d.respNome.trim(), email: d.email, papel: "dono", unidade: "" }, ...d.gestores],
      emailFatura: kit.valueOf("emailFatura", d).trim(), modo: BILLING ? "fatura" : "saldo", pagamento: BILLING ? d.pagamento : "pix", limite: d.limite, pedido: d.pedido.trim(),
      desde: today(), procuracao: d.vinculo === "procurador",
    });
    emptyCompany(d.nome.trim());
  },
};
/** Dentro do aplicativo, o cadastro mora no caminho dele. */
const inside = { ...flow, app: "empresa", path: "/empresa/cadastro", start: "/empresa/entrar?etapa=cadastro" };
export default function CompanyOnboarding({ app }) { return <Onboarding flow={app ? inside : flow} />; }
