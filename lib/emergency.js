/** Telefones de emergência. A fonte é services/config.js. A lista é sempre a mesma e troca por dentro: leia na hora de mostrar. */
import { configNow, onConfig } from "@/services/config";

const EMERGENCY = [...configNow().suporte.emergencia];
onConfig(() => EMERGENCY.splice(0, EMERGENCY.length, ...configNow().suporte.emergencia));
export default EMERGENCY;
