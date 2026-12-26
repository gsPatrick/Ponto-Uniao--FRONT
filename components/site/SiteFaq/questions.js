import { fill, textoDe } from "@/lib/regras-agora";
import { duvidasDe } from "@/lib/regras-texto/frases";
import QUESTIONS from "@/lib/regras-texto/textos/duvidas";
import * as rules from "@/lib/rules";

/** As dúvidas do painel, com as regras de agora. Pergunta sobre parte desligada sai inteira. */
export default {
  get trabalhar() { return fill(duvidasDe(textoDe("duvidas", QUESTIONS).trabalhar, rules)); },
  get empresa() { return fill(duvidasDe(textoDe("duvidas", QUESTIONS).empresa, rules), true); },
};
