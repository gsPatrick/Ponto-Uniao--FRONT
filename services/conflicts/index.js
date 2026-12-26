/** ação: [código, mensagem, status]. São as respostas que a API dá de verdade quando a situação mudou. */
import acesso from "./acesso";
import trabalho from "./trabalho";
import ganhos from "./ganhos";
import missoes from "./missoes";
import empresa from "./empresa";
import ajustes from "./ajustes";
import admin from "./admin";

const CONFLICTS = { ...acesso, ...trabalho, ...ganhos, ...missoes, ...empresa, ...ajustes, ...admin };
export default CONFLICTS;
