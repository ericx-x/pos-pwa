import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const allowDirty = process.argv.includes("--allow-dirty");

/**
 * Runs a command and returns its captured stdout.
 */
function capture(command, args) {
  const result = spawnSync(command, args, {
    cwd: root,
    encoding: "utf8",
  });
  if (result.error) {
    throw result.error;
  }
  return result.stdout.trim();
}

/**
 * Refuses to prepare a release from a dirty working tree unless explicitly
 * allowed, so the built artifact maps to a reviewable commit.
 */
function assertCleanWorkingTree() {
  const status = capture("git", ["status", "--porcelain"]);
  if (status && !allowDirty) {
    console.error(
      "Working tree is not clean. Commit or stash changes before deploying.\n"
    );
    console.error(status);
    process.exit(1);
  }

  if (status && allowDirty) {
    console.warn("Warning: continuing with a dirty working tree (--allow-dirty).\n");
  }
}

assertCleanWorkingTree();

const branch = capture("git", ["branch", "--show-current"]) || "(detached HEAD)";
const commit = capture("git", ["rev-parse", "--short", "HEAD"]);
console.log(`Preparing release from ${branch} @ ${commit}`);

const verify = spawnSync(
  process.execPath,
  [join(root, "scripts", "verify.mjs"), "--build"],
  { cwd: root, env: process.env, stdio: "inherit" }
);

if (verify.error) {
  console.error(`Failed to run verification: ${verify.error.message}`);
  process.exit(1);
}

if (verify.status !== 0) {
  console.error("\nPre-deployment verification failed.");
  process.exit(1);
}

console.log(
  "\nPre-deployment checks passed. Add the provider-specific deploy command as `npm run deploy`; npm will run this hook first."
);
