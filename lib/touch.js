import { inApp } from "@/lib/apps";
import { adminStore, companyStore, workerStore } from "@/services/settings";

const chosen = () => ({ empresa: companyStore, admin: adminStore }[window.location.pathname.split("/")[1]] || workerStore).get();

/** Toque curto de confirmação. O iPhone não deixa o navegador vibrar: lá não acontece nada. */
export const buzz = (ms = 12) => { try { if (chosen().vibrar) navigator.vibrate?.(ms); } catch {} };

/** Número no ícone do aplicativo, onde o aparelho permite. */
export const badge = (n) => { if (inApp()) try { (n && chosen().numero ? navigator.setAppBadge?.(n) : navigator.clearAppBadge?.())?.catch(() => {}); } catch {} };
