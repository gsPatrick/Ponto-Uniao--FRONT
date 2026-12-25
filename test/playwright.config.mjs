import { homedir } from "node:os";
import { existsSync } from "node:fs";
import { defineConfig } from "@playwright/test";

const SITE = process.env.SITE_URL || "http://localhost:3010";
// As telas gravam dados de exemplo e simulam erro: nunca contra um site de verdade.
if (!["localhost", "127.0.0.1"].includes(new URL(SITE).hostname)) throw new Error("Os testes de tela só rodam contra o site deste computador.");
const CHROME = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", `${homedir()}/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`, "/usr/bin/google-chrome"].find(existsSync);

export default defineConfig({
  testDir: ".", testMatch: "**/*.spec.js",
  outputDir: process.env.TESTE_CAPTURAS || "../node_modules/.cache/testes/capturas",
  globalSetup: "./apoio/site-no-ar.mjs",
  workers: Number(process.env.TESTE_PARTES || 2), fullyParallel: true,
  retries: 0, forbidOnly: true, // teste que falha às vezes é defeito
  timeout: 90_000, expect: { timeout: 15_000 },
  reporter: [["list"], ["./apoio/sem-pulo.mjs"]],
  use: {
    baseURL: SITE, launchOptions: CHROME ? { executablePath: CHROME } : {}, channel: CHROME ? undefined : "chrome",
    locale: "pt-BR", timezoneId: "America/Sao_Paulo", viewport: { width: 390, height: 844 }, reducedMotion: "reduce",
    serviceWorkers: "block", screenshot: "only-on-failure", navigationTimeout: 60_000, actionTimeout: 15_000,
  },
});
