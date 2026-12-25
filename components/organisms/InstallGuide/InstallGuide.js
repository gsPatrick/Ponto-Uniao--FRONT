"use client";
/** Passo a passo para quando o aparelho não instala com um toque. Três passos, um desenho em cada. */
import Button from "@/components/atoms/Button/Button";
import Sheet from "@/components/molecules/Sheet/Sheet";
import styles from "./InstallGuide.module.css";

const Dots = () => <svg viewBox="0 0 48 48"><circle cx="24" cy="12" r="4" /><circle cx="24" cy="24" r="4" /><circle cx="24" cy="36" r="4" /></svg>;
const Share = () => <svg viewBox="0 0 48 48" className={styles.line}><path d="M24 29V7M16 14l8-8 8 8M16 20h-5v21h26V20h-5" /></svg>;
const Add = () => <svg viewBox="0 0 48 48" className={styles.line}><rect x="8" y="8" width="32" height="32" rx="8" /><path d="M24 17v14M17 24h14" /></svg>;
const Mark = () => <svg viewBox="4 4 56 56" className={styles.mark}><path d="M14 24v10a18 18 0 0 0 36 0V24" /><circle cx="32" cy="18" r="9" /></svg>;

const GUIDES = {
  ios: [
    [Share, "Toque em Compartilhar", "É o quadrado com a seta para cima. Se ele não aparecer, toque antes nos três pontos."],
    [Add, "Escolha “Adicionar à Tela de Início”", "Role a lista se precisar."],
    [Mark, "Toque em Adicionar", "Se aparecer “Abrir como App da Web”, deixe ligado."],
  ],
  android: [
    [Dots, "Abra o menu do navegador", "São os três pontos ou as três linhas, no canto da tela."],
    [Add, "Escolha “Instalar aplicativo”", "Em alguns celulares, o nome é “Adicionar à tela inicial”."],
    [Mark, "Confirme em Instalar", "O ícone aparece junto dos seus outros aplicativos."],
  ],
  dentro: [
    [Dots, "Abra o menu desta tela", "Você está dentro de outro aplicativo, e ele não deixa instalar."],
    [Share, "Escolha “Abrir no navegador”", "Se não achar, copie o endereço e cole no navegador."],
    [Mark, "Baixe por lá", "A página abre de novo, com o mesmo botão."],
  ],
};

export default function InstallGuide({ device, ready, copied, onInstall, onCopy, onClose }) {
  const steps = GUIDES[device] || GUIDES.android;
  return (
    <Sheet title={device === "dentro" ? "Abra no navegador" : "São só três toques"} onClose={onClose}>
      {(close) => (
        <>
          <ol className={styles.steps}>
            {steps.map(([Art, name, text], i) => (
              <li key={name} style={{ "--i": i }}>
                <span className={styles.art} aria-hidden="true"><Art /></span>
                <span><strong>{name}</strong><span>{text}</span></span>
              </li>
            ))}
          </ol>
          {/* O navegador pode liberar o toque único com a folha já aberta. */}
          {ready ? <Button full onClick={() => { close(); onInstall(); }}>Instalar agora</Button>
            : device === "dentro" ? <Button full onClick={onCopy}>{copied ? "Endereço copiado" : "Copiar endereço"}</Button>
            : <Button full variant="secondary" onClick={close}>Entendi</Button>}
          {device !== "dentro" && <p className={styles.note}>Já instalou? Procure o ícone na tela inicial do celular.</p>}
        </>
      )}
    </Sheet>
  );
}
