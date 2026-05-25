import { defineConfig } from "vitest/config";
import swc from "unplugin-swc";

export default defineConfig({
  plugins: [
    swc.vite({
      jsc: {
        parser: { syntax: "typescript", decorators: true },
        transform: { decoratorMetadata: true },
      },
    }),
  ],
  test: {
    globals: true,
    environment: "node",
    setupFiles: ["reflect-metadata"],
  },
  resolve: {
    alias: {
      "@phoenix/shared": new URL(
        "../../packages/shared/src/index.ts",
        import.meta.url,
      ).pathname,
    },
  },
});
