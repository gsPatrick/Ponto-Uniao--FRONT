"use client";
/**
 * AdminFrame: a mesma moldura das outras áreas, só para quem entrou como admin.
 * Quem não entrou vai para a própria área ou para a entrada, sem ver nada daqui.
 * Isto é só a tela: quem protege os dados é a API, que confere a conta em cada pedido.
 */
import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/app/AppShell/AppShell";
import Wait from "@/components/app/Wait/Wait";
import useAdminHome from "@/hooks/useAdminHome";
import { menuCounts } from "@/lib/admin/menu";
import { waiting } from "@/lib/admin/queues";
import { Filas } from "@/hooks/useFilas";
import { hasSession, route } from "@/lib/apps";

const OTHERS = ["empresa", "autonomo"];

export default function AdminFrame({ children }) {
  const [inside, setInside] = useState(false);
  useEffect(() => {
    const look = () => {
      if (hasSession("admin")) return setInside(true);
      const own = OTHERS.find(hasSession);
      window.location.replace(own ? `/${own}` : route("/entrar"));
    };
    look();
  }, []);
  return inside ? <Inside>{children}</Inside> : <Wait />;
}
function Inside({ children }) {
  const { filas } = useAdminHome(), counts = useMemo(() => ({ ...menuCounts(filas), "/admin": waiting(filas) }), [filas]);
  return <Filas.Provider value={filas}><AppShell area="admin" counts={counts}>{/* Um bloco só: a moldura larga estica a segunda parte da página, e as do admin têm várias. */}<div>{children}</div></AppShell></Filas.Provider>;
}
