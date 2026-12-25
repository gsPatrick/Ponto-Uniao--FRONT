/** Regras de arquivo enviado, iguais em toda tela. */
export const ACCEPT = "image/png,image/jpeg,image/webp,application/pdf";
const BIGGEST = 10e6;
/** Texto do problema, ou vazio se o arquivo serve. */
export function fileError(f) {
  if (!ACCEPT.split(",").includes(f.type)) return "Escolha uma foto JPG ou PNG, ou um PDF.";
  return f.size > BIGGEST ? "O arquivo passa de 10 MB. Escolha um menor." : "";
}
export const fileSize = (n) => (n < 1e6 ? `${Math.ceil(n / 1000)} KB` : `${(n / 1e6).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} MB`);
