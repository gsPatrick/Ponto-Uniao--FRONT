/** Política de privacidade. Pasta igual nos dois lados: FRONT/lib/regras-texto e API/src/config/regras-texto. */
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
      "A responsável é {razao_social}, CNPJ {cnpj}. Ela segue a Lei Geral de Proteção de Dados (Lei 13.709/2018).",
      "Encarregado pelos dados: {encarregado}, no e-mail {encarregado_email}.",
    ] },
    { id: "dados", title: "Dados que usamos", body: [
      "De quem trabalha:",
      ["nome, CPF, RG, data de nascimento e endereço;", "e-mail e telefone;", "foto do documento e selfie, para confirmar a identidade;", "chave Pix, para o repasse;", "missões, horários de entrada e saída, faltas, avaliações e treinamentos;", "lojas que você não quer ver e missões que você acompanha;", "carteira de trabalho digital, se você enviar, para comprovar experiência;", "contato de emergência, se você informar;", "conversas com o suporte."],
      "De empresas:",
      ["CNPJ, razão social e endereço das unidades;", "nome, cargo, e-mail e telefone dos gestores;", "missões publicadas, com quem publicou e quando;", "avaliações, favoritos e pessoas que a empresa não recebe;", "saldo, recargas, cobranças e movimentos;", "conversas com o suporte."],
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
      "CPF, documentos, carteira de trabalho e chave Pix não aparecem para as lojas.",
      "As lojas que você não quer ver ficam só com você. Os favoritos e as pessoas que uma empresa não recebe ficam só com ela. Limites destas listas: [[revisar com advogado]].",
      "Fotos, documentos, carteira de trabalho e anexos do suporte ficam guardados na Cloudflare, uma empresa de armazenamento. Nós ciframos cada arquivo antes de enviar, e só a nossa plataforma consegue abrir. [[revisar com advogado: contrato com o fornecedor]]",
      "Os arquivos podem ficar em servidores fora do Brasil, porque a Cloudflare não oferece hoje a escolha de guardar aqui. Se um fornecedor guardar dados fora do país, seguimos as regras da lei para isso: [[confirmar países]].",
    ] },
    { id: "prazo", title: "Por quanto tempo guardamos", body: [
      "Guardamos os dados enquanto a conta existir. Depois, só o que a lei exigir:",
      ["registros de acesso: pelo menos {acesso_meses}, dentro do que pede o Marco Civil da Internet;", "documentos fiscais e de pagamento: [[prazo definido pelo contador]];", "conversas com o suporte e listas de bloqueio: [[prazo]]."],
      "Quando você exclui a conta, apagamos as suas fotos, os seus documentos e a sua carteira de trabalho. [[revisar com advogado: prazo]]",
      "Os anexos do suporte de quem trabalha também são apagados com a conta. Os da empresa, com o contrato e a logo, ficam enquanto a empresa existir, mesmo que quem enviou saia. [[revisar com advogado: prazo]]",
    ] },
    { id: "direitos", title: "Seus direitos", body: [
      "Você pode, sem custo:",
      ["saber se usamos os seus dados e receber uma cópia;", "corrigir o que estiver errado;", "pedir para apagar ou bloquear dados desnecessários;", "levar os seus dados para outro serviço;", "saber com quem compartilhamos;", "retirar uma autorização;", "pedir a revisão de decisões tomadas só por sistemas automáticos."],
      "Peça na sua conta, em Documentos e dados, ou pelo e-mail {encarregado_email}. Você também pode reclamar à Autoridade Nacional de Proteção de Dados (ANPD).",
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
