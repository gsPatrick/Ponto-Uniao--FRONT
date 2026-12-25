"use client";
/** A missão da empresa em folha: celular e atalhos das outras telas. */
import { MissionHero } from "@/components/worker/MissionDetail/MissionDetail";
import Sheet from "@/components/molecules/Sheet/Sheet";
import { role } from "@/lib/missions";
import TeamDetail, { costOf } from "./TeamDetail";

export default function CompanyTeam({ mission, onClose }) {
  return <Sheet title={role(mission.role).name} onClose={onClose}><MissionHero mission={mission} {...costOf(mission)} /><TeamDetail mission={mission} /></Sheet>;
}
