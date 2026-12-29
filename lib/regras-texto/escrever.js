/** Números das regras em palavras, para qualquer valor que a equipe escolher. Pasta igual nos dois lados: FRONT/lib/regras-texto e API/src/config/regras-texto. */
const SEMANA = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const numero = (n) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
export const conta = (n, um, varios) => `${numero(n)} ${n === 1 ? um : varios}`;
export const dias = (n) => conta(n, "dia", "dias");
/** "10 a 15 dias"; iguais, "10 dias". */
export const prazo = (de, ate) => (de === ate ? dias(ate) : `${numero(de)} a ${dias(ate)}`);
/** "no máximo 3 missões seguidas"; com 1, "no máximo 1 missão, sem repetir em seguida". */
export const seguidas = (n) => (n === 1 ? "1 missão, sem repetir em seguida," : `${numero(n)} missões seguidas`);
/** "dos últimos 30 dias". */
export const janela = (n) => (n === 1 ? "do último dia" : `dos últimos ${numero(n)} dias`);
export const missoes = (n) => conta(n, "missão", "missões");
/** 1 → "um dia inteiro": a pausa que recomeça a conta das missões seguidas. */
export const folga = (n) => (n === 1 ? "um dia inteiro" : `${numero(n)} dias inteiros`);
/** 0.5 → "30 minutos"; 2 → "2 horas"; 1.5 → "1 hora e 30 minutos". */
export function horas(n) {
  const min = Math.round(n * 60);
  const [h, m] = [Math.floor(min / 60), min % 60];
  return [h && conta(h, "hora", "horas"), m && conta(m, "minuto", "minutos")].filter(Boolean).join(" e ") || "0 minutos";
}
/** Para o desenho, onde cabe pouco: "12h", "30 min", "1h30". */
export const horasCurtas = (n) => { const min = Math.round(n * 60); return min < 60 ? `${min} min` : `${Math.floor(min / 60)}h${min % 60 ? String(min % 60).padStart(2, "0") : ""}`; };
/** Suspensão curta em horas, longa em dias: 1 → "24 horas"; 7 → "7 dias". */
export const suspensao = (n) => (n <= 3 || !Number.isInteger(n) ? horas(n * 24) : dias(n));
export const reais = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const porcento = (n) => `${numero(n)}%`;
export const lista = (itens) => itens.join(", ").replace(/, ([^,]*)$/, " e $1");
/** O dia do repasse: "sexta", "toda sexta", "na sexta", "da sexta"; "sábado", "todo sábado", "no sábado", "do sábado". */
export function diaDaSemana(n) {
  const nome = SEMANA[n];
  const ele = n === 0 || n === 6;
  return { nome, todo: `${ele ? "todo" : "toda"} ${nome}`, no: `${ele ? "no" : "na"} ${nome}`, do: `${ele ? "do" : "da"} ${nome}`, o: `${ele ? "o" : "a"} ${nome}` };
}
/** O que acontece com o Pix da semana quando o dia cai em feriado nacional. */
export const pixNoFeriado = (v) => (v === "manter" ? "Em feriado, o dia não muda." : `Se for feriado, cai no ${v === "antes" ? "dia útil anterior" : "próximo dia útil"}.`);
/** "Confirme entre 12 e 2 horas antes" ou, com outras unidades, "entre 1 hora e 30 minutos". */
export const entre = (de, ate) => (de >= 1 && ate >= 1 && Number.isInteger(de) ? `entre ${numero(de)} e ${horas(ate)}` : `entre ${horas(de)} e ${horas(ate)}`);
/** "12.345.678/0001-90", também com letras. */
export const cnpjEscrito = (n = "") => n.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, "$1.$2.$3/$4-$5");
/** "5511987654321" → "(11) 98765-4321"; "08001234567" → "0800 123 4567". */
export function telefoneEscrito(n = "") {
  if (n.startsWith("0800")) return n.replace(/^(0800)(\d{3})(\d+)$/, "$1 $2 $3");
  return n.replace(/^55(?=\d{10,11}$)/, "").replace(/^(\d{2})(\d{4,5})(\d{4})$/, "($1) $2-$3");
}
/** Só o que foi preenchido: "pelo WhatsApp (11) 98765-4321 ou pelo e-mail ajuda@…, de segunda a sexta". Sem nada, vazio. */
export function contatoEscrito({ whatsapp, telefone, email, horario } = {}) {
  const meios = [whatsapp && `pelo WhatsApp ${telefoneEscrito(whatsapp)}`, telefone && `pelo telefone ${telefoneEscrito(telefone)}`, email && `pelo e-mail ${email}`].filter(Boolean);
  return meios.length ? `${meios.join(", ").replace(/, ([^,]*)$/, " ou $1")}${horario ? `, ${horario}` : ""}` : "";
}
