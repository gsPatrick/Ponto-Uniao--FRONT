import { legalSince, LEGAL_VERSION } from "@/lib/legal/meta";

/** Os termos que valem agora: os que o servidor pede ou, sem resposta dele, os do aplicativo. `changes`: só o que mudou depois do que a pessoa aceitou. */
export const termsNow = (settings, area) => ({ version: settings.termos?.versao || LEGAL_VERSION, changes: settings.termos?.mudancas || legalSince(area, settings.aceite) });
export const owesTerms = (settings, area) => settings.aceite !== termsNow(settings, area).version;
