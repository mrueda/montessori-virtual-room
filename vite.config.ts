import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
// Hosting is supplied at build time with --base; default / works on Vercel.
export default defineConfig({
  plugins: [react()],
  build: { rollupOptions: { input: ["index.html", "walkthrough/index.html"] } },
});
