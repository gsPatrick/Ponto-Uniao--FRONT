/** Um comprovante de mentira, só para a demonstração: dá para abrir e baixar como o de verdade. */
import { brl } from "@/lib/themes";
import { dayOf, hourOf } from "@/lib/admin/money";

export async function sampleProof(r) {
  const c = Object.assign(document.createElement("canvas"), { width: 900, height: 1200 }), x = c.getContext("2d");
  const put = (text, y, size, color = "#040b2e", weight = 400) => { x.fillStyle = color; x.font = `${weight} ${size}px system-ui, sans-serif`; x.fillText(text, 70, y, 760); };
  x.fillStyle = "#fff"; x.fillRect(0, 0, 900, 1200); x.fillStyle = "#e9eefc"; x.fillRect(0, 0, 900, 230);
  put("Comprovante de Pix", 110, 54, "#040b2e", 700); put("Exemplo da demonstração", 170, 32, "#4a5170");
  put(brl(r.valor), 350, 84, "#040b2e", 700);
  [["Data", `${dayOf(r.informadaEm)}, ${hourOf(r.informadaEm)}`], ["Quem pagou", r.nome], ["CNPJ", r.empresa.cnpj], ["Quem recebeu", "Ponto União"]].forEach(([k, v], i) => { put(k, 470 + i * 150, 30, "#4a5170"); put(v, 520 + i * 150, 42, "#040b2e", 600); });
  return new File([await new Promise((ok) => c.toBlob(ok, "image/png"))], "Comprovante.png", { type: "image/png" });
}
