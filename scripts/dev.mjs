// Runs both sites locally, as Vercel serves them: static files with the same headers as
// each site's vercel.json, and the files under api/ as functions.
//
//   node scripts/dev.mjs
//   Karo Desk                      http://127.0.0.1:8092/
//   Tausi Ridge Senior School      http://127.0.0.1:8093/
//
// Stop it with Ctrl+C.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITES = [
  { name: "Karo Desk", dir: path.join(ROOT, "sites", "karo"), port: 8092 },
  { name: "Tausi Ridge Senior School", dir: path.join(ROOT, "sites", "tausi-ridge"), port: 8093 },
];
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
};
const WORKER_CSP = "default-src 'none'; script-src blob:; connect-src 'none'; worker-src 'none'";
const PUBLIC = [/^\/agent-manifest\.json$/, /^\/[\w-]+\.network\.json$/, /^\/links\.json$/, /^\/agent-mcp\.json$/, /^\/\.well-known\/[\w.-]+$/,
  // The example caller's own files (Tausi Ridge's /examples/fees-caller/).
  /^\/examples\/[\w-]+\/(?:agent-manifest\.json|[\w-]+\.network\.json|agent-mcp\.json|\.well-known\/[\w.-]+)$/];

class DevServer {
  constructor(site) {
    this.site = site;
  }

  /**
   * The site's exact-path rewrites from its vercel.json, such as /ke_school_fees to the
   * page about that network. Vercel checks files first, so a rewrite applies only when
   * no file has that path. Patterns are not supported here.
   */
  async rewrites() {
    try {
      const config = JSON.parse(await readFile(path.join(this.site.dir, "vercel.json"), "utf8"));
      return new Map((config.rewrites || []).map((rule) => [rule.source, rule.destination]));
    } catch {
      return new Map();
    }
  }

  start() {
    const server = http.createServer((req, res) => this.handle(req, res).catch((error) => {
      console.error(error);
      if (!res.headersSent) {
        res.writeHead(500, { "Content-Type": "text/plain" });
      }
      res.end("Server error.");
    }));
    server.listen(this.site.port, "127.0.0.1", () => {
      console.log(`${this.site.name.padEnd(28)} http://127.0.0.1:${this.site.port}/`);
    });
  }

  async handle(req, res) {
    const url = new URL(req.url, `http://127.0.0.1:${this.site.port}`);
    let urlPath = decodeURIComponent(url.pathname);
    const rewrites = await this.rewrites();
    if (rewrites.has(urlPath)) {
      try {
        await stat(path.join(this.site.dir, urlPath));
      } catch {
        urlPath = rewrites.get(urlPath);
      }
    }
    if (urlPath.startsWith("/api/")) {
      return this.runFunction(urlPath, req, res);
    }
    let file = path.join(this.site.dir, urlPath);
    if (!file.startsWith(this.site.dir) || urlPath.includes("..")) {
      res.writeHead(403).end();
      return;
    }
    try {
      if ((await stat(file)).isDirectory()) {
        // A folder's page loads its files by relative paths, so it needs the trailing
        // slash. The deployed sites redirect the same way (vercel.json "redirects").
        if (!urlPath.endsWith("/")) {
          res.writeHead(307, { Location: `${url.pathname}/${url.search}` }).end();
          return;
        }
        file = path.join(file, "index.html");
      }
      const body = await readFile(file);
      const headers = { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream", "Cache-Control": "no-store" };
      if (PUBLIC.some((pattern) => pattern.test(urlPath))) {
        headers["Access-Control-Allow-Origin"] = "*";
      }
      if (urlPath === "/runtime/sandbox-worker.js") {
        headers["Content-Security-Policy"] = WORKER_CSP;
      }
      res.writeHead(200, headers).end(body);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" }).end("Not found.");
    }
  }

  async runFunction(urlPath, req, res) {
    const file = path.join(this.site.dir, `${urlPath.replace(/\/$/, "")}.js`);
    if (!file.startsWith(path.join(this.site.dir, "api")) || urlPath.includes("..") || urlPath.includes("/_")) {
      res.writeHead(404).end();
      return;
    }
    try {
      await stat(file);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain" }).end("No such function.");
      return;
    }
    const module = await import(`${pathToFileURL(file).href}?t=${Date.now()}`);
    await module.default(req, res);
  }
}

for (const site of SITES) {
  new DevServer(site).start();
}
