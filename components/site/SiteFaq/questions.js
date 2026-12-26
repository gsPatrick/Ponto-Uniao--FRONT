import { fill } from "@/lib/regras-agora";
import { duvidasDe } from "@/lib/regras-texto/frases";
import QUESTIONS from "@/lib/regras-texto/textos/duvidas";
import * as rules from "@/lib/rules";

/** As dúvidas do painel, com as regras de agora. Pergunta sobre parte desligada sai inteira. */
export default {
  get trabalhar() { return fill(duvidasDe(QUESTIONS.trabalhar, rules)); },
  get empresa() { return fill(duvidasDe(QUESTIONS.empresa, rules), true); },
};
