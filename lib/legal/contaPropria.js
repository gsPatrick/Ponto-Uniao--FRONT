/** O texto fica em lib/regras-texto/textos/conta-propria.js, igual ao da API. Aqui ele ganha os números das regras de agora. */
import { live } from "@/lib/regras-agora";
import texto from "@/lib/regras-texto/textos/conta-propria";

export default live(texto, "contaPropria");
