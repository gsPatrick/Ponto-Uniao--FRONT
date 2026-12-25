/** Diz logo o que falta, em vez de falhar em cada tela. */
export default async function siteNoAr(config) {
  const { baseURL } = config.projects[0].use;
  const r = await fetch(`${baseURL}/entrar`, { signal: AbortSignal.timeout(60_000) }).catch(() => null);
  if (!r?.ok) throw new Error(`O site não respondeu em ${baseURL} (${r?.status ?? "sem resposta"}). Ligue com "npm run dev" e rode de novo.`);
}
