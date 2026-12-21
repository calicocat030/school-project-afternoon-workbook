import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { worksheetHandler } from "./server/worksheet.mjs";

export default defineConfig(({ mode }) => {
  const key = process.env.GEMINI_API_KEY ?? loadEnv(mode, process.cwd(), 'GEMINI_').GEMINI_API_KEY;
  const install: NonNullable<Plugin['configureServer']> = (server) => {
    server.middlewares.use('/api/worksheet', (req, res) => { void worksheetHandler(req, res, key); });
  };
  return {
    plugins: [react(), tailwindcss(), { name: 'worksheet-api', configureServer: install, configurePreviewServer: server => {
      server.middlewares.use('/api/worksheet', (req, res) => { void worksheetHandler(req, res, key); });
    } }],
    server: { host: '0.0.0.0', port: 5173, allowedHosts: true },
  };
});
