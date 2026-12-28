/**
 * Os textos das páginas do site, na ordem da página. A redação é fixa, por decisão do dono em 25/12/2026.
 * Frase que cita regra não fica aqui: fica em lib/siteRules.js, e muda com a regra.
 */
export const SITE = {
  menu: { aplicativo: "Aplicativo", trabalhar: "Para trabalhar", empresas: "Para empresas", escala: "Escala 5x2", como: "Como funciona", funcoes: "Funções", conta: "Conta própria", duvidas: "Dúvidas", entrar: "Entrar", criar: "Criar conta" },
  botoes: { autonomo: "Quero trabalhar", empresa: "Sou empresa", baixar: "Baixar o aplicativo", cadastrar: "Cadastrar minha empresa" },
  abertura: { antes: ["Escolha uma missão.", "Ocupe o seu lugar."], depois: ["Pronto.", "Esse lugar é seu."], texto: "Lojas perto de você precisam de gente. Você vê a função, o horário e o valor, e decide se vai.", toque: "Toque aqui" },
  aplicativo: {
    titulo: "Leve o Ponto União no bolso.", pronto: "Pronto. Ele já está no lugar.", escolha: "Qual aplicativo é o seu?",
    autonomo: "Veja as missões, faça o check-in e acompanhe o seu Pix, direto da tela inicial.", empresa: "Publique missões, veja quem chegou e confirme as horas, direto da tela inicial.",
    qr: "Aponte a câmera do celular", qrTexto: "A página abre e o botão de baixar aparece.", nota: "Grátis. Funciona em iPhone, Android e computador.",
  },
  comoInstalar: {
    titulo: "Teve dúvida de como instalar?", texto: "Assista e faça junto. Leva menos de um minuto.",
    abas: { ios: "iPhone", android: "Android", computador: "Computador" },
    parar: "Pausar", tocar: "Assistir", denovo: "Ver de novo", pronto: "Pronto. O ícone já está no lugar.", prontoComputador: "Pronto. Ele abre na própria janela.", qr: "Ver o QR Code",
    ios: [
      { nome: "Toque nos três pontos", texto: "Ficam ao lado do endereço, no Safari. Se o botão Compartilhar já aparecer, vá direto para ele." },
      { nome: "Toque em Compartilhar", texto: "É o quadrado com a seta para cima." },
      { nome: "Escolha “Adicionar à Tela de Início”", texto: "Role a lista se precisar." },
      { nome: "Toque em Adicionar", texto: "Deixe “Abrir como App da Web” ligado." },
    ],
    android: [
      { nome: "Toque em Baixar o aplicativo", texto: "O botão fica nesta página." },
      { nome: "Confirme em Instalar", texto: "O ícone aparece junto dos seus outros aplicativos. Se a confirmação não abrir, o botão mostra outro caminho." },
    ],
    computador: [
      { nome: "Clique no ícone de instalar", texto: "Fica no fim da barra de endereço, no Chrome e no Edge." },
      { nome: "Confirme em Instalar", texto: "O aplicativo abre na própria janela, sem o navegador em volta." },
    ],
  },
  aparelhos: { titulo: "Abra em qualquer lugar.", texto: "Temos aplicativo e versão para navegador.", texto2: "A sua conta é a mesma em todos.", puxe: "Ou puxe o ponto laranja.", botao: "Instalar o aplicativo", exemploValor: "R$ 100" },
  trabalhar: {
    titulo: "Monte a semana do seu jeito.", texto: "Escolha as missões que cabem no seu dia. O valor aparece antes de você aceitar, e o Pix cai toda semana.",
    pronto: "Semana montada.", nota: "Exemplo com valores ilustrativos.",
  },
  empresas: { titulo: "Publique a missão. Veja a equipe se formar.", taxa: "Você vê antes de publicar", nota: "Simulação, com valores de exemplo. Na prática, o tempo depende de quem está disponível." },
  escala: {
    titulo: "A escala 5x2 chegou.", titulo2: "Sua loja está preparada?",
    texto: "Agora são duas folgas por semana e até 42 horas de trabalho para quem tem carteira assinada. Quando o movimento aumentar, publique uma missão e receba reforço.",
    nota: "Regra geral desde 16 de dezembro de 2026, com exceções. O limite cai para 40 horas em dezembro de 2027.", fonteNome: "Ler no Senado",
    fonteUrl: "https://www12.senado.leg.br/noticias/materias/2026/12/14/semana-de-42-horas-e-dois-dias-de-folga-comeca-a-valer-nesta-quarta-feira",
    exemplo: "Exemplo com quatro pessoas na equipe. A missão é um reforço: ela não substitui quem trabalha na loja.",
  },
  quando: {
    titulo: "Chame reforço no dia em que faz falta.",
    situacoes: [
      { id: "pico", nome: "Pico de movimento", texto: "Fim de semana, começo do mês e datas especiais." },
      { id: "projeto", nome: "Projeto com data", texto: "Inventário, inauguração ou mudança de layout." },
      { id: "imprevisto", nome: "Imprevisto", texto: "Chegou mais mercadoria e a loja precisa de apoio hoje." },
      { id: "repete", nome: "Demanda que se repete", texto: "Publique quantas precisar. Cada missão é aceita à parte, por quem estiver livre." },
    ],
    ganhos: [
      { nome: "Cadastro conferido", texto: "Documento e selfie passam por análise antes da primeira reserva." },
      { nome: "Requisitos por missão", regra: "needsText" },
      { nome: "Presença registrada", texto: "Check-in e check-out por QR Code, na sua loja." },
      { nome: "Custo à vista", texto: "O valor das pessoas, a taxa e o total aparecem antes de publicar." },
      { nome: "Lugar que reabre", texto: "Alguém cancelou ou não confirmou a presença? A missão volta para a lista." },
      { nome: "Várias lojas, uma conta", texto: "Cada unidade pode ter o próprio gestor." },
    ],
  },
  como: {
    titulo: "Da missão ao Pix.",
    etapas: [
      { nome: "A loja publica", texto: "Função, horário e valor já aparecem na missão." },
      { nome: "Você reserva", texto: "Compara a distância, o horário e o valor. Só aceita o que quiser." },
      { nome: "Você faz o check-in", texto: "Ao chegar, lê o QR Code da loja e começa." },
      { nome: "Você recebe", texto: "A loja confirma as horas e o Pix cai no repasse da semana." },
    ],
  },
  funcoes: { titulo: "Tem trabalho para o que você sabe fazer." },
  conta: {
    titulo: "Você trabalha por conta própria.", texto: "O Ponto União liga você às lojas. A escolha é sua, e estes cuidados também.",
    cuidados: [
      { nome: "Sua segurança", texto: "Use o equipamento certo para a função e recuse o que parecer arriscado." },
      { nome: "Seu deslocamento", texto: "Some o tempo e o custo da ida e da volta antes de reservar." },
      { nome: "Seus impostos", texto: "Separe uma parte do que receber para o INSS e os impostos." },
    ],
    antes: "Toque em cada cuidado que você já entendeu.", depois: "Combinado. Agora é escolher a missão.", ler: "Ler com calma",
  },
  duvidas: { titulo: "Ficou alguma dúvida?" },
  final: { titulo: "Qual é o seu lugar?", autonomo: "Crie a conta e veja as missões perto de você.", empresa: "Cadastre a loja e publique a primeira missão." },
  legais: { minuta: "Minuta para revisão.", texto: "Este texto ainda não vale como documento final. Os trechos marcados precisam ser preenchidos, e um advogado precisa revisar tudo." },
  entrada: { inicio: "Seu lugar está aqui.", entrar: "Tem lugar para você hoje.", cadastro: "Seu ponto começa aqui.", esqueci: "Perdeu? A gente acha.", codigo: "Seis números e pronto.", nova: "Senha nova, mesmo lugar.", sucesso: "Ponto no lugar." },
  instalar: {
    titulo: "São só três toques", tituloDentro: "Abra no navegador", nota: "Já instalou? Procure o ícone na tela inicial do celular.",
    ios: [
      { nome: "Toque em Compartilhar", texto: "É o quadrado com a seta para cima. Se ele não aparecer, toque antes nos três pontos." },
      { nome: "Escolha “Adicionar à Tela de Início”", texto: "Role a lista se precisar." },
      { nome: "Toque em Adicionar", texto: "Se aparecer “Abrir como App da Web”, deixe ligado." },
    ],
    android: [
      { nome: "Abra o menu do navegador", texto: "São os três pontos ou as três linhas, no canto da tela." },
      { nome: "Escolha “Instalar aplicativo”", texto: "Em alguns celulares, o nome é “Adicionar à tela inicial”." },
      { nome: "Confirme em Instalar", texto: "O ícone aparece junto dos seus outros aplicativos." },
    ],
    dentro: [
      { nome: "Abra o menu desta tela", texto: "Você está dentro de outro aplicativo, e ele não deixa instalar." },
      { nome: "Escolha “Abrir no navegador”", texto: "Se não achar, copie o endereço e cole no navegador." },
      { nome: "Baixe por lá", texto: "A página abre de novo, com o mesmo botão." },
    ],
  },
};
/** Título e descrição na busca e no link compartilhado. Também são texto de página: fixos. */
export const SEARCH = {
  inicio: { title: "Ponto União | Trabalho por missão, perto de você", description: "Lojas publicam missões com função, horário e valor. Você escolhe a sua e trabalha por conta própria." },
  baixar: { title: "Escolha o seu aplicativo | Ponto União", description: "Um aplicativo para quem trabalha por missão e outro para a empresa que publica." },
  autonomo: { title: "Baixar o aplicativo | Ponto União", description: "Veja missões, faça o check-in e acompanhe o seu Pix pelo celular." },
  empresa: { title: "Baixar o aplicativo para empresas | Ponto União", description: "Publique missões, veja quem chegou e confirme as horas pelo celular." },
};
