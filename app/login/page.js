import { redirect } from "next/navigation";

/** Atalho: a tela de acesso fica em /entrar. */
export default function LoginPage() {
  redirect("/entrar");
}
