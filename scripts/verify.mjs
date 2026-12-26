import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const npmCommand = process.platform === "win32" ? "npm.cmd" : "npm";
const includeBuild = process.argv.includes("--build");

const steps = [
  { name: "Generated artifacts in sync", args: ["run", "check:generated"] },
  { name: "TypeScript", args: ["run", "typecheck"] },
  { name: "ESLint", args: ["run", "lint"] },
];

if (includeBuild) {
  steps.push({ name: "Production build", args: ["run", "build"] });
}

const results = [];

for (const step of steps) {
  console.log(`\n▶ ${step.name}`);
  const startedAt = Date.now();
  const result = spawnSync(npmCommand, step.args, {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });
  const durationMs = Date.now() - startedAt;

  if (result.error) {
    console.error(`Failed to start step: ${result.error.message}`);
    process.exit(1);
  }

  const passed = result.status === 0;
  results.push({ name: step.name, passed, durationMs });
  if (!passed) break;
}

const summary = results
  .map(
    (item) =>
      `  ${item.passed ? "PASS" : "FAIL"}  ${item.name} (${(item.durationMs / 1000).toFixed(1)}s)`
  )
  .join("\n");

console.log(`\nVerification summary:\n${summary}`);

if (results.some((item) => !item.passed) || results.length !== steps.length) {
  console.error("\nVerification failed.");
  process.exit(1);
}

console.log("\nVerification passed.");
