import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline";
import { resolve } from "node:path";

function attach(server) {
  if (process.env.TAURI_ENV_PLATFORM || process.env.TAURI_DEV_HOST) return;
  const sessions = new Map();
  const binary = resolve("src-tauri/target/debug/examples/preview" + (process.platform === "win32" ? ".exe" : ""));
  server.httpServer?.once("close", () => {
    for (const {child} of sessions.values()) child.kill();
  });
  server.middlewares.use("/__recipes", async (req, res) => {
    if (req.method !== "POST" || req.headers["content-type"] !== "application/json" ||
        req.headers.origin !== "http://" + req.headers.host) return res.writeHead(403).end();
    let body = "";
    req.setEncoding("utf8");
    for await (const part of req) {
      body += part;
      if (body.length > 8_000_000) return res.writeHead(413).end();
    }
    let command;
    try { command = JSON.parse(body); } catch { return res.writeHead(400).end(); }
    let id = req.headers.cookie?.match(/(?:^|; )lazycook=([a-f0-9-]+)/)?.[1];
    if (!sessions.has(id)) {
      if (command?.op !== "status" || sessions.size >= 16) return res.writeHead(503).end();
      id = randomUUID();
      res.setHeader("Set-Cookie", "lazycook=" + id + "; Path=/__recipes; HttpOnly; SameSite=Strict");
      const child = spawn(binary, [], {stdio:["pipe","pipe","inherit"], windowsHide:true});
      const pending = [];
      sessions.set(id, {child, pending});
      createInterface({input:child.stdout}).on("line", line => {
        pending.shift()?.writeHead(200, {"Content-Type":"application/json"}).end(line);
      });
      child.on("error", console.error);
      child.stdin.on("error", () => child.kill());
      child.once("close", () => {
        sessions.delete(id);
        for (const response of pending) response.writeHead(503).end();
      });
    }
    const { child, pending } = sessions.get(id);
    pending.push(res);
    child.stdin.write(JSON.stringify(command) + "\n");
  });
}

export const preview = {name:"lazycook-preview", configureServer:attach, configurePreviewServer:attach};
