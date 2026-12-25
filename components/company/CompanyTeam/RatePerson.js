"use client";
/** Nota da loja para uma pessoa. O que foi escrito só some depois que a nota foi salva. */
import Review from "@/components/molecules/Review/Review";
import { ratePerson } from "@/services/missions";
import useTask from "./useTask";

const IDEAS = ["Chegou no horário.", "Trabalho cuidadoso.", "Ajudou a equipe."];
export default function RatePerson({ m, p }) {
  const task = useTask();
  return (
    <>
      <Review label={<span className="sr-only">Nota para {p.name}</span>} ideas={IDEAS} onSend={(stars, text) => task.go("nota", "Avaliação salva.", "ratePerson", ratePerson, m.id, p.id, stars, text)} />
      {task.trouble}
    </>
  );
}
