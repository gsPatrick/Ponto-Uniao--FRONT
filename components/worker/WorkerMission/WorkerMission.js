"use client";
import MissionDetail, { MissionHero } from "@/components/worker/MissionDetail/MissionDetail";
import Sheet from "@/components/molecules/Sheet/Sheet";
import Blank from "@/components/app/Blank/Blank";
import { role } from "@/lib/missions";

/** Veio de um aviso ou de um endereço guardado, e a missão não está mais ao alcance da pessoa. */
export const MissionGone = ({ onClose }) => (
  <Sheet title="Missão" onClose={onClose}><Blank soft title="Esta missão não está mais aqui." text="Ela pode ter sido encerrada ou retirada pela loja. Há outras em Missões." /></Sheet>
);

/** A missão em folha. */
export default function WorkerMission({ onClose, ...props }) {
  return <Sheet title={role(props.mission.role).name} onClose={onClose}>{(close) => <><MissionHero mission={props.mission} /><MissionDetail {...props} onDone={close} /></>}</Sheet>;
}
