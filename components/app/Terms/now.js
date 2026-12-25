import { LEGAL_CHANGES, LEGAL_VERSION } from "@/lib/legal/meta";

/** Os termos que valem agora: os que o servidor pede ou, sem resposta dele, os do aplicativo. */
export const termsNow = (settings, area) => ({ version: settings.termos?.versao || LEGAL_VERSION, changes: settings.termos?.mudancas || LEGAL_CHANGES[area] });
export const owesTerms = (settings, area) => settings.aceite !== termsNow(settings, area).version;
