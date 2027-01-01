import { readStore } from "../dist/packages/cli/remote.js";
import { importWooCommerce, parseJSON } from "../dist/packages/sdk/index.js";

const counts = new Map();
let windowStart = Date.now();
export default async function handle(req, res, proxy = true) {
  if (req.method !== "POST") return res.writeHead(405).end();
  if (Date.now() - windowStart >= 60000) {
    counts.clear();
    windowStart = Date.now();
  }
  const ip = (proxy && req.headers["x-real-ip"]) || req.socket.remoteAddress;
  if (counts.size >= 5000 && !counts.has(ip)) return res.writeHead(429).end();
  const hits = (counts.get(ip) ?? 0) + 1;
  counts.set(ip, hits);
  if (hits > 8) return res.writeHead(429).end();
  if (req.headers["content-type"] !== "application/json")
    return res.writeHead(415).end();
  try {
    let body = "";
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let length = 0;
    for await (const chunk of req) {
      length += chunk.length;
      if (length > 2048) return res.writeHead(413).end();
      body += decoder.decode(chunk, { stream: true });
    }
    const input = parseJSON(body + decoder.decode());
    if (
      !input ||
      typeof input !== "object" ||
      Array.isArray(input) ||
      Object.keys(input).length !== 1 ||
      typeof input.site !== "string"
    )
      return res.writeHead(400).end();
    const { site } = input;
    const result = await importWooCommerce(site, readStore);
    res
      .writeHead(200, {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      })
      .end(JSON.stringify(result.products));
  } catch {
    res.writeHead(400).end();
  }
}
