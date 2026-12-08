import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    proxy: {
      "/api": {
        target: "https://api.usevixa.com",
        changeOrigin: true,
        secure: true,
      },
    },
  },
  plugins: [react(), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // React + router change only when dependencies do, so a separate chunk
        // stays cached across app deploys. Pages are split via React.lazy in
        // App.tsx, which also keeps recharts inside the Dashboard chunk.
        // (Don't add a manual "charts" chunk: Rollup would place its shared
        // CommonJS helpers there and every page would preload it.)
        manualChunks(id) {
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom|@remix-run[\\/]router)[\\/]/.test(id)) {
            return "react-vendor";
          }
        },
      },
    },
  },
}));
