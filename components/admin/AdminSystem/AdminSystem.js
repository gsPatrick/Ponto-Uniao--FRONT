"use client";
/** Sistema: as configurações do que vale para as pessoas e as empresas, com o mesmo desenho de Configurações. */
import Settings from "@/components/app/Settings/Settings";
import { PANELS, TOPICS } from "./topics";

const DOOR = { section: "Só para você", href: "/admin/configuracoes", icon: "settings", name: "Configurações", text: "Seu acesso, seus avisos e a aparência" };
export default function AdminSystem() {
  return <Settings title="Sistema" topics={TOPICS} tops={PANELS} first={TOPICS[0].id} hint="Nada encontrado. Tente outra palavra, como “taxa” ou “prazo”." door={DOOR} />;
}
