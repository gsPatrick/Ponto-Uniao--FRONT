import { Bricolage_Grotesque, Instrument_Sans, Rethink_Sans } from "next/font/google";
import AppFrame from "@/components/app/AppFrame/AppFrame";
import { appMetadata } from "@/lib/apps";
import BOOT from "@/lib/boot";
import "./globals.css";

const bricolage = Bricolage_Grotesque({ subsets: ["latin"], variable: "--f-bricolage", display: "swap" });
const instrument = Instrument_Sans({ subsets: ["latin"], variable: "--f-instrument", display: "swap" });
const rethink = Rethink_Sans({ subsets: ["latin"], variable: "--f-rethink", display: "swap", adjustFontFallback: false });

export const metadata = {
  title: "Ponto União",
  description: "Trabalho por missão, perto de você.",
  ...appMetadata("autonomo"),
};

/** cover: a tela vai até as bordas do aparelho. resizes-content: no Android, a página encolhe com o teclado. */
export const viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content", themeColor: "#f1f4fb" };

export default function RootLayout({ children }) {
  return (
    <html
      lang="pt-BR"
      data-theme="encontro"
      className={`${bricolage.variable} ${instrument.variable} ${rethink.variable}`}
      suppressHydrationWarning
    >
      <body>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
        {children}
        <AppFrame />
      </body>
    </html>
  );
}
