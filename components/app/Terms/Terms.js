"use client";
/**
 * Terms: os textos mudaram e a pessoa precisa responder para continuar.
 * Não fecha com Esc nem com toque fora: ou aceita, ou sai da conta.
 */
import { useEffect, useRef, useState } from "react";
import BrandMark from "@/components/atoms/BrandMark/BrandMark";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import useFreeScreen from "@/hooks/useFreeScreen";
import useSettings from "@/hooks/useSettings";
import Problem from "@/components/app/Problem/Problem";
import useAction from "@/hooks/useAction";
import { LIVE } from "@/lib/api";
import { legalFor } from "@/lib/legal/meta";
import { today } from "@/lib/missions";
import { notify } from "@/lib/notify";
import { mustSave } from "@/services/account";
import { act } from "@/services/act";
import { termsNow } from "./now";
import styles from "./Terms.module.css";

/** Espera a folha aberta fechar: por cima dela, a pessoa perderia o que estava fazendo. */
export default function Terms(props) { return useFreeScreen() ? <Asking {...props} /> : null; }

function Asking({ area, who = "", onLeave }) {
  const [settings, , store] = useSettings();
  const { version, changes } = termsNow(settings, area);
  const { run, status, problem } = useAction();
  const [no, setNo] = useState(false);
  const ref = useRef(null);
  const title = useRef(null);
  const show = () => { if (ref.current && !ref.current.open) ref.current.showModal(); };
  useEffect(() => { const el = ref.current; show(); title.current.focus(); return () => el.close(); }, []);
  useEffect(() => { title.current.focus(); }, [no]);
  const save = () => mustSave(store.save({ aceite: version, aceites: [{ versao: version, em: today(), ...(who && { quem: who }) }, ...(settings.aceites || [])] }));
  const accept = async () => { if (await run(() => act("acceptTerms", save, version))) notify("Aceite registrado em Documentos."); };
  return (
    <dialog ref={ref} className={styles.root} aria-labelledby="termos-novos" onCancel={(e) => e.preventDefault()} onClose={show}>
      <div className={styles.body}>
        <header className={styles.head}>
          <BrandMark state={no ? "empty" : "join"} />
          <div>
            <h2 ref={title} id="termos-novos" tabIndex={-1}>{no ? "Tudo bem não aceitar agora" : "Os termos mudaram"}</h2>
            <p>{no ? "Você pode sair e decidir depois." : settings.aceite ? `Você aceitou a versão ${settings.aceite}. Agora vale a ${version}.` : `Leia e aceite a versão ${version} para continuar.`}</p>
          </div>
        </header>
        {no ? (
          <div key="nao" className={styles.side}>
            <div className={styles.main}><ul className={styles.plain}>
              <li>Sem o novo aceite, a área fica fechada.</li>
              <li>{area === "empresa" ? "O saldo e as missões já publicadas continuam valendo." : "O que você já ganhou continua sendo seu."}</li>
              <li>Nada é apagado. A pergunta volta quando você entrar de novo.</li>
            </ul></div>
            <div className={styles.acts}>
              <Button full onClick={() => setNo(false)}>Voltar aos termos</Button>
              <Button full variant="quiet" onClick={onLeave}>Sair da conta</Button>
            </div>
          </div>
        ) : (
          <div key="mudou" className={styles.side}>
            <div className={styles.main} role="region" aria-label="O que mudou nos termos" tabIndex={0}>
            <h3>O que mudou</h3>
            <ul className={styles.changes}>{changes.map(([name, text]) => <li key={name}><strong>{name}</strong>{text}</li>)}</ul>
            <ul className={styles.links}>{legalFor(area).map((l) => <li key={l.href}><a href={l.href} target="_blank" rel="noopener"><Icon name="doc" /><span>{l.name}<span className="sr-only"> (abre em outra aba)</span></span></a></li>)}</ul>
            {!LIVE && <p className={styles.soft}>Demonstração: os textos são uma minuta e o aceite fica só neste aparelho.</p>}
            </div>
            <div className={styles.acts}>
              <Problem problem={problem?.code === "dado-invalido" ? { ...problem, title: "Saiu outra versão", next: "atualizar" } : problem} onRetry={accept} />
              <Button full status={status} onClick={accept}>Li e aceito</Button>
              <Button full variant="quiet" onClick={() => setNo(true)}>Não aceito agora</Button>
            </div>
          </div>
        )}
      </div>
    </dialog>
  );
}
