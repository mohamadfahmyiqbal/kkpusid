import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const output = process.env.VM_OUT;
if (!output) throw new Error("VM_OUT is required for persistent evidence");
fs.mkdirSync(output, { recursive: true });
const log = fs.createWriteStream(path.join(output, "orchestration.log"), { flags: "a" });
const env = { ...process.env, BASE_URL: "http://127.0.0.1:5198" };
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", "5198", "--strictPort"], { env });
server.stdout.pipe(log, { end: false });
server.stderr.pipe(log, { end: false });
let exited = false;
server.on("exit", () => { exited = true; });

try {
  let ready = false;
  for (let i = 0; i < 100 && !ready && !exited; i++) {
    try { ready = (await fetch(env.BASE_URL)).ok; } catch { /* server starting */ }
    if (!ready) await new Promise((resolve) => setTimeout(resolve, 200));
  }
  if (!ready) throw new Error("Local server did not start");
  const run = spawn(process.execPath, ["e2e/visual-matrix.mjs"], { env });
  run.stdout.pipe(log, { end: false });
  run.stderr.pipe(log, { end: false });
  const code = await new Promise((resolve, reject) => {
    run.on("error", reject);
    run.on("exit", resolve);
  });
  process.exitCode = code ?? 1;
} finally {
  server.kill();
  log.end();
}
