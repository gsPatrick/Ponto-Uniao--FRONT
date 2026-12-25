/** Dúvidas do site e do aplicativo. Pasta igual nos dois lados: FRONT/lib/regras-texto e API/src/config/regras-texto. {nome} vem das regras; {taxa}, só na parte da empresa. */
const QUESTIONS = {
  trabalhar: [
    { q: "Posso escolher onde trabalhar?", a: "Sim. Você vê a função, a distância, o horário e o valor, e só reserva o que quiser." },
    { q: "Quando eu recebo?", a: "O Pix cai {repasse}, com as horas que a loja já confirmou. O valor conta do check-in ao check-out." },
    { q: "Posso receber antes?", a: "Sim. Depois que a loja confirma as horas, você escolhe as missões e antecipa pelo aplicativo. {antecipar} A conta aparece antes de você confirmar." },
    { q: "Vou ter carteira assinada?", a: "O Ponto União não assina carteira. Você trabalha por sua conta e risco, missão por missão, e cuida do seu INSS e dos seus impostos." },
    { q: "Preciso ter experiência?", a: "Depende da missão. Algumas pedem curso, nota mínima ou uma conquista. Se você já trabalhou na função, pode enviar a carteira de trabalho digital no lugar do curso." },
    { q: "E se eu não puder ir?", a: "Você pode cancelar {cancelar_ate}, e outra pessoa ocupa o lugar. Quem falta sem cancelar fica um tempo sem reservar: {faltas}, conforme as faltas {faltas_janela}." },
    { q: "Preciso confirmar que vou?", a: "Sim, {confirmar_entre} antes. {sem_confirmar} Não conta como falta." },
    { q: "Com quanto tempo posso reservar?", a: "Você vê e reserva missões de hoje até {reservar_dias} à frente. {seguidas}" },
    { q: "E se eu esquecer o check-in?", a: "A missão fica em análise. Você informa os horários, a loja confirma, e só então o valor entra no Pix. Isso pode atrasar o pagamento." },
    { q: "Tem seguro de acidentes?", a: "Ainda vai ser definido. Quando houver, a cobertura e o jeito de acionar vão aparecer aqui." },
    { q: "Como baixo o aplicativo?", a: "Nesta página, na parte “Leve o Ponto União no bolso”. No Android, toque em baixar e confirme. No iPhone, são três toques, e a página mostra cada um." },
    { q: "Quanto custa criar a conta?", a: "Nada. Você cria a conta e vê as missões de graça." },
  ],
  empresa: [
    { q: "Quem define o horário?", a: "A sua empresa. Você escolhe o dia, a hora e quantas pessoas precisa." },
    { q: "O que muda com a escala 5x2?", a: "Quem tem carteira assinada passou a ter duas folgas por semana, com exceções. O Ponto União traz reforço quando o movimento aumenta. Ele não substitui a sua equipe." },
    { q: "Quais funções posso pedir?", a: "Operador de caixa, reposição, estoque, padaria, açougue, limpeza, embalagem, carga e outras funções feitas na loja." },
    { q: "Como eu pago?", a: "{pagar} O valor é separado quando você publica. O que não for usado, por lugar vazio, falta ou hora não trabalhada, volta para o saldo." },
    { q: "Quanto custa?", a: "{taxa} O valor das pessoas e o total aparecem junto." },
    { q: "Como sei quem vem?", a: "Você vê quem reservou e como outras lojas avaliaram o trabalho dessa pessoa." },
    { q: "Quem trabalha passa por conferência?", a: "Sim. A pessoa envia documento e selfie, e só reserva depois da aprovação. Você também pode pedir treinamento para a função." },
    { q: "Como a chegada é registrada?", a: "A pessoa lê o QR Code da loja ao chegar. No fim, a sua equipe confirma as horas." },
    { q: "E se a pessoa sair antes?", a: "Você paga pelo tempo trabalhado, do check-in ao check-out. O resto volta para o saldo, com a taxa." },
    { q: "E se alguém cancelar?", a: "A pessoa pode cancelar {cancelar_ate}. O lugar reabre, e outra pode reservar. O mesmo acontece se ela não confirmar a presença até {confirmar_ate} antes. Falta não é cobrada." },
    { q: "Como baixo o aplicativo?", a: "Nesta página, na parte “Leve o Ponto União no bolso”. No Android, toque em baixar e confirme. No iPhone, são três toques, e a página mostra cada um." },
    { q: "Com quanta antecedência publico?", a: "Quando quiser. As reservas abrem {reservar_dias} antes de cada missão, e você vê o dia. {seguidas}" },
    { q: "Posso usar em mais de uma loja?", a: "Sim. As unidades ficam na mesma conta, e cada uma pode ter o seu gestor." },
    { q: "Posso escolher quem recebo?", a: "Você pode pedir requisitos ligados ao trabalho e deixar de receber uma pessoa. Nada disso pode servir para discriminar." },
  ],
};
export default QUESTIONS;
