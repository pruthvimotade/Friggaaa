import { defineConfig } from "vite";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  build: { outDir: "dist/public" },
  plugins: [tailwind()],
  server: {
    fs: {
      deny: [".env", ".env.*", "*.{crt,pem}", "**/.git/**", "**/.data/**"],
    },
    port: 5174,
    strictPort: true,
    host: "127.0.0.1",
    proxy: { "/api": "http://127.0.0.1:4100" },
  },
});
