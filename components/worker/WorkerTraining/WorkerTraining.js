"use client";
/** Curso curto. O da função que pede treinamento libera as missões dela; os outros valem quando a loja pede. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Checkbox from "@/components/atoms/Checkbox/Checkbox";
import Problem from "@/components/app/Problem/Problem";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { ROLES, role } from "@/lib/missions";
import { notify } from "@/lib/notify";
import useAction from "@/hooks/useAction";
import { act } from "@/services/act";
import { finishTraining } from "@/services/missions";
import { courseDone } from "@/services/profile";
import styles from "./WorkerTraining.module.css";

/** Um curso para cada função, porque a loja pode pedir qualquer um na missão, e dois que servem para todas. */
export const TRAININGS = [
  { id: "caixa", name: "Operador de caixa", points: ["Confira o troco inicial com a loja antes de abrir.", "Chame a gerência em caso de cancelamento ou devolução.", "Nunca deixe o caixa aberto e sozinho."] },
  { id: "reposicao", name: "Reposição", points: ["Ponha na frente o que vence primeiro.", "Produto vencido, amassado ou aberto sai da prateleira. Entregue para a loja.", "Não deixe caixas nem carrinhos fechando o corredor."] },
  { id: "estoque", name: "Estoque", points: ["Confira a quantidade e a validade antes de guardar.", "Deixe o mais pesado embaixo e não passe da altura que a loja indicar.", "Não use empilhadeira nem equipamento parecido sem ser habilitado para isso."] },
  { id: "padaria", name: "Padaria", points: ["Lave as mãos e use touca antes de entrar.", "Não toque no pão sem luva ou pegador.", "Não use o forno nem o fatiador sem orientação da loja."] },
  { id: "hortifruti", name: "Hortifrúti", points: ["Separe o que está machucado ou passado antes de repor.", "Não jogue nem aperte: frutas e verduras estragam com o toque.", "Folha ou água no chão faz escorregar. Limpe ou avise na hora."] },
  { id: "pedidos", name: "Pedidos online", points: ["Confira produto, marca, tamanho e quantidade, item por item.", "Olhe a validade e escolha como se fosse para você.", "Faltou um item? Siga a regra da loja para trocar ou avisar o cliente."] },
  { id: "limpeza", name: "Limpeza", points: ["Nunca misture produtos de limpeza. Alguns soltam gás perigoso.", "Leia o rótulo e use as luvas que a loja oferecer.", "Sinalize o piso molhado antes de começar."] },
  { id: "acougue", name: "Açougue", minutes: 5, points: ["Higiene: prenda o cabelo, tire anéis e lave as mãos ao entrar e a cada troca de tarefa.", "Não misture carnes diferentes na mesma tábua ou faca sem lavar antes.", "Carne fica fora do frio só o tempo do preparo.", "Facas: corte sempre para longe do corpo, com a outra mão protegida.", "Faca caindo não se segura. Afaste-se e deixe cair.", "Leve a faca com a ponta para baixo e nunca a deixe dentro da pia.", "Não use serra, moedor nem fatiador. Isso é da equipe da loja."] },
  { id: "embalagem", name: "Embalagem", points: ["Confira se a etiqueta é a do produto certo, com peso e validade.", "Embalagem furada ou mal fechada volta para refazer.", "Ao usar estilete, corte para longe do corpo e recolha a lâmina."] },
  { id: "producao", name: "Produção", points: ["Siga a ordem e as medidas que a loja passar.", "Não ponha a mão em máquina ligada, nem para limpar.", "Prenda o cabelo e não use roupa solta, anéis ou pulseiras perto de máquinas."] },
  { id: "carga", name: "Carga e expedição", points: ["Dobre os joelhos e mantenha a carga perto do corpo.", "Volume pesado demais? Peça ajuda ou use o carrinho.", "Fique longe da traseira do caminhão enquanto ele manobra.", "Confira o destino de cada volume antes de carregar."] },
  { id: "atendimento", name: "Atendimento", points: ["Cumprimente antes de a pessoa perguntar.", "Não sabe a resposta? Leve até quem sabe.", "Em caso de conflito, mantenha a calma e chame a gerência."] },
  { id: "promotor", name: "Promoção de vendas", points: ["Conheça o produto antes de falar dele: preço, uso e validade da oferta.", "Não prometa o que a embalagem ou a loja não garante.", "Ouviu um não? Agradeça e deixe a pessoa seguir."] },
  { id: "inventario", name: "Inventário", points: ["Conte uma área por vez e marque o que já foi contado.", "Anote o que viu, não o que deveria ter.", "Deu diferença? Conte de novo antes de avisar a loja."] },
  { id: "precos", name: "Pesquisa de preços", points: ["Anote o preço, a marca e o tamanho exatos.", "Veja se é oferta e até quando vale.", "Fotografe só onde for permitido e sem mostrar pessoas."] },
  { id: "seguranca", name: "Segurança na loja", points: ["Use calçado fechado e antiderrapante.", "Levante peso dobrando os joelhos, com a coluna reta.", "Viu piso molhado? Sinalize e avise a loja."] },
  { id: "higiene", name: "Higiene de alimentos", minutes: 4, points: ["Prenda o cabelo e tire anéis e pulseiras.", "Lave as mãos ao trocar de tarefa.", "Separe alimentos crus dos prontos."] },
].map((t) => ({ minutes: 3, ...t }));
export const isRole = (id) => ROLES.some((r) => r.id === id);

/** Nome do curso, mesmo de um que ainda não tem conteúdo aqui. */
export const courseName = (id) => TRAININGS.find((t) => t.id === id)?.name || role(id)?.name || "Curso";
/** Curso que a loja pediu e ainda não temos: vale o combinado com ela, para ninguém ficar preso. */
const spare = (id) => ({ id, name: courseName(id), minutes: 1, points: ["Ao chegar, peça à loja a orientação desta tarefa.", "Não comece nada que você não sabe fazer com segurança."] });

/** done: já concluído, só para rever. */
export default function WorkerTraining({ roleId, done = false, onClose }) {
  const item = TRAININGS.find((t) => t.id === roleId) || spare(roleId);
  const [read, setRead] = useState(done ? item.points : []);
  const all = read.length === item.points.length;
  const { run, status, problem } = useAction();
  const finish = async (close) => {
    if (!(await run(() => act("finishTraining", finishTraining, item.id)))) return;
    courseDone(item.id);
    close();
    notify(role(item.id)?.training ? `Função liberada: ${item.name}.` : "Curso concluído.");
  };
  return (
    <Sheet title={isRole(item.id) ? `Curso: ${item.name}` : item.name} onClose={onClose}>
      {(close) => (
        <>
          <p>{done ? "Você já concluiu. Veja de novo quando quiser." : "Marque cada cuidado depois de ler."}</p>
          {item.points.map((p) => (
            <Checkbox key={p} checked={read.includes(p)} onChange={(on) => !done && setRead(on ? [...read, p] : read.filter((x) => x !== p))}>{p}</Checkbox>
          ))}
          <Problem problem={problem} onRetry={() => finish(close)} />
          {done ? <Button full variant="secondary" onClick={close}>Fechar</Button> : <Button full disabled={!all} className={all ? "" : styles.off} status={status} onClick={() => finish(close)}>Concluir curso</Button>}
          <p className={styles.note}>Orientação curta, de exemplo. Não é um curso oficial nem dá certificado.</p>
        </>
      )}
    </Sheet>
  );
}
