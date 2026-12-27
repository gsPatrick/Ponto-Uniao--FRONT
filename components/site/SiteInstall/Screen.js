/** As telas do filme. Desenho, não texto: quem usa leitor de tela tem os passos na lista ao lado. data-tap marca o que o dedo toca em cada passo. */
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import styles from "./Screen.module.css";

const Dots = () => <svg viewBox="0 0 24 24" className={styles.dots}><circle cx="12" cy="5" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="12" cy="19" r="2" /></svg>;
const Share = () => <svg viewBox="0 0 24 24"><path d="M12 15V3.500M8 7l4-4 4 4M8 10H5.500v10.500h13V10H16" /></svg>;
const Add = () => <svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M12 8.500v7M8.500 12h7" /></svg>;
const Get = () => <svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M12 7v6M9.500 10.800 12 13.300l2.500-2.500M8.500 20.500h7" /></svg>;
const Down = () => <svg viewBox="0 0 24 24"><path d="M12 4v11M7.500 10.800 12 15.300l4.500-4.500M5 20h14" /></svg>;
const App = () => <svg viewBox="0 0 64 64" className={styles.app}><rect width="64" height="64" rx="15" /><g transform="translate(9 8.5) scale(.72)"><path d="M14 24v10a18 18 0 0 0 36 0V24" /><circle cx="32" cy="18" r="9" /></g></svg>;
const Gray = ({ n }) => Array.from({ length: n }, (_, i) => <span key={i} className={styles.gray} style={{ "--l": `${[62, 46, 54, 38][i % 4]}%` }} />);
const Row = ({ tap, icon, children }) => <span className={styles.row} data-tap={tap}>{icon}{children}</span>;
const Name = () => <span className={styles.name}><App /><b>Ponto União</b></span>;
const SLOTS = 20, FREE = 13;

export default function Screen({ id, step, at, still }) {
  const last = id === "ios" ? 4 : 2, on = (n) => (step === n ? styles.on : ""), over = step === last;
  const site = <div className={styles.page}><BrandMark state="join" className={styles.mark} /><b>Seu ponto<br />começa aqui.</b><i /><i />{id === "android" && <span className={styles.download} data-tap="0"><Down />Baixar o aplicativo</span>}</div>;
  const home = <div className={`${styles.home} ${over ? styles.on : ""}`}>{Array.from({ length: SLOTS }, (_, i) => (i === FREE ? <span key={i} className={styles.free}><App /><b>Ponto União</b></span> : <span key={i} />))}</div>;
  return (
    <div className={`${styles.device} ${styles[id]}`} aria-hidden="true">
      <div className={styles.screen} data-screen="">
        {id === "ios" && <>
          {site}
          <div className={styles.bar}><span className={styles.address}>Ponto União</span><span className={styles.round} data-tap="0"><Dots /></span></div>
          <div className={`${styles.shade} ${step === 2 || step === 3 ? styles.on : ""}`} />
          <div className={`${styles.pop} ${on(1)}`}><Row tap="1" icon={<Share />}>Compartilhar</Row><Gray n={3} /></div>
          <div className={`${styles.sheet} ${on(2)}`}><Name /><span className={styles.people}><i /><i /><i /><i /></span><Gray n={2} /><Row tap="2" icon={<Add />}>Adicionar à Tela de Início</Row><Gray n={1} /></div>
          <div className={`${styles.sheet} ${styles.tall} ${on(3)}`}><span className={styles.top}><i /><b className={styles.yes} data-tap="3">Adicionar</b></span><Name /><Row icon={<span className={styles.switch} />}>Abrir como App da Web</Row></div>
          {home}
        </>}
        {id === "android" && <>
          {site}
          <div className={styles.bar}><span className={styles.address}>Ponto União</span><span className={styles.round}><Dots /></span></div>
          <div className={`${styles.shade} ${on(1)}`} />
          <div className={`${styles.ask} ${on(1)}`}><b>Instalar aplicativo</b><Name /><span className={styles.pair}><i /><b className={styles.yes} data-tap="1">Instalar</b></span></div>
          {home}
        </>}
        {id === "computador" && <>
          {site}
          <div className={styles.bar}><span className={styles.lights}><i /><i /><i /></span><span className={styles.address}>Ponto União<span className={styles.get} data-tap="0"><Get /></span></span></div>
          <div className={`${styles.ask} ${on(1)}`}><b>Instalar aplicativo?</b><Name /><span className={styles.pair}><i /><b className={styles.yes} data-tap="1">Instalar</b></span></div>
          <div className={`${styles.window} ${over ? styles.on : ""}`}><span className={styles.lights}><i /><i /><i /></span><BrandMark key={String(over)} state="join" className={styles.mark} /><b>Ponto União</b></div>
        </>}
        {!over && <span className={`${styles.finger} ${still ? styles.still : ""}`} style={{ left: `${at.x}%`, top: `${at.y}%` }}><i key={step} /></span>}
      </div>
    </div>
  );
}
