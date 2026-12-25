/** Roda uma vez quando o servidor liga: começa a enviar os avisos com hora marcada. */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") (await import("./lib/push/agenda")).start();
}
