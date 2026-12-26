export const EMAIL_MAX = 80;
export const PASSWORD_MAX = 200;
/** Igual à API: uma arroba só, um ponto depois dela e até 80 letras. */
export const isEmail = (v) => v.trim().length <= EMAIL_MAX && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());
export const PASSWORD_MIN = 8;
export const isPassword = (v) => v.length >= PASSWORD_MIN && v.length <= PASSWORD_MAX;
export const isName = (v) => v.trim().length >= 3;

export const digits = (v) => v.replace(/\D/g, "");
/** Encaixa os números em um formato: mask("99.999", v). */
const mask = (shape, v) => {
  const n = digits(v);
  let i = 0;
  let out = "";
  for (const c of shape) {
    if (i >= n.length) break;
    out += c === "9" ? n[i++] : c;
  }
  return out;
};
export const maskCpf = (v) => mask("999.999.999-99", v);
export const maskCep = (v) => mask("99999-999", v);
export const maskDate = (v) => mask("99/99/9999", v);
export const maskPhone = (v) => mask(digits(v).length > 10 ? "(99) 99999-9999" : "(99) 9999-9999", v);

/** Confere os dois dígitos finais. Diz que o número existe, não que é da pessoa. */
export function isCpf(v) {
  const n = digits(v);
  if (n.length !== 11 || /^(\d)\1+$/.test(n)) return false;
  const check = (size) => {
    const sum = [...n.slice(0, size)].reduce((t, d, i) => t + d * (size + 1 - i), 0);
    return ((sum * 10) % 11) % 10;
  };
  return check(9) === Number(n[9]) && check(10) === Number(n[10]);
}
/** Só o meio aparece: •••.982.247-•• */
export const isHiddenCpf = (v) => /^•{3}\.\d{3}\.\d{3}-•{2}$/.test(v);
export const hideCpf = (v) => (isHiddenCpf(v) ? v : maskCpf(v).replace(/^\d{3}/, "•••").replace(/\d{2}$/, "••"));
/** Fixo ou celular, com DDD. */
export const isPhone = (v) => /^[1-9]{2}\d{8,9}$/.test(digits(v));
export const isMobile = (v) => /^[1-9]{2}9\d{8}$/.test(digits(v));
export const isCep = (v) => digits(v).length === 8;
export const isFullName = (v) => v.trim().split(/\s+/).filter((w) => w.length > 1).length >= 2;
export const ADULT = 18;
/** Idade a partir de dd/mm/aaaa; NaN se a data não existe. */
export function ageOf(v) {
  const [d, m, y] = v.split("/").map(Number);
  const date = new Date(y, m - 1, d);
  if (v.length !== 10 || y < 1900 || date.getDate() !== d || date.getMonth() !== m - 1) return NaN;
  const now = new Date();
  const before = now.getMonth() < m - 1 || (now.getMonth() === m - 1 && now.getDate() < d);
  return now.getFullYear() - y - (before ? 1 : 0);
}
const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
export const isUf = (v) => UFS.includes(v);
/** Chave Pix aleatória: 32 letras e números em cinco blocos. */
export const isRandomKey = (v) => /^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(v.trim());

const plainCnpj = (v) => v.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 14);
/** 00.000.000/0000-00. Desde julho de 2026 os 12 primeiros podem ter letras. */
export const maskCnpj = (v) => {
  const n = plainCnpj(v);
  return [n.slice(0, 2), n.slice(2, 5), n.slice(5, 8)].filter(Boolean).join(".") + (n.length > 8 ? `/${n.slice(8, 12)}` : "") + (n.length > 12 ? `-${n.slice(12)}` : "");
};
export function isCnpj(v) {
  const n = plainCnpj(v);
  if (!/^[A-Z0-9]{12}\d{2}$/.test(n) || /^(.)\1+$/.test(n)) return false;
  const check = (size) => {
    const sum = [...n.slice(0, size)].reduce((t, c, i) => t + (c.charCodeAt(0) - 48) * (((size - 1 - i) % 8) + 2), 0);
    return sum % 11 < 2 ? 0 : 11 - (sum % 11);
  };
  return check(12) === Number(n[12]) && check(13) === Number(n[13]);
}
export { plainCnpj };
