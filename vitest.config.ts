import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: [
      "packages/queue/src/**/*.test.ts",
      "services/opportunity/src/**/*.test.ts",
    ],
    pool: "forks",
  },
});
