import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import handle from "./api/woocommerce.js";
import { schema } from "./dist/packages/sdk/index.js";
const root = resolve("dist/site");
const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".woff2": "font/woff2",
  ".jpg": "image/jpeg",
  ".json": "application/json",
};

export const server = createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' https://rpc.testnet.autheo.com; frame-ancestors 'none'; object-src 'none'; base-uri 'none'; form-action 'self'",
  );
  const path = req.url.split("?")[0];
  if (path === "/api/woocommerce") return handle(req, res, false);
  if (req.method !== "GET") return res.writeHead(405).end();
  if (path === "/schema.json")
    return res
      .writeHead(200, { "Content-Type": "application/json" })
      .end(JSON.stringify(schema, null, 2));
  const file = resolve(root, "." + (path === "/" ? "/index.html" : path));
  const type = types[extname(file)];
  if (!file.startsWith(root + sep) || !type) return res.writeHead(404).end();
  try {
    const data = await readFile(file);
    res.writeHead(200, { "Content-Type": type }).end(data);
  } catch {
    res.writeHead(404).end();
  }
});
server.requestTimeout = 10000;
if (process.argv[1] === import.meta.filename)
  server.listen(
    Number(process.env.PORT || 4173),
    process.env.HOST || "127.0.0.1",
    () => console.log("THEONIC listening on port " + server.address().port),
  );
