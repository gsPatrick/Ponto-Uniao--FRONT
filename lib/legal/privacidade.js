const privacidade = {
  title: "Política de privacidade",
  lead: "Quais dados o Ponto União usa, para quê e como você controla isso.",
  summary: [
    "Pedimos só os dados necessários para as missões acontecerem.",
    "Não vendemos os seus dados.",
    "A localização é usada só para as missões, nunca o tempo todo.",
    "Você pode ver, corrigir ou pedir para apagar os seus dados.",
  ],
  sections: [
    { id: "responsavel", title: "Quem cuida dos seus dados", body: [
      "A responsável é [[razão social]], CNPJ [[número]]. Ela segue a Lei Geral de Proteção de Dados (Lei 13.709/2018).",
      "Encarregado pelos dados: [[nome]], no e-mail [[e-mail do encarregado]].",
    ] },
    { id: "dados", title: "Dados que usamos", body: [
      "De quem trabalha:",
      ["nome, CPF, RG, data de nascimento e endereço;", "e-mail e telefone;", "foto do documento e selfie, para confirmar a identidade;", "chave Pix, para o repasse;", "missões, horários de entrada e saída, faltas, avaliações e treinamentos;", "lojas que você não quer ver e vagas que você acompanha;", "contato de emergência, se você informar;", "conversas com o suporte."],
      "De empresas:",
      ["CNPJ, razão social e endereço das unidades;", "nome, cargo, e-mail e telefone dos gestores;", "missões publicadas, com quem publicou e quando;", "avaliações, favoritos e pessoas que a empresa não recebe;", "faturas, saldo e movimentos;", "conversas com o suporte."],
      "De todos, registramos o acesso à plataforma: data, hora, endereço IP e tipo de aparelho.",
    ] },
    { id: "uso", title: "Para que usamos", body: [
      ["Criar a conta, mostrar missões e fazer os repasses: para cumprir o que combinamos com você.", "Emitir documentos fiscais e guardar registros: para cumprir a lei.", "Calcular o tempo trabalhado e o valor de cada missão: para pagar o que foi combinado.", "Confirmar identidade e evitar fraudes: para proteger você e a plataforma.", "Enviar avisos de missões: você escolhe quais quer receber.", "Enviar novidades: só com a sua autorização, que você pode retirar."],
    ] },
    { id: "sensiveis", title: "Localização e selfie", body: [
      "A localização serve para mostrar missões perto de você e, se necessário, confirmar a chegada. O aparelho pede a sua permissão antes.",
      "A selfie é comparada com o documento para confirmar que é você. Se a comparação for feita por reconhecimento facial, isso é um dado sensível e segue regras mais rígidas: [[definir ferramenta e base legal]].",
    ] },
    { id: "compartilhamento", title: "Com quem compartilhamos", body: [
      ["Com a loja da missão: nome, foto, treinamentos e horário de entrada e saída de quem reservou.", "Com empresas em que a pessoa reservar: as notas e os comentários que outras lojas deram.", "Com quem reservou: nome e endereço da loja.", "Com empresas que nos prestam serviço, como hospedagem e pagamento: [[lista de fornecedores]].", "Com autoridades, quando a lei obrigar."],
      "CPF, documentos e chave Pix não aparecem para as lojas.",
      "As lojas que você não quer ver ficam só com você. Os favoritos e as pessoas que uma empresa não recebe ficam só com ela. Limites destas listas: [[revisar com advogado]].",
      "Se algum fornecedor guardar dados fora do Brasil, seguimos as regras da lei para isso: [[confirmar países]].",
    ] },
    { id: "prazo", title: "Por quanto tempo guardamos", body: [
      "Guardamos os dados enquanto a conta existir. Depois, só o que a lei exigir:",
      ["registros de acesso: pelo menos 6 meses, como pede o Marco Civil da Internet;", "documentos fiscais e de pagamento: [[prazo definido pelo contador]];", "fotos de documento e selfie: [[prazo]];", "conversas com o suporte e listas de bloqueio: [[prazo]]."],
    ] },
    { id: "direitos", title: "Seus direitos", body: [
      "Você pode, sem custo:",
      ["saber se usamos os seus dados e receber uma cópia;", "corrigir o que estiver errado;", "pedir para apagar ou bloquear dados desnecessários;", "levar os seus dados para outro serviço;", "saber com quem compartilhamos;", "retirar uma autorização;", "pedir a revisão de decisões tomadas só por sistemas automáticos."],
      "Peça na sua conta, em Documentos e dados, ou pelo e-mail [[e-mail do encarregado]]. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).",
    ] },
    { id: "seguranca", title: "Segurança", body: [
      "Os dados trafegam com criptografia, e só quem precisa deles para trabalhar tem acesso.",
      "Se acontecer um incidente que possa trazer risco a você, avisamos você e a ANPD.",
    ] },
    { id: "cookies", title: "Cookies e armazenamento", body: [
      "O site guarda no seu aparelho as suas escolhas de aparência e, enquanto estiver em demonstração, os dados que você digita na área logada. Não usamos cookies de publicidade.",
      "Se isso mudar, por exemplo para medir visitas, atualizamos esta página e pedimos a sua autorização quando for necessário.",
    ] },
    { id: "menores", title: "Menores de idade", body: [
      "O Ponto União é só para maiores de 18 anos. Se descobrirmos uma conta de menor, ela é encerrada e os dados são apagados, exceto o que a lei mandar guardar.",
    ] },
    { id: "mudancas", title: "Mudanças nesta política", body: [
      "Quando esta política mudar, avisamos na plataforma e mostramos a nova data no alto da página. Se a mudança for importante, pedimos um novo aceite.",
    ] },
  ],
};
export default privacidade;
