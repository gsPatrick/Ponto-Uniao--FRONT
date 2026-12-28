"use client";
/** As perguntas do primeiro acesso são obrigatórias. Quem não tem o dado agora sai e continua depois, de onde parou. */
import { closeSession, route } from "@/lib/apps";
import styles from "./Guide.module.css";

export default function SignOut({ area }) {
  return <button type="button" className={styles.out} onClick={() => { closeSession(area); window.location.href = route("/entrar"); }}>Sair e continuar depois</button>;
}
