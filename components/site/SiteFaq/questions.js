/** Respostas seguem as regras adotadas em Maturacao/05. Mudou a regra, muda aqui. */
import { CANCEL_UNTIL, CONFIRM_UNTIL } from "@/lib/rules";

const QUESTIONS = {
  trabalhar: [
    { q: "Posso escolher onde trabalhar?", a: "Sim. Você vê a função, a distância, o horário e o valor, e só reserva o que quiser." },
    { q: "Quando eu recebo?", a: "No repasse da semana, por Pix, depois que a loja confirma as horas. O valor conta do check-in ao check-out." },
    { q: "Posso receber antes?", a: "Sim. Depois que a loja confirma as horas, você pode antecipar pelo aplicativo. Se houver taxa, ela aparece antes de você confirmar." },
    { q: "Vou ter carteira assinada?", a: "O Ponto União não assina carteira. Você trabalha por sua conta e risco, missão por missão, e cuida do seu INSS e dos seus impostos." },
    { q: "Preciso ter experiência?", a: "Depende da missão. Algumas pedem treinamento, nota mínima ou uma conquista. O requisito aparece antes de você reservar." },
    { q: "E se eu não puder ir?", a: `Você pode cancelar até ${CANCEL_UNTIL} horas antes, e outra pessoa ocupa o lugar. Quem falta fica um tempo sem poder reservar.` },
    { q: "Preciso confirmar que vou?", a: `Sim, até ${CONFIRM_UNTIL} horas antes. Sem a confirmação, o lugar é liberado para outra pessoa, mas não conta como falta.` },
    { q: "E se eu esquecer o check-in?", a: "A missão fica em análise. Você informa os horários, a loja confirma, e só então o valor entra no Pix. Isso pode atrasar o pagamento." },
    { q: "Tem seguro de acidentes?", a: "Ainda vai ser definido. Quando houver, a cobertura e o jeito de acionar vão aparecer aqui." },
    { q: "Como baixo o aplicativo?", a: "Nesta página, na parte “Leve o Ponto União no bolso”. No Android, toque em baixar e confirme. No iPhone, são três toques, e a página mostra cada um." },
    { q: "Quanto custa criar a conta?", a: "Nada. Você cria a conta e vê as missões de graça." },
  ],
  empresa: [
    { q: "Quem define o horário?", a: "A sua empresa. Você escolhe o dia, a hora e quantas pessoas precisa." },
    { q: "O que muda com a escala 5x2?", a: "Quem tem carteira assinada passou a ter duas folgas por semana, com exceções. O Ponto União traz reforço quando o movimento aumenta. Ele não substitui a sua equipe." },
    { q: "Quais funções posso pedir?", a: "Caixa, reposição, estoque, padaria, açougue, limpeza, embalagem, carga e outras funções feitas na loja." },
    { q: "Como eu pago?", a: "Por fatura, depois das missões, ou com saldo colocado antes. As formas ainda serão confirmadas no lançamento." },
    { q: "Como sei quem vem?", a: "Você vê quem reservou e como outras lojas avaliaram o trabalho dessa pessoa." },
    { q: "Quem trabalha passa por conferência?", a: "Sim. A pessoa envia documento e selfie, e só reserva depois da aprovação. Você também pode pedir treinamento para a função." },
    { q: "Como a chegada é registrada?", a: "A pessoa lê o QR Code da loja ao chegar. No fim, a sua equipe confirma as horas." },
    { q: "E se a pessoa sair antes?", a: "Você paga pelo tempo trabalhado, do check-in ao check-out." },
    { q: "E se alguém cancelar?", a: `O lugar volta a ficar livre, e outra pessoa pode reservar. O mesmo acontece com quem não confirma a presença até ${CONFIRM_UNTIL} horas antes.` },
    { q: "Como baixo o aplicativo?", a: "Nesta página, na parte “Leve o Ponto União no bolso”. No Android, toque em baixar e confirme. No iPhone, são três toques, e a página mostra cada um." },
    { q: "Posso usar em mais de uma loja?", a: "Sim. As unidades ficam na mesma conta, e cada uma pode ter o seu gestor." },
    { q: "Posso escolher quem recebo?", a: "Você pode pedir requisitos ligados ao trabalho e deixar de receber uma pessoa. Nada disso pode servir para discriminar." },
  ],
};
export default QUESTIONS;
