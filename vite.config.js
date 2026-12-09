import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/finance-planner/",
  plugins: [react({ include: /\.[jt]sx?$/ })],
  test: {
    environment: "jsdom",
    pool: "vmThreads",
    setupFiles: "./src/test/setup.js",
    include: ["src/**/*.test.{js,jsx,ts,tsx}"],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      // Coverage engine: 'v8' (default, faster) or 'istanbul'
      provider: "v8",

      // Output formats: terminal summary, browser HTML report, and JSON
      reporter: ["text", "html", "json"],

      // Folder where coverage reports are saved
      reportsDirectory: "./coverage",

      // Explicitly include source files (even those without tests yet)
      include: ["src/**/*.{js,jsx,ts,tsx}"],

      // Exclude test files, mocks, and configuration from coverage stats
      exclude: [
        "node_modules/",
        "src/setupTests.js",
        "**/*.test.{js,jsx,ts,tsx}",
        "**/*.spec.{js,jsx,ts,tsx}",
        "**/types/**",
      ],

      // Optional: Fail the test run if coverage drops below these percentages
      thresholds: {
        lines: 50,
        functions: 60,
        branches: 50,
        statements: 50,
      },
    },
  },
});
