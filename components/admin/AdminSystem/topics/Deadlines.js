"use client";
/** Prazos da equipe: em quanto tempo cada fila deve ser resolvida. Desligado, a fila mostra só há quanto tempo espera. */
import { Card, Rule, SaveBar } from "@/components/admin/Kit";
import styles from "@/components/admin/Kit/Adjust.module.css";
import useRuleDraft from "@/hooks/useRuleDraft";
import RuleCards from "./RuleCards";

const START = 48; // liga com 2 dias
const GROUPS = [
  ["Dinheiro", [["RECARGAS", "Conferir recarga"], ["PIX_FALHOU", "Resolver Pix que falhou"], ["RETIDOS", "Decidir valor retido"], ["CONTESTACOES", "Responder valor contestado"]]],
  ["Cadastros", [["CADASTROS", "Analisar cadastro"], ["REVISOES", "Rever cadastro recusado"], ["DOCUMENTOS", "Conferir documento"], ["ALERTAS", "Decidir conta em verificação"], ["VINCULOS", "Definir a ligação do gestor"]]],
  ["Missões e cursos", [["HORAS", "Decidir horas em desacordo"], ["NEGADAS", "Decidir entrada negada"], ["SUSPENSOES", "Analisar justificativa de falta"], ["TURMAS", "Marcar presença na turma"]]],
  ["Atendimento", [["SUPORTE", "Responder suporte"], ["SEGURO", "Responder relato de acidente"], ["CONTAS", "Responder pedido da conta"], ["ENCERRAMENTOS", "Tratar encerramento de empresa"], ["AVALIACOES", "Decidir nota contestada"], ["COMUNIDADE", "Ler publicação da Comunidade"], ["DICAS", "Revisar dica"], ["CAMISETAS", "Enviar camiseta"]]],
];
export default function Deadlines() {
  const draft = useRuleDraft("prazos");
  return (
    <div className={styles.topic}>
      <Card text="Ligue um prazo e a fila passa a mostrar até quando responder. O que passar do prazo aparece primeiro no Início. Só a equipe vê." />
      {GROUPS.map(([title, rows]) => <Card key={title} title={title}>{rows.map(([id, name]) => <Rule key={id} id={`TERM_${id}`} draft={draft} name={name} text="" unit="prazo" start={START} />)}</Card>)}
      <RuleCards topic="prazos" draft={draft} />
      <SaveBar {...draft.bar} changes={draft.changes.map((c) => ({ ...c, name: NAME[c.id] ?? c.name }))} />
    </div>
  );
}
const NAME = Object.fromEntries(GROUPS.flatMap(([, rows]) => rows).map(([id, name]) => [`TERM_${id}`, name]));
