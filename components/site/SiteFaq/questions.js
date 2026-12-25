/** As dúvidas com os números das regras de agora. O texto fica em lib/regras-texto/textos/duvidas.js, igual ao da API. */
import { fill } from "@/lib/regras-agora";
import QUESTIONS from "@/lib/regras-texto/textos/duvidas";

/** Lido a cada tela: regra trocada no painel aparece sem recarregar. */
export default {
  get trabalhar() { return fill(QUESTIONS.trabalhar); },
  get empresa() { return fill(QUESTIONS.empresa, true); },
};
