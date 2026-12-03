import { stateAssets } from "./scripts/state-assets.ts";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [stateAssets(),react()],
  envPrefix: ["VITE_", "RSS_2_API"],
});
