/** O mínimo de navegador que lib/ e services/ usam. Só para teste sem tela; o que depende de tela vai para o Playwright. */
class Guardado {
  #m = new Map();
  getItem(k) { return this.#m.get(String(k)) ?? null; }
  setItem(k, v) { this.#m.set(String(k), String(v)); }
  removeItem(k) { this.#m.delete(String(k)); }
  clear() { this.#m.clear(); }
  key(i) { return [...this.#m.keys()][i] ?? null; }
  get length() { return this.#m.size; }
}
/** Chame antes de importar services/. Devolve o aparelho para o teste mexer. */
export function ligarAparelho({ online = true } = {}) {
  const janela = new EventTarget();
  const aparelho = { localStorage: new Guardado(), sessionStorage: new Guardado(), online };
  const por = (nome, value) => Object.defineProperty(globalThis, nome, { value, configurable: true, writable: true });
  por("localStorage", aparelho.localStorage); por("sessionStorage", aparelho.sessionStorage);
  por("navigator", { get onLine() { return aparelho.online; }, userAgent: "teste", language: "pt-BR" });
  Object.assign(janela, { localStorage: aparelho.localStorage, sessionStorage: aparelho.sessionStorage, setTimeout, clearTimeout, location: { pathname: "/", search: "" }, matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) });
  por("window", janela);
  return aparelho;
}
