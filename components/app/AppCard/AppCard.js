"use client";
/** Situação do aplicativo neste aparelho: instalado ou não, e a versão. */
import { useState } from "react";
import dynamic from "next/dynamic";
import Button from "@/components/atoms/Button/Button";
import Link from "next/link";
import { useShell } from "@/components/app/AppShell/AppShell";
import useInstall from "@/hooks/useInstall";
import useOnline from "@/hooks/useOnline";
import { APPS } from "@/lib/apps";
import copyText from "@/lib/copy";
import { notify } from "@/lib/notify";
import styles from "./AppCard.module.css";

const InstallGuide = dynamic(() => import("@/components/organisms/InstallGuide/InstallGuide"), { ssr: false });

export default function AppCard() {
  const { area } = useShell();
  const { device, ready, status, install } = useInstall(area);
  const [steps, setSteps] = useState(false);
  const online = useOnline();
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
  const [icon, own] = [<img key="i" src={`/icones/${area}-192.png`} alt="" width={72} height={72} />, area === "admin"];
  // O do admin instala daqui mesmo: o site público não fala dele. E ele não guarda telas no aparelho.
  if (own) return (
    <section className={styles.card}>
      {icon}
      <p><strong>{app.short}</strong>{inside ? "Instalado neste aparelho. Abre sempre na versão mais nova." : ready || device !== "computador" ? "Você está no navegador. O aplicativo abre direto da tela inicial." : "Para instalar, abra no Chrome ou no Edge e toque no ícone de instalar, na barra de endereço."}</p>
      {!inside && (ready ? <Button status={status} onClick={install}>Instalar</Button> : device !== "computador" && <Button onClick={() => setSteps(true)}>Ver como instalar</Button>)}
      {steps && <InstallGuide device={device} ready={ready} onInstall={install} onCopy={async () => notify(await copyText(window.location.origin + app.home) ? "Endereço copiado." : `Não deu para copiar. O endereço é ${window.location.host}.`)} onClose={() => setSteps(false)} />}
    </section>
  );
  return (
    <section className={styles.card}>
      {icon}
      <p><strong>{app.short}</strong>{inside ? "Instalado neste aparelho. As versões novas entram sozinhas." : "Você está no navegador. O aplicativo abre direto da tela inicial."}</p>
      {inside ? <Button variant="secondary" status={busy ? "loading" : "idle"} disabled={!online} onClick={look}>Procurar atualização</Button>
        : <Button as={Link} href={app.path}>Baixar o aplicativo</Button>}
    </section>
  );
}
