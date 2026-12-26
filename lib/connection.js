/** Rede sem custo: Wi-Fi ou cabo. Sem a informação, é falso. */
export const onWifi = (connection) => ["wifi", "ethernet"].includes(connection?.type);
