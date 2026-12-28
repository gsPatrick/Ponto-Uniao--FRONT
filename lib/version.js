/** O arquivo publicado traz a versão. Resposta estranha não é versão nova. */
export const newer = (file, mine) => { const v = /VERSION = "([0-9a-f]{8})"/.exec(file)?.[1]; return v && mine && v !== mine ? v : ""; };
