/** Salva um texto como arquivo no aparelho. */
export default function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60000); // o iPhone pergunta antes de baixar; apagar logo deixava o arquivo vazio
}
