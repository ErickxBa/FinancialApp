import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FinancialApp - Finanzas Personales",
    short_name: "FinancialApp",
    description:
      "Control de gastos, presupuesto base cero, múltiples cuentas y crecimiento patrimonial.",
    start_url: "/",
    display: "standalone",
    background_color: "#090D16",
    theme_color: "#0F766E",
    orientation: "portrait",
    lang: "es",
    icons: [
      {
        src: "/icons/icon-192x192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
