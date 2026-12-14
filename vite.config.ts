import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";

// L'application est servie par GitHub Pages sous /audit-lab/.
export default defineConfig({
  base: "/audit-lab/",
  build: { chunkSizeWarningLimit: 1500 },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg"],
      manifest: {
        name: "Audit Lab",
        short_name: "Audit Lab",
        description: "Atelier de conception collaborative du futur logiciel d'audit",
        lang: "fr",
        theme_color: "#4338CA",
        background_color: "#F6F6F3",
        display: "standalone",
        start_url: "/audit-lab/",
        scope: "/audit-lab/",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      }
    })
  ]
});
