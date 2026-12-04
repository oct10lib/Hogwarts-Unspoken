import { spawnSync } from "node:child_process";
import { copyFile } from "node:fs/promises";

// Match the reviewed GitHub Pages release, including its base Hogwarts work.
const result = spawnSync(process.platform === "win32" ? "npm.cmd" : "npm", ["run", "build"], {
  stdio: "inherit",
  env: { ...process.env, STORY_FILE: "stories/hyunjae/story.json" },
});
if (result.error) throw result.error;
if (result.status !== 0) process.exit(result.status ?? 1);
await copyFile("cloudflare/_headers", "dist/_headers");
console.log("Cloudflare static assets are ready in dist/");
