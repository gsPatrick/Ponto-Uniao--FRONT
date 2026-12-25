/** Trabalho por conta própria: só o autônomo lê. Pasta igual nos dois lados: FRONT/lib/regras-texto e API/src/config/regras-texto. {nome} vem das regras. */
const contaPropria = {
  title: "Trabalho por conta própria",
  lead: "O que muda quando você trabalha para você, e do que é bom cuidar.",
  summary: [
    "Você escolhe quando, onde e para quem trabalhar.",
    "O trabalho é por sua conta e risco, sem férias nem 13º pagos pelo Ponto União.",
    "Você recebe pelo tempo trabalhado, do check-in ao check-out.",
    "Impostos e INSS ficam por sua conta.",
    "Se algo parecer arriscado, você pode parar.",
  ],
  sections: [
    { id: "significado", title: "O que isso quer dizer", body: [
      "Pelo Ponto União, você aceita missões avulsas. Ninguém define uma jornada para você, e não existe número mínimo de missões.",
      "Você pode trabalhar para várias lojas, usar outras plataformas e ficar o tempo que quiser sem reservar.",
      "{seguidas}",
      "Por outro lado, você não recebe salário fixo, férias, 13º nem FGTS do Ponto União ou das lojas.",
      "Trabalhar por conta e risco quer dizer que os custos e as escolhas são seus. Isso não retira direitos que a lei garante, e este texto não decide sozinho se existe ou não vínculo de emprego: [[texto do advogado]].",
    ] },
    { id: "tempo", title: "Seu tempo e seu valor", body: [
      "Confirme a presença {confirmar_entre} antes. {sem_confirmar} Não conta como falta.",
      "O valor conta do check-in ao check-out, dentro do horário combinado. Quem chega depois ou sai antes recebe pelos minutos trabalhados.",
      "Faltar sem cancelar suspende as suas reservas: {faltas}, conforme as faltas {faltas_janela}. Você pode justificar.",
      "O Pix cai {repasse}, com o que a loja já confirmou. {antecipar}",
    ] },
    { id: "seguranca", title: "Sua segurança", body: [
      ["Leia a descrição e veja se a função combina com você.", "Pergunte à loja sobre os riscos e os equipamentos de proteção antes de começar.", "Use roupa e calçado adequados.", "Não faça uma tarefa que não estava na missão ou que pareça arriscada."],
      "Parar por segurança não conta como falta. Avise a loja e o suporte.",
    ] },
    { id: "deslocamento", title: "Seu deslocamento", body: [
      "A ida e a volta são por sua conta. Antes de reservar, veja a distância e some o tempo e o custo do transporte. Assim você sabe quanto a missão rende de verdade.",
    ] },
    { id: "impostos", title: "Impostos e INSS", body: [
      "O valor que você recebe é renda e pode ter imposto. Guarde uma parte de cada repasse e os comprovantes.",
      "Contribuir para o INSS é o que dá acesso a benefícios como aposentadoria e auxílio por doença. Você pode contribuir como autônomo ou, se a sua atividade permitir, como MEI.",
      "Na dúvida, procure um contador. Orientação oficial do Ponto União sobre o assunto: [[definir com contador]].",
    ] },
    { id: "loja", title: "O que a loja pode pedir", body: [
      "A loja pode explicar a tarefa, mostrar o local e cobrar o que está descrito na missão.",
      "Ela também pode perguntar se você quer ficar mais, até {hora_extra}. Você decide, e o tempo a mais é pago.",
      "A loja não pode exigir exclusividade, obrigar você a aceitar outra missão nem a ficar além do horário combinado.",
      "Se você não quiser voltar a uma loja, pode deixar de ver as missões dela. A loja também pode deixar de receber você.",
    ] },
    { id: "ajuda", title: "Se algo der errado", body: [
      "Em uma emergência, ligue primeiro para o SAMU (192), os Bombeiros (193) ou a Polícia (190).",
      "Depois, avise a loja e o suporte do Ponto União: [[telefone e horário]].",
      "Seguro contra acidentes durante a missão: [[decidir se haverá, com qual seguradora e cobertura]]. Até lá, não conte com um seguro do Ponto União.",
    ] },
  ],
};
export default contaPropria;
