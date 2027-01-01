import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

/** Rutas relativas: anda igual en GitHub Pages, en itch.io y adentro de una app. */
export default defineConfig({
  base: "./",
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { target: "es2020", assetsInlineLimit: 0 },
});
