import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      input: {
        maker: fileURLToPath(new URL("./index.html", import.meta.url)),
        education: fileURLToPath(new URL("./education/index.html", import.meta.url)),
      },
    },
  },
});
