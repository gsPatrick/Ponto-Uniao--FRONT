/**
 * O que cada ação e cada campo mandam para a API. Um arquivo por frente, e cada uma só mexe no seu.
 *   default   { nome da ação: { send | run, now, back, refresh } }           ver services/live/ligar.js
 *   fields    [{ of: ["campo"], area, send | run, now, later }]              ver services/live/ajustes.js
 *   reads     { nome: (...args) => RECURSO.now(...) }                        ver linkRead, em ligar.js
 *   more      { área: (s, daApi) => s }   completa o retrato com o que não vem na base: missão antiga, fatura inteira. Função pura, lê com RECURSO.now(). Passa pela mesma limpeza
 *   screens   { "/endereço": [resource, () => resource] }                    ver services/live/espiar.js
 */
import * as acesso from "./acesso";
import * as adminDia from "./admin-dia";
import * as adminDinheiro from "./admin-dinheiro";
import * as adminEfi from "./admin-efi";
import * as adminPessoas from "./admin-pessoas";
import * as autonomo from "./autonomo";
import * as comuns from "./comuns";
import * as empresa from "./empresa";
import * as pessoa from "./pessoa";

const all = [comuns, pessoa, acesso, autonomo, empresa, adminDia, adminDinheiro, adminEfi, adminPessoas];
export const ACTIONS = Object.assign({}, ...all.map((x) => x.default));
export const MORE = Object.assign({}, ...all.map((x) => x.more));
export const FIELDS = all.flatMap((x) => x.fields);
export const READS = Object.assign({}, ...all.map((x) => x.reads));
export const SCREENS = Object.assign({}, ...all.map((x) => x.screens));
