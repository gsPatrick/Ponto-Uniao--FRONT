/** Contatos do suporte, prontos para a tela. A fonte é services/config.js. O que está vazio não tem endereço, e a tela esconde. */
import { nomeDaRede } from "@/lib/config/arrumar";
import { telefoneEscrito } from "@/lib/regras-texto/escrever";
import { configNow } from "@/services/config";

/** Endereço da conversa, com a mensagem que a equipe escreveu. Vazio sem número. */
export const whatsLink = (text = "", c = configNow().contatos) => {
  const mensagem = text || c.whatsappMensagem;
  return c.whatsapp ? `https://wa.me/${c.whatsapp}${mensagem ? `?text=${encodeURIComponent(mensagem)}` : ""}` : "";
};
/** 0800 só funciona discado como está; os outros vão com o 55, que serve de qualquer lugar. */
const tel = (n) => `tel:${n.startsWith("0800") ? n : `+55${n}`}`;

/** Os caminhos que existem agora: [{ id, name, text, href, label, out }]. */
export const contactsOf = (c) => [
  c.whatsapp && { id: "whats", name: "WhatsApp", text: "Abre a conversa em outra aba.", href: whatsLink("", c), label: "Abrir", out: true },
  c.telefone && { id: "telefone", name: "Telefone", text: telefoneEscrito(c.telefone), href: tel(c.telefone), label: "Ligar" },
  c.email && { id: "email", name: "E-mail", text: c.email, href: `mailto:${c.email}`, label: "Escrever" },
  ...c.redes.map((r, i) => ({ id: `rede-${i}`, name: nomeDaRede(r.rede), text: "Abre em outra aba.", href: r.url, label: "Abrir", out: true })),
].filter(Boolean);
