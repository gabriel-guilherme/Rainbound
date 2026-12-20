import type { Metadata, Viewport } from "next";
import { Big_Shoulders, EB_Garamond, Instrument_Sans } from "next/font/google";
import { cookies } from "next/headers";
import "@/app/globals.css";

import ConfirmHost from "@/components/common/ConfirmHost";
import MotionProvider from "@/components/common/MotionProvider";
import ServiceWorkerProvider from "@/components/offline/ServiceWorkerProvider";

import { THEME_COOKIE, parseAppearance, type Appearance } from "@rainbound/core/preferences/rules";
import { SITE_URL } from "@rainbound/core/common/siteUrl";

/* Condensada das lombadas e títulos (eixo óptico acompanha o tamanho). */
const bigShoulders = Big_Shoulders({
  subsets: ["latin"],
  variable: "--font-big-shoulders",
  axes: ["opsz"],
  display: "swap",
  /* O Next não tem métricas de fallback dessa família; sem isto, avisa no build. */
  adjustFontFallback: false,
});

const instrumentSans = Instrument_Sans({
  subsets: ["latin"],
  variable: "--font-instrument-sans",
  display: "swap",
});

/* Texto corrido: notas e mensagens do leitor. */
const ebGaramond = EB_Garamond({
  subsets: ["latin"],
  variable: "--font-eb-garamond",
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Rainbound",
  description: "Acompanhe suas leituras",
  icons: {
    icon: "/favicon.svg",
    apple: { url: "/apple-touch-icon.png", sizes: "180x180" },
  },
  appleWebApp: {
    capable: true,
    title: "Rainbound",
  },
};

/* Tema do site (Configurações → Aparência), guardado num cookie. */
async function getAppearance(): Promise<Appearance> {
  return parseAppearance((await cookies()).get(THEME_COOKIE)?.value);
}

/* Cor da barra do navegador: a da navbar (--color-primary) em cada tema. */
const THEME_COLORS = { dark: "#27191c", midnight: "#22333c", light: "#f4f5ec" } as const;

export async function generateViewport(): Promise<Viewport> {
  const appearance = await getAppearance();

  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor:
      appearance === "system"
        ? [
            { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
            { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
          ]
        : THEME_COLORS[appearance],
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const appearance = await getAppearance();

  return (
    <html
      lang="pt-BR"
      data-theme={appearance}
      className={`${bigShoulders.variable} ${instrumentSans.variable} ${ebGaramond.variable}`}
    >
      <body className="min-h-dvh bg-darkest font-sans text-contrast">
        <ServiceWorkerProvider>
          <MotionProvider>
            {children}
            <ConfirmHost />
          </MotionProvider>
        </ServiceWorkerProvider>
      </body>
    </html>
  );
}
