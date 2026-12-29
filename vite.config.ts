import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Hosting is supplied at build time with --base; default / works on Vercel.
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: ["index.html", "walkthrough/index.html"],
      output: {
        // Keep the 3D engine cacheable across content updates. Its modules
        // stay outside the 2D collection's loading path.
        manualChunks(id) {
          if (id.endsWith("/node_modules/three/build/three.core.js"))
            return "three-core";
          if (id.includes("/node_modules/three/build/")) return "three-webgl";
        },
      },
    },
  },
});
