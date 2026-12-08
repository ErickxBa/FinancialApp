import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ThemeProvider } from "@frontend/providers/ThemeProvider";
import { PrivacyProvider } from "@frontend/providers/PrivacyProvider";
import { ServiceWorkerRegistrar } from "@frontend/components/pwa/ServiceWorkerRegistrar";
import "@frontend/styles/globals.css";

export const metadata: Metadata = {
  title: "FinancialApp | Finanzas Personales y Crecimiento",
  description:
    "PWA de control de gastos, presupuesto base cero, múltiples cuentas e inversiones.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FinancialApp",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F8FAFC" },
    { media: "(prefers-color-scheme: dark)", color: "#090D16" },
  ],
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body className="min-h-screen bg-canvas font-sans text-ink antialiased">
        <ThemeProvider>
          <PrivacyProvider>
            <ServiceWorkerRegistrar />
            {children}
          </PrivacyProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
