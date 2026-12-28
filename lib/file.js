/** Regras de arquivo enviado, iguais em toda tela. O tamanho é do painel. */
import { FILE_MB } from "@/lib/rules";

export const ACCEPT = "image/png,image/jpeg,image/webp,application/pdf";
/** "até 10 MB". Lido na hora: a regra pode mudar com a tela aberta. */
export const upTo = () => `até ${FILE_MB} MB`;
/** Texto do problema, ou vazio se o arquivo serve. */
export function fileError(f) {
  if (!ACCEPT.split(",").includes(f.type)) return "Escolha uma foto JPG ou PNG, ou um PDF.";
  return f.size > FILE_MB * 1024 * 1024 ? `O arquivo passa de ${FILE_MB} MB. Escolha um menor.` : "";
}
/** Espaço ocupado: passa para GB quando chega lá. */
export const space = (n) => (n < 1e9 ? fileSize(n) : `${(n / 1e9).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} GB`);
export const fileSize = (n) => (n < 1e6 ? `${Math.ceil(n / 1000)} KB` : `${(n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`);
