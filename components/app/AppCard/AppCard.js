"use client";
/** Situação do aplicativo neste aparelho: instalado ou não, e a versão. */
import { useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Link from "next/link";
import { useShell } from "@/components/app/AppShell/AppShell";
import useInstall from "@/hooks/useInstall";
import useOnline from "@/hooks/useOnline";
import { APPS } from "@/lib/apps";
import { notify } from "@/lib/notify";
import { isOld } from "@/components/app/OldApp/version";
import useSettings from "@/hooks/useSettings";
import styles from "./AppCard.module.css";

export default function AppCard() {
  const { area } = useShell();
  const { device } = useInstall(area);
  const online = useOnline();
  const [{ appMinimo }] = useSettings();
  const [busy, setBusy] = useState(false);
  const app = APPS[area];
  const look = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker?.getRegistration(`/${area}`);
      if (!reg || process.env.NODE_ENV !== "production") notify("A atualização funciona na versão publicada.");
      else {
        await reg.update();
        notify(reg.installing || reg.waiting ? "Versão nova chegando. Ela entra sozinha." : "Você já tem a versão mais nova.");
      }
    } catch { notify("Não deu para procurar agora. Tente de novo."); }
    setBusy(false);
  };
  if (!device) return null;
  const inside = device === "app";
  const old = isOld(appMinimo);
  return (
    <section className={styles.card}>
      <img src={`/icones/${area}-192.png`} alt="" width={72} height={72} />
      <p><strong>{app.short}</strong>{old ? "Esta versão é antiga e parou de funcionar. Atualize para continuar." : inside ? "Instalado neste aparelho. As versões novas entram sozinhas." : "Você está no navegador. O aplicativo abre direto da tela inicial."}</p>
      {old ? <Button onClick={() => window.location.reload()}>Atualizar agora</Button> : inside ? <Button variant="secondary" status={busy ? "loading" : "idle"} disabled={!online} onClick={look}>Procurar atualização</Button>
        : <Button as={Link} href={app.path}>Baixar o aplicativo</Button>}
    </section>
  );
}
