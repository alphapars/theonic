import { defineConfig } from "vite";
export default defineConfig({
  root: "apps/web",
  resolve: {
    alias: {
      "./checks.cjs": new URL(
        "./dist/packages/sdk/checks.cjs",
        import.meta.url,
      ).pathname.replace(/^\/(?=[A-Z]:)/, ""),
    },
  },
  build: { outDir: "../../dist/site", emptyOutDir: true },
});
