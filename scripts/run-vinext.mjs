import { spawnSync } from "node:child_process";

const [mode, ...rest] = process.argv.slice(2);
const allowed = new Set(["dev", "build", "start"]);
if (!mode || !allowed.has(mode)) {
  console.error("Usage: node scripts/run-vinext.mjs <dev|build|start> [args]");
  process.exit(1);
}

const result = spawnSync("vinext", [mode, ...rest], {
  stdio: "inherit",
  env: {
    ...process.env,
    WRANGLER_LOG_PATH: ".wrangler/wrangler.log",
  },
});

process.exit(result.status ?? 1);
