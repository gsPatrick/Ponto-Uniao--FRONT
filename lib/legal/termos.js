/** O texto fica em lib/regras-texto/textos/termos.js, igual ao da API. Aqui ele ganha os números das regras de agora. */
import { live } from "@/lib/regras-agora";
import texto from "@/lib/regras-texto/textos/termos";

export default live(texto, "termos");
