import { SITE } from "@/lib/siteTexts";

const HREF = { aplicativo: "/#aplicativo", trabalhar: "/#trabalhar", empresas: "/#empresas", escala: "/#escala", como: "/#como-funciona", funcoes: "/#funcoes", conta: "/#conta-propria", duvidas: "/#duvidas" };

/** Links para as partes da página: [endereço, nome]. */
export const linksOf = (ids) => ids.map((id) => [HREF[id], SITE.menu[id]]);
