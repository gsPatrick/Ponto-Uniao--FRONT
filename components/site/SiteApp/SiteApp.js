"use client";
/**
 * SiteApp: baixar o aplicativo, com um caminho para cada aparelho.
 *
 * Lugar:     logo depois da abertura, em um painel laranja que ocupa a tela.
 * Imagem:    a tela de um celular com um lugar vago. Ao instalar, o ícone cai nele.
 * Driver:    o botão. Android instala na hora; no iPhone abre o passo a passo;
 *            no computador, a câmera do celular lê o QR Code.
 * Estados:   convite → instalando → instalado. Dentro do aplicativo, só abre a área.
 * page:      a seção é a página inteira (/autonomo/baixar), com o título principal.
 * Tablet:    duas colunas, como no computador
 * Mobile:    título, botão e a parte de baixo do celular, tudo em uma tela. Janela
 *            estreita no computador também usa o botão: ali o QR Code não ajuda
 */
import { useEffect, useState } from "react";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import Segmented from "@/components/molecules/Segmented/Segmented";
import InstallGuide from "@/components/organisms/InstallGuide/InstallGuide";
import useInstall from "@/hooks/useInstall";
import useMedia from "@/hooks/useMedia";
import useReveal from "@/hooks/useReveal";
import { APPS } from "@/lib/apps";
import { QR_LINK_SIDE, qrLink } from "@/lib/qr";
import styles from "./SiteApp.module.css";

const SIDES = [{ id: "autonomo", name: "Quero trabalhar" }, { id: "empresa", name: "Sou empresa" }];
const TEXT = {
  autonomo: "Veja as missões, faça o check-in e acompanhe o seu Pix, direto da tela inicial.",
  empresa: "Publique missões, veja quem chegou e confirme as horas, direto da tela inicial.",
};
/** Tela inicial de 4 por 5. O lugar do aplicativo fica onde o polegar alcança. */
const SLOTS = 20;
const FREE = 13;

export default function SiteApp({ side = "autonomo", page = false }) {
  const [section, seen] = useReveal();
  const [id, setId] = useState(side);
  const [guide, setGuide] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState(null);
  const { device, ready, status, install } = useInstall(id);
  const app = APPS[id];
  const narrow = useMedia("(max-width: 860px)");
  const done = status === "done";
  const Title = page ? "h1" : "h2";

  useEffect(() => { setQr(qrLink(window.location.origin + app.path)); setCopied(false); }, [app.path]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(window.location.origin + app.path); setCopied(true); } catch { setCopied(false); }
  };
  // O iPhone instala a partir da página do aplicativo, não do site.
  const start = () => (ready ? install() : device === "ios" && !page ? window.location.assign(`${app.path}?passos`) : setGuide(true));
  useEffect(() => { if (page && new URLSearchParams(window.location.search).has("passos")) setGuide(true); }, [page]);

  return (
    <section ref={section} id="aplicativo" className={`${styles.section} ${styles[id]} ${seen ? "" : styles.wait} ${done ? styles.done : ""}`}>
      <div className={styles.panel}>
      <div className={styles.copy}>
        <Title className={styles.title}>{done ? "Pronto. Ele já está no lugar." : "Leve o Ponto União no bolso."}</Title>
        <div className={styles.picker}><Segmented label="Qual aplicativo" options={SIDES} value={id} onChange={setId} /></div>
        <p className={styles.text}>{TEXT[id]}</p>

        <div className={styles.get}>
          {device === "app" ? <Button href={app.home}>Abrir minha área</Button>
            : done ? <p className={styles.where} role="status">{device === "computador" ? `Procure “${app.name}” nos aplicativos deste computador.` : `Procure o ícone “${app.short}” na tela inicial.`}</p>
            : device === "computador" && !narrow ? (
              <>
                {qr && <svg className={styles.qr} viewBox={`0 0 ${QR_LINK_SIDE} ${QR_LINK_SIDE}`} shapeRendering="crispEdges" role="img" aria-label="QR Code para baixar no celular"><rect width={QR_LINK_SIDE} height={QR_LINK_SIDE} /><path d={qr} /></svg>}
                <div className={styles.how}>
                  <p><strong>{qr ? "Aponte a câmera do celular" : "Abra no celular"}</strong><span>{qr ? "A página abre e o botão de baixar aparece." : `Abra ${window.location.host}${app.path} no navegador.`}</span></p>
                  {ready || status === "loading"
                    ? <Button className={styles.other} status={status} onClick={install}><Icon name="download" />Instalar neste computador</Button>
                    : !page && <Button className={styles.other} href={app.path}>Ir para a página<Icon name="arrow" /></Button>}
                </div>
              </>
            )
            : <Button className={styles.main} status={status} onClick={start}><Icon name="download" size={24} />Baixar o aplicativo</Button>}
        </div>
        <p className={styles.note}>Grátis. Funciona em iPhone, Android e computador.</p>
      </div>

      <div className={styles.stage} aria-hidden="true">
        <div className={styles.phone}>
          <div className={styles.screen}>
            {Array.from({ length: SLOTS }, (_, i) => i === FREE ? (
              <span key="app" className={styles.free}>
                <svg key={id + done} viewBox="0 0 64 64" className={styles.app}>
                  <rect width="64" height="64" rx="15" />
                  <g transform="translate(9 8.5) scale(.72)"><path d="M14 24v10a18 18 0 0 0 36 0V24" /><circle cx="32" cy="18" r="9" /></g>
                </svg>
                <span className={styles.label}>{app.short}</span>
              </span>
            ) : <span key={i} className={styles.slot} style={{ "--i": i }} />)}
          </div>
        </div>
      </div>
      </div>

      {guide && <InstallGuide device={device} ready={ready} onInstall={install} copied={copied} onCopy={copy} onClose={() => setGuide(false)} />}
    </section>
  );
}
