import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const scope = "studiojimmymusic-dotcoms-projects";
const envFile = readFileSync(".env.local", "utf8");
// Inngest keys are managed by the Vercel integration — never overwrite from .env.local.
const skip = new Set([
  "VERCEL_OIDC_TOKEN",
  "INNGEST_EVENT_KEY",
  "INNGEST_SIGNING_KEY",
  "INNGEST_SERVE_ORIGIN",
]);

const vars = {};
for (const line of envFile.split("\n")) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) continue;
  const idx = trimmed.indexOf("=");
  if (idx === -1) continue;
  const key = trimmed.slice(0, idx).trim();
  let value = trimmed.slice(idx + 1).trim();
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1);
  }
  if (skip.has(key) || value === "..." || value.includes("YOUR_PROJECT") || value === "") continue;
  vars[key] = value;
}

vars.NEXT_PUBLIC_APP_URL = "https://reachflow.usefelar.com";

for (const target of ["production", "preview"]) {
  for (const [key, value] of Object.entries(vars)) {
    spawnSync(
      "npx",
      ["vercel@latest", "env", "rm", key, target, "--yes", "--scope", scope],
      { stdio: "ignore", shell: true },
    );

    const args = [
      "vercel@latest",
      "env",
      "add",
      key,
      target,
      "--scope",
      scope,
      "--sensitive",
    ];

    const result = spawnSync("npx", args, {
      input: value,
      encoding: "utf8",
      shell: true,
    });

    if (result.status !== 0) {
      console.error(`Failed ${key} (${target}):`, result.stderr || result.stdout);
      process.exitCode = 1;
    } else {
      console.log(`Set ${key} (${target})`);
    }
  }
}
