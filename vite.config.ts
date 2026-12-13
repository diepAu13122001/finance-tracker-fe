import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    css: false,
  },
  server: {
    watch: {
      usePolling: true,
    },
    open: mode !== "mock", // dev:mock dùng cho kiểm thử tự động, không tự mở trình duyệt
  },
}));
