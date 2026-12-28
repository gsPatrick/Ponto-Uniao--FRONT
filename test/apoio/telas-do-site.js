/** Todas as telas, por área. unidade/telas.test.js confere que nenhuma página de app/ ficou de fora. */
export const TELAS = {
  site: ["/", "/entrar", "/cadastro", "/caixa-de-entrada", "/cadastro/empresa", "/autonomo/entrar", "/autonomo/cadastro", "/autonomo/baixar", "/empresa/entrar", "/empresa/cadastro", "/empresa/baixar", "/app", "/app/empresa", "/convite", "/baixar", "/termos", "/privacidade", "/conta-propria"],
  autonomo: ["", "/missoes", "/ganhos", "/relatorios", "/perfil", "/pausa", "/camiseta", "/comunidade", "/configuracoes", "/documentos", "/regras"].map((c) => `/autonomo${c}`),
  empresa: ["", "/missoes", "/nova", "/faturas", "/relatorios", "/conta", "/configuracoes", "/documentos", "/regras"].map((c) => `/empresa${c}`),
  admin: ["", "/pix", "/retidos", "/contestacoes", "/recargas", "/saldos", "/faturas", "/relatorios", "/ganho", "/efi", "/sistema", "/comecar", "/configuracoes", "/missoes", "/missoes/decidir", "/cadastros", "/documentos", "/verificacao", "/pessoas", "/empresas", "/cursos", "/suporte", "/notas", "/camisetas", "/comunidade", "/dicas", "/registro", "/uso"].map((c) => `/admin${c}`),
};
/** Partes de uma tela que abrem pelo endereço: também passam por larguras, tema escuro e acessibilidade. */
export const PARTES = [
  "/autonomo/relatorios?ver=ganhos", "/empresa/relatorios?ver=gastos", "/admin/relatorios?ver=recargas",
  ...["reputacao", "cursos", "agenda"].map((a) => `/autonomo/perfil?aba=${a}`), ...["extrato", "analise", "gastos"].map((a) => `/autonomo/ganhos?aba=${a}`),
  ...["gastos", "estornos"].map((a) => `/empresa/faturas?aba=${a}`), "/empresa/missoes?aba=encerradas", "/autonomo/comunidade?aba=dicas", "/autonomo/documentos?aba=lgpd", "/autonomo/documentos?aba=dados", "/empresa/documentos?aba=lgpd", "/empresa/documentos?aba=dados",
];
/** Endereços que levam a outro, de propósito. */
export const LEVA_A = { "/autonomo/cadastro": "/autonomo/entrar", "/empresa/cadastro": "/empresa/entrar", "/app": "/autonomo/baixar", "/app/empresa": "/empresa/baixar" };
/** O cadastro só abre com um rascunho começado; sem ele, volta para a entrada. */
export const RASCUNHOS = {
  "/cadastro": { "ponto.cadastro": { status: "dados", max: 0, email: "pessoa@exemplo.com" } },
  "/cadastro/empresa": { "ponto.cadastro.empresa": { status: "dados", max: 0, email: "loja@exemplo.com", cnpj: "12.ABC.345/01DE-35", razao: "Mercado Modelo Ltda.", nome: "Mercado Modelo", segmento: "mercado", telefone: "(11) 3000-0000", respNome: "Sônia Prates", respCelular: "(11) 90000-0000" } },
};
/** Só estas aceitam o tema escuro (lib/boot.js). O site público é sempre claro. */
export const temasDe = (tela) => (/^\/(entrar|cadastro|convite|autonomo|empresa|admin)/.test(tela) && !/\/baixar$|^\/app/.test(LEVA_A[tela] ?? tela) ? ["claro", "escuro"] : ["claro"]);
/** Fica de fora, com o porquê. */
export const FORA = { "/login": "só leva a /entrar", "/painel": "só leva a /admin", "/equipe": "só leva a /admin", "/admin/entrar": "no navegador leva a /entrar; no aplicativo instalado, regressao/admin.spec.js", "/design-system": "página interna de peças", "/autonomo/vida": "desligada por decisão do cliente" };
/** Avisos do servidor de desenvolvimento, e não da página. */
export const FALHA_DE_FORA = /Download the React DevTools|\[Fast Refresh\]|webpack-hmr|net::ERR_/;
