/**
 * Os tópicos da página Sistema: o que vale para as pessoas e as empresas. Um arquivo por tópico, em ./topics.
 * Para ligar o seu: importe o componente e troque `null` por ele. Sem componente, o tópico não aparece.
 * words: por onde a busca também acha. Cada palavra leva ao tópico.
 */
import Space from "@/components/admin/AdminSpace/Space";
import Auto from "./topics/Auto";
import Community from "./topics/Community";
import Contacts from "./topics/Contacts";
import Courses from "./topics/Courses";
import Cover from "./topics/Cover";
import Deadlines from "./topics/Deadlines";
import Documents from "./topics/Documents";
import Files from "./topics/Files";
import Fees from "./topics/Fees";
import History from "./topics/History";
import Lists from "./topics/Lists";
import Notices from "./topics/Notices";
import Roles from "./topics/Roles";
import Owners from "./topics/Owners";
import { ruleTopic } from "./topics/RuleCards";
import Score from "./topics/Score";
import Texts from "./topics/Texts";

const row = (id, section, name, icon, text, words, Panel) => ({ id, section, name, icon, text, words, groups: [], Panel });
const ALL = [
  row("taxas", "Dinheiro", "Taxas e pagamentos", "wallet", "Taxa da empresa, recarga e fatura", ["Taxa da empresa", "Recarga mínima", "Vencimento da fatura", "Bloqueio por atraso", "Saldo baixo", "Porcentagem", "Comissão", "Recarga máxima", "Boleto", "Chave Pix para receber"], Fees),
  row("repasse", "Dinheiro", "Dia do Pix e antecipação", "calendar", "Quando as pessoas recebem", ["Dia do repasse", "Taxa da antecipação", "Chave trocada", "Pagamento da semana", "Antecipar", "Receber antes"], ruleTopic("repasse")),
  row("automatico", "Dinheiro", "Pagamento automático", "turn", "Efí: recebe e paga sozinha", ["Efí", "Certificado", "Tarifa", "Pagamento automático", "Gateway"], Auto),
  row("funcoes", "Missões", "Funções e valores", "list", "Valor da hora de cada função", ["Valor da hora", "Criar função", "Piso e teto", "Preço da hora", "Salário", "Categorias", "Cargo"], Roles),
  row("missoes", "Missões", "Missões e horários", "clock", "Duração, lugares, entrada e saída", ["Duração mínima", "Hora extra", "Tolerância", "Adicional noturno", "Horas por missão", "Check-in", "Check-out", "Feriado", "Domingo"], ruleTopic("missoes")),
  row("presenca", "Missões", "Presença, faltas e suspensões", "check", "Confirmar, cancelar e faltar", ["Confirmação de presença", "Suspensão por falta", "Desfazer falta", "Faltas", "Castigo", "Cancelamento", "Atraso"], ruleTopic("presenca")),
  row("seguidas", "Missões", "Limites de missões seguidas", "block", "No mesmo lugar", ["Pausa", "Mesma unidade", "Vínculo", "Limite por loja"], ruleTopic("seguidas")),
  row("documentos", "Pessoas", "Cadastro e documentos", "doc", "O que cada cadastro pede", ["Carteira de trabalho", "Convites", "Verificação", "RG e CNH", "Procuração", "Motivos para recusar"], Documents),
  row("arquivos", "Pessoas", "Arquivos e guarda", "disk", "Onde ficam e por quanto tempo", ["Armazenamento", "Cloudflare", "LGPD", "Apagar documentos", "Prazo de guarda", "Tamanho do arquivo", "Anexos", "Espaço", "Registros de acesso", "Dados de uso", "Cadastro abandonado", "Exclusão da conta"], Files),
  row("espaco", "Pessoas", "Espaço dos arquivos", "chart", "Quanto ocupa e quanto sobra", ["Gigas", "GB", "Limite", "Armazenamento cheio", "Fotos", "Comprovantes"], Space),
  row("cursos", "Pessoas", "Cursos", "book", "O que a pessoa lê e as turmas", ["Lugares por turma", "Cancelar inscrição", "Treinamento", "Turma", "Texto do curso", "Criar curso"], Courses),
  row("seguro", "Pessoas", "Seguro de acidentes", "shield", "O que cobre e como acionar", ["Seguradora", "Apólice", "Acidente", "Cobertura"], Cover),
  row("pontuacao", "Pessoas", "Pontuação e conquistas", "gift", "Como a nota é feita", ["Pesos", "Metas", "Confiança", "Pontual", "Nota", "Medalhas", "Presença"], Score),
  row("comunidade", "Pessoas", "Comunidade", "team", "Quem publica e o que pode", ["Publicações", "Denúncias", "Moderação", "Combinados", "Dicas da equipe", "Mural"], Community),
  row("avisos", "Textos e listas", "E-mails e avisos", "bell", "O que o sistema envia", ["E-mail", "Aviso no celular", "Mensagem", "Notificação", "Comprovante", "Fatura em papel"], Notices),
  row("textos", "Textos e listas", "Termos e dúvidas", "help", "O que as pessoas leem e aceitam", ["Termos de uso", "Privacidade", "Perguntas frequentes", "FAQ", "Contrato"], Texts),
  row("listas", "Textos e listas", "Motivos e listas", "menu", "As opções que aparecem para escolher", ["Motivos", "Benefícios", "Tamanho da camiseta", "O que a loja oferece", "Aviso de toda missão", "Tipo de gasto"], Lists),
  row("contatos", "Textos e listas", "Contatos e empresa", "phone", "WhatsApp, e-mail e dados da empresa", ["WhatsApp", "Telefone", "CNPJ", "Rodapé", "Zap", "Instagram", "Facebook", "Razão social", "Encarregado dos dados"], Contacts),
  row("prazos", "Equipe", "Prazos da equipe", "clock", "Até quando responder cada fila", ["Prazo do suporte", "Prazo de cadastro", "Prazo de documento", "Atrasado"], Deadlines),
  row("partes", "Equipe", "Partes ligadas e desligadas", "settings", "Cursos, seguro, Comunidade e mais", ["Desligar cursos", "Desligar antecipação", "Desligar Comunidade", "Camiseta", "Seguro"], ruleTopic("partes")),
  row("donos", "Equipe", "Quem entra no painel", "user", "Dar acesso, desativar e escolher donos", ["Dono", "Donos do painel", "Novo acesso", "Convidar", "Desativar acesso", "Outro admin", "Quem pode ligar a Efí", "Equipe", "Permissão"], Owners),
  row("historico", "Equipe", "Histórico de mudanças", "back", "Quem mudou, quando e por quê", ["Versões", "Voltar uma regra", "Desfazer mudança", "Quem mudou"], History),
];
export const TOPICS = ALL.filter((t) => t.Panel);
export const PANELS = Object.fromEntries(TOPICS.map((t) => [t.id, t.Panel]));
