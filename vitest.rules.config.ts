import { defineConfig } from "vitest/config";

// Tests des règles de sécurité : lancés via `npm run test:rules` (émulateur Firestore).
export default defineConfig({
  test: { include: ["tests/rules/**/*.test.ts"], environment: "node", testTimeout: 20000, fileParallelism: false }
});
