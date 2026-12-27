/** 27/12/2026: com a API ligada, Sistema gravava a regra e dizia "Não deu certo". O registro da demonstração recusava depois do envio. */
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";

const ler = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? ler(`${d}/${f.name}`) : f.name.endsWith(".js") ? [`${d}/${f.name}`] : []));
test("tela e hook não chamam record, que recusa com a API: usam jot", () => { for (const f of [...ler("components"), ...ler("hooks")]) assert.doesNotMatch(readFileSync(f, "utf8"), /\brecord\(|import \{[^}]*\brecord\b[^}]*\} from "@\/services\/admin\/store"/, f); });
test("jot só anota na demonstração", () => assert.match(readFileSync("services/admin/store.js", "utf8"), /jot = \(\.\.\.args\) => \{ if \(!LIVE\) record\(\.\.\.args\); \}/));
