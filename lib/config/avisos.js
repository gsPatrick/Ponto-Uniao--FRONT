/**
 * Os canais que a equipe deixou ligados em cada escolha de Configurações, no formato de GET /v1/config (avisos). Só canais, sem textos.
 * `obrigatorio`: tem aviso de segurança, dinheiro ou dados pessoais. Esse fica no sino mesmo com o sino ou a escolha desligados.
 */
export const CANAIS = ["sino", "celular", "email"]; // o WhatsApp entra quando houver por onde enviar
const escolha = (obrigatorio, canais = CANAIS) => ({ canais, obrigatorio });
export const AVISOS = {
  autonomo: { canais: CANAIS, escolhas: { lembrete: escolha(false), pagamentos: escolha(true), perto: escolha(false), comunidade: escolha(false, ["sino"]) } },
  empresa: { canais: CANAIS, escolhas: { vagas: escolha(false), chegadas: escolha(false), horas: escolha(true), faturas: escolha(true) } },
};
const canais = (v, base) => (Array.isArray(v) ? CANAIS.filter((c) => v.includes(c)) : base);
export const arrumarAvisos = (v) => Object.fromEntries(Object.entries(AVISOS).map(([area, a]) => [area, {
  canais: canais(v?.[area]?.canais, a.canais),
  escolhas: Object.fromEntries(Object.entries(a.escolhas).map(([id, e]) => { const x = v?.[area]?.escolhas?.[id]; return [id, { canais: canais(x?.canais, e.canais), obrigatorio: typeof x?.obrigatorio === "boolean" ? x.obrigatorio : e.obrigatorio }]; })),
}]));

/** A equipe deixou algum aviso desta escolha neste canal? Escolha que não está na lista não depende da equipe. */
export const temCanal = (avisos, area, id, canal) => { const e = avisos[area]?.escolhas[id]; return !e || e.canais.includes(canal); };
/** A escolha ainda serve para alguma coisa? Sem canal nenhum, ela some de Configurações. */
export const existe = (avisos, area, id) => { const e = avisos[area]?.escolhas[id]; return !e || e.canais.length > 0; };
/** Este aviso aparece no sino? Mesma conta da API: `fixo` passa por cima do que a pessoa desligou, nunca do que a equipe desligou. */
export const noSino = (avisos, area, settings, id, fixo = false) => (!id || temCanal(avisos, area, id, "sino")) && (fixo || (!!settings.canalApp && (!id || !!settings[id])));
