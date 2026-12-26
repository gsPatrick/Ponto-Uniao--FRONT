/** Enviar um documento. Na demonstração, só a situação fica guardada; com a API, o arquivo vai para a equipe. */
import { mustSave } from "@/services/account";
import { link } from "@/services/live/ligar";

/** doc: qual documento. file: o File, ou o que FilePick e PhotoPick entregam. mark: guarda a situação neste aparelho. swap: troca um que já valia. */
export const sendDocument = link("sendDocument", (doc, file, mark) => mustSave(mark()));
