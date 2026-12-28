"use client";
/** OldApp: esta versão parou de funcionar com o servidor. Só sai daqui atualizando. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Lost from "@/components/app/Lost/Lost";
import { LIVE } from "@/lib/api";
import useSettings from "@/hooks/useSettings";
import { needNet } from "@/lib/notify";

const PATIENCE = 8000; // procurar a versão nova não pode prender a pessoa aqui

export default function OldApp({ area }) {
  const [, save] = useSettings();
  const [busy, setBusy] = useState(false);
  const update = async () => {
    if (!needNet()) return;
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker?.getRegistration(`/${area}`);
      await Promise.race([reg?.update(), new Promise((r) => setTimeout(r, PATIENCE))]);
    } catch {} // sem a busca, recarregar ainda traz o que há de mais novo
    window.location.reload();
  };
  return (
    <Lost inside title="Atualize para continuar." text="Esta versão do aplicativo é antiga e parou de funcionar. Nada do que você fez se perdeu. Se esta tela voltar, feche o aplicativo e abra de novo.">
      <Button status={busy ? "loading" : "idle"} onClick={update}>Atualizar agora</Button>
      {!LIVE && <Button variant="quiet" onClick={() => save("appMinimo", "")}>Sair da simulação</Button>}
    </Lost>
  );
}
