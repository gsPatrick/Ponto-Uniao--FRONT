"use client";
/**
 * WorkerProfile: quem a pessoa é na plataforma, em quatro abas.
 *
 * perfil     apresentação, documentos, conquistas e dados pessoais
 * reputacao  pontuação, avaliações das lojas e presença
 * cursos     funções liberadas e treinamentos
 * agenda     dias em que a pessoa não quer trabalhar
 * Dados pessoais ficam na primeira aba; senha e avisos, em Configurações.
 */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Button from "@/components/atoms/Button/Button";
import Icon from "@/components/atoms/Icon/Icon";
import { PageHead } from "@/components/app/Page/Page";
import Segmented from "@/components/molecules/Segmented/Segmented";
import PhotoSheet from "@/components/organisms/PhotoSheet/PhotoSheet";
import WorkerTraining from "@/components/worker/WorkerTraining/WorkerTraining";
import useDemo from "@/hooks/useDemo";
import useSettings from "@/hooks/useSettings";
import { notify } from "@/lib/notify";
import Blank from "@/components/app/Blank/Blank";
import myParts from "@/components/worker/myParts";
import { act } from "@/services/act";
import { saveProfile } from "@/services/profile";
import { useRules } from "@/services/rules";
import DocumentSheet from "@/components/organisms/DocumentSheet/DocumentSheet";
import Insurance from "@/components/worker/Insurance/Insurance";
import About from "./About";
import Agenda from "./Agenda";
import Courses from "./Courses";
import { ReviewsSheet } from "@/components/organisms/Reviews/Reviews";
import Reputation, { contest, storeReviews } from "./Reputation";
import { AboutSheet, BadgesSheet, ContestSheet, PublicSheet } from "./Sheets";
import DataSheet from "./EditSheets";
import { SealsSheet } from "./Seals";
import { WorkCardSheet } from "./WorkCard";
import styles from "./WorkerProfile.module.css";

const TABS = [{ id: "perfil", name: "Perfil", View: About }, { id: "reputacao", name: "Reputação", View: Reputation }, { id: "cursos", name: "Cursos", View: Courses, part: "aprender" }, { id: "agenda", name: "Agenda", View: Agenda }];

export default function WorkerProfile() {
  const data = useDemo();
  const [settings] = useSettings();
  const [sheet, setSheet] = useState(null);
  const wanted = useSearchParams().get("aba");
  const parts = myParts(useRules().values, data, settings);
  const tabs = TABS.filter((t) => !t.part || parts[t.part]);
  const tab = TABS.find((t) => t.id === wanted) || TABS[0];
  const go = (id) => { window.history.replaceState(null, "", id === TABS[0].id ? "/autonomo/perfil" : `/autonomo/perfil?aba=${id}`); window.scrollTo({ top: 0 }); };
  const close = () => setSheet(null);
  const name = settings.apelido || data.worker.name;
  const { foto, fotoBase, fotoCorte } = settings;

  return (
    <>
      <PageHead title="Perfil">
        <button type="button" className={styles.see} onClick={() => setSheet({ id: "publico" })}><Icon name="eye" size={22} /><span>Como a loja vê</span></button>
      </PageHead>
      <div data-guia="perfil">
        <div className={styles.tabs}><Segmented label="Partes do Perfil" options={tabs} value={tab.id} onChange={go} /></div>
        {tabs.includes(tab) ? <tab.View key={tab.id} data={data} settings={settings} parts={parts} name={name} onSheet={setSheet} onTab={go} />
          : <Blank title="Os cursos não estão disponíveis agora." text="Você pode reservar sem eles. O que você já concluiu continua valendo."><Button variant="secondary" onClick={() => go("perfil")}>Ver o Perfil</Button></Blank>}
      </div>

      {sheet?.id === "foto" && <PhotoSheet start={foto ? { photo: fotoBase, crop: fotoCorte } : null} onClose={close} onSave={({ photo, crop, image }) => act("saveProfile", saveProfile, { foto: image, fotoBase: photo, fotoCorte: crop })}
        onRemove={async () => { await act("saveProfile", saveProfile, { foto: "", fotoBase: null, fotoCorte: null }); notify("Foto removida."); }} />}
      {sheet?.id === "editar" && <DataSheet item={sheet.item} settings={settings} onClose={close} />}
      {sheet?.id === "sobre" && <AboutSheet settings={settings} onClose={close} />}
      {sheet?.id === "documento" && <DocumentSheet item={sheet.item} name={name} onClose={close} />}
      {sheet?.id === "conquistas" && <BadgesSheet data={data} settings={settings} onClose={close} />}
      {sheet?.id === "especiais" && <SealsSheet data={data} onClose={close} />}
      {sheet?.id === "seguro" && <Insurance onClose={close} />}
      {sheet?.id === "contestar" && <ContestSheet review={sheet.review} onClose={close} />}
      {sheet?.id === "avaliacoes" && <ReviewsSheet title="Avaliações das lojas" list={storeReviews(data)} extra={contest(settings, setSheet)} onClose={close} />}
      {sheet?.id === "publico" && <PublicSheet data={data} settings={settings} name={name} onClose={close} />}
      {sheet?.id === "curso" && <WorkerTraining roleId={sheet.course} done={data.worker.trainings.includes(sheet.course) && !settings.carteira?.liberadas.includes(sheet.course)} onClose={close} />}
      {sheet?.id === "carteira" && <WorkCardSheet trainings={data.worker.trainings} open={settings.carteira?.liberadas} onClose={close} />}
    </>
  );
}
