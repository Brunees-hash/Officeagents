import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execSync } from "node:child_process";
import * as esbuild from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const distDir = path.join(rootDir, "dist");
const serverOnly = process.argv.includes("--server-only");

fs.mkdirSync(distDir, { recursive: true });

if (!serverOnly) {
  console.log("[build] Bundling single-file UI with Vite...");
  execSync("npx vite build", { cwd: rootDir, stdio: "inherit" });

  // Rename Vite's index.html output to dist/office.html to match ui://ai-office/office.html
  const builtIndex = path.join(distDir, "index.html");
  const targetHtml = path.join(distDir, "office.html");
  if (fs.existsSync(builtIndex)) {
    fs.renameSync(builtIndex, targetHtml);
  }
  const htmlSizeKb = (fs.statSync(targetHtml).size / 1024).toFixed(1);
  console.log(`[build] UI bundle ready: dist/office.html (${htmlSizeKb} KiB)`);
}

const esbuildBanner = {
  js: [
    "import { createRequire as __createRequire } from 'node:module';",
    "const require = __createRequire(import.meta.url);",
  ].join("\n"),
};

console.log("[build] Bundling self-contained stdio MCP server with esbuild...");
await esbuild.build({
  entryPoints: [path.join(rootDir, "src/server/index.ts")],
  outfile: path.join(distDir, "server.mjs"),
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  sourcemap: false,
  banner: esbuildBanner,
});

await esbuild.build({
  entryPoints: [path.join(rootDir, "src/server/live-web.ts")],
  outfile: path.join(distDir, "live-web.mjs"),
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  sourcemap: false,
  banner: esbuildBanner,
});

const serverSizeKb = (fs.statSync(path.join(distDir, "server.mjs")).size / 1024).toFixed(1);
console.log(`[build] Server bundles ready: dist/server.mjs (${serverSizeKb} KiB) & dist/live-web.mjs`);
