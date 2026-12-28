"use client";
/** O cadastro da empresa: o que muda na casca comum. */
import { neededPapers, sentDocs } from "@/lib/docs";
import { today } from "@/lib/missions";
import { BILLING } from "@/lib/rules";
import { emptyCompany } from "@/services/missions";
import { companyDraft } from "@/services/onboarding";
import { companyStore } from "@/services/settings";
import Onboarding from "../Onboarding/Onboarding";
import { kit, STEPS } from "./fields";
import { Cobranca, Documentos, Empresa, Equipe, Responsavel, Revisao, Unidade } from "./Steps";

/** Demonstração: o pedido de exemplo é do contrato. Com ele desligado no painel, é da foto do documento. */
const withPaper = (yes, no) => (neededPapers("empresa", companyDraft.get() || {}).includes("contrato") ? yes : no);
const flow = {
  store: companyDraft, steps: STEPS, kit, path: "/cadastro/empresa", start: "/entrar?etapa=cadastro&tipo=empresa", area: "/empresa",
  forms: { empresa: Empresa, responsavel: Responsavel, documentos: Documentos, unidade: Unidade, equipe: Equipe, cobranca: Cobranca, revisao: Revisao },
  titles: { empresa: "Sobre a empresa", responsavel: "Quem responde por ela", unidade: "Sua primeira unidade", equipe: "Quem mais vai usar", get cobranca() { return BILLING ? "Como você quer pagar" : "Como funciona o pagamento"; } },
  phrases: { aprovado: "Agora é chamar a equipe." },
  review: {
    get checks() { return [["CNPJ na Receita", true], ["Dados enviados", true], ...(withPaper(true, false) ? [["Contrato social"]] : []), ["Responsável"]]; },
    get fixes() { return withPaper("contrato", "frente"); }, fixTitle: "Falta só um documento", fixLabel: "Enviar documento", get fixAsk() { return withPaper("Pedir outro contrato", "Pedir outra foto"); },
    get fixText() { return withPaper("O contrato social ficou cortado e não deu para ler os sócios. O resto está certo, não precisa refazer.", "A foto da frente ficou escura. O resto está certo, não precisa refazer."); },
    files: {
      contrato: { label: "Outro contrato social", hint: "Todas as páginas, em PDF ou foto." },
      procuracao: { label: "Procuração", hint: "Em nome de quem responde pela empresa." },
      frente: { photo: true, label: "Outra foto da frente", hint: "O lado com a foto." },
      verso: { photo: true, flip: true, label: "Outra foto do verso", hint: "O lado com os números." },
    },
    get many() { return withPaper({ contrato: "Faltou a página com os sócios.", responsavel: "O nome não aparece entre os sócios." }, { frente: "A foto ficou escura.", responsavel: "O nome não bate com o do documento." }); }, // exemplo da demonstração
    get refused() { return withPaper("O nome de quem responde não aparece entre os sócios no contrato social.", "O nome de quem responde não bate com o do documento."); },
    redo: "Corrija o responsável, ou marque “Tenho procuração” e envie o documento.",
  },
  welcome: (d) => `${d.nome} está aprovada. Agora você já pode publicar missões.`,
  demo: "Demonstração: a conta começa vazia, e ninguém analisou os documentos de verdade.",
  /** O que foi preenchido vira a conta. Do CPF e dos arquivos, nada fica guardado. */
  finish: (d) => {
    const unidade = d.unidade.trim();
    companyStore.save({
      ...companyStore.defaults, guia: "dados",
      nome: d.nome.trim(), razao: d.razao, cnpj: d.cnpj, telefone: d.telefone, email: d.email, segmento: d.segmento,
      unidades: [{ id: unidade, nome: unidade, cep: d.cep, endereco: `${d.rua}, ${d.numero}${d.complemento ? `, ${d.complemento}` : ""}, ${d.bairro}, ${d.cidade}, ${d.uf}`, chegada: d.chegada.trim() }],
      gestores: [{ id: "g0", nome: d.respNome.trim(), email: d.email, papel: "dono", unidade: "" }, ...d.gestores],
      emailFatura: kit.valueOf("emailFatura", d).trim(), modo: BILLING ? "fatura" : "saldo", pagamento: BILLING ? d.pagamento : "pix", limite: d.limite, pedido: d.pedido.trim(),
      desde: today(), procuracao: d.vinculo === "procurador", enviados: Object.keys(sentDocs("empresa", d)),
    });
    emptyCompany(d.nome.trim());
  },
};
/** Dentro do aplicativo, o cadastro mora no caminho dele. */
const inside = { ...flow, app: "empresa", path: "/empresa/cadastro", start: "/empresa/entrar?etapa=cadastro" };
export default function CompanyOnboarding({ app }) { return <Onboarding flow={app ? inside : flow} />; }
