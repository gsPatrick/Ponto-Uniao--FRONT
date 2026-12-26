/** Os números que a empresa vê em Regras. */
import { ACCESS, can } from "@/lib/company";
import { feeName, feeOf, withFee } from "@/lib/fee";
import { exceptions } from "@/lib/regras-agora";
import empresa from "@/lib/regras-texto/empresa";

const EXAMPLE = 80;
const POWERS = ["publicar", "horas", "avaliar", "dinheiro", "conta", "pessoas"];
const ROLES = Object.entries(ACCESS).map(([id, [name]]) => ({ id, name, can: POWERS.filter((p) => can({ quem: id, gestores: [{ id, papel: id }] }, p)) }));
export default (r) => empresa({ ...r, EXCEPTIONS: exceptions(r), ROLES, FEE_NAME: feeName(), FEE_EXAMPLE: [EXAMPLE, feeOf(EXAMPLE, r.COMPANY_FEE), withFee(EXAMPLE, r.COMPANY_FEE)] });
