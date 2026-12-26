import { redirect } from "next/navigation";

/** Atalho: a área fica em /admin. */
export default function Page() {
  redirect("/admin");
}
