"use client";
/**
 * O que a equipe troca no painel e vale nas telas: contatos, empresa dona, encarregado, busca e emergência.
 * Na demonstração, fica neste aparelho e passa de uma aba para a outra. Com a API, só este arquivo muda.
 *
 *   na tela      const { contatos } = useConfig();
 *   numa ação    configNow().contatos
 */
import { createContext, createElement, useContext, useSyncExternalStore } from "react";
import { api, LIVE } from "@/lib/api";
import arrumar from "@/lib/config/arrumar";
import INICIAL from "@/lib/config/inicial";
import { onFresh } from "@/services/live/base";
import { publicRules } from "@/services/rules";

const KEY = "ponto.config";
const OWNERS = "ponto.config.donos"; // trocas de razão social e CNPJ: os termos sobem de versão
const SIGNED = "ponto.config.antes"; // quem assinava os papéis antes de cada troca: papel antigo não muda
const PRIMEIRA = arrumar(INICIAL);
const Servidor = createContext(PRIMEIRA);
const subs = new Set();
const first = new Set();
let doServidor = PRIMEIRA; // com o que o HTML foi montado
let state = null;
let on = false;
let began = false;

/** Só o layout usa: a primeira pintura do navegador começa pelo mesmo valor que montou o HTML. */
export function ConfigStart({ value, children }) {
  if (LIVE || typeof window !== "undefined") doServidor = value; // com a API, o HTML também já sai com os textos dela
  if (LIVE && !began) { began = typeof window !== "undefined"; publicRules(value, true); first.forEach((fn) => fn()); } // no navegador, só uma vez: depois quem manda é a leitura nova
  return createElement(Servidor.Provider, { value }, children);
}
export const configNow = () => state ?? doServidor;
/** fn roda quando chega o valor que monta a primeira pintura. Só para conta feita fora das telas: aqui ninguém pode redesenhar. */
export const onFirst = (fn) => { first.add(fn); };
/** fn roda a cada troca, daqui ou de outra aba. Devolve como parar. */
export const onConfig = (fn) => { subs.add(fn); return () => subs.delete(fn); };
export function useConfig() {
  const primeira = useContext(Servidor);
  return useSyncExternalStore(onConfig, configNow, () => primeira);
}
function set(next) { state = next; subs.forEach((fn) => fn()); }
const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v ? arrumar(v) : null; } catch { return null; } };
const save = (v) => { try { localStorage.setItem(KEY, JSON.stringify(v)); return true; } catch { return false; } };

/** Liga uma vez, depois da primeira pintura. Só o AppFrame chama. */
export function startConfig() {
  if (on) return;
  on = true;
  window.addEventListener("storage", (e) => { if (e.key === KEY || e.key === null) set(read()); });
  const found = read();
  // Com a API, o guardado só serve sem internet: o HTML acabou de sair com o valor dela.
  if (found && (!LIVE || !navigator.onLine)) set(found);
  if (!LIVE) return;
  load();
  onFresh((area, { configVersao }) => { if (configVersao && configVersao !== configNow().versao) load(); }); // a equipe trocou com a tela aberta
}
let loading = false;
async function load() {
  if (loading) return;
  loading = true;
  try { const v = await api("GET", "/config"), novo = arrumar(v); save(novo); publicRules(v); set(novo); } catch (e) { if (!e.code && !e.status) console.error(e); }
  loading = false;
}
/** [{ versao, em, antes: { razao, cnpj }, depois }], só depois que a configuração guardada entrou em vigor. */
export const ownersNow = () => { if (!state) return []; try { const v = JSON.parse(localStorage.getItem(OWNERS)); return Array.isArray(v) ? v : []; } catch { return []; } };
const readSigned = () => { try { const v = JSON.parse(localStorage.getItem(SIGNED)); return Array.isArray(v) ? v : []; } catch { return []; } };
/** A configuração que valia naquele dia: os campos de `signer`. Só com a data, vale a do começo do dia. Com a API, cada papel já vem com a dele. */
export function configAt(when) {
  const now = configNow(), at = when ? new Date(String(when).length === 10 ? `${when}T00:00` : when) : null;
  const old = at && state && readSigned().find((x) => new Date(x.ate) > at);
  return old ? arrumar(old) : now;
}
/** O que o registro antigo guarda do dia dele: quem assina, os nomes das listas, os documentos pedidos e o texto do bloqueio. */
const signer = ({ empresa, contatos, papeis, motivos, opcoes, desligados, documentos, bloqueio }) => ({ empresa, contatos, papeis, motivos, opcoes, desligados, documentos, bloqueio });
const owner = ({ razao, cnpj }) => ({ razao, cnpj });
/** Demonstração: troca só os campos que vieram. Ex.: publishConfig({ contatos: { telefone: "1130000000" } }). */
export function publishConfig(changes) {
  const now = read() ?? configNow();
  const next = arrumar({ ...now, ...Object.fromEntries(Object.entries(changes).map(([k, v]) => [k, { ...now[k], ...v }])), versao: String(Number(now.versao || 1) + 1) });
  const antes = owner(now.empresa), depois = owner(next.empresa);
  if (JSON.stringify(antes) !== JSON.stringify(depois)) {
    let donos = []; try { donos = JSON.parse(localStorage.getItem(OWNERS)) || []; } catch {}
    try { localStorage.setItem(OWNERS, JSON.stringify([...donos, { versao: Number(next.versao), em: new Date().toISOString(), antes, depois }])); } catch {}
  }
  if (JSON.stringify(signer(now)) !== JSON.stringify(signer(next))) try { localStorage.setItem(SIGNED, JSON.stringify([...readSigned(), { ate: new Date().toISOString(), ...signer(now) }])); } catch {}
  if (!save(next)) throw Object.assign(new Error("Este aparelho está sem espaço livre. Nada mudou."), { code: "sem-espaco", status: 507 });
  set(next);
  return next;
}
/** Demonstração: volta aos valores iniciais, com o que o admin trocou em Sistema. */
export function resetConfig() { try { localStorage.removeItem(KEY); localStorage.removeItem(OWNERS); localStorage.removeItem(SIGNED); localStorage.removeItem("ponto.conteudos"); localStorage.removeItem("ponto.gateway"); localStorage.removeItem("ponto.donos"); } catch {} set(null); }
