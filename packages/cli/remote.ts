import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request } from "node:https";
import ipaddr from "ipaddr.js";
import { isHttps, limit } from "../sdk/index.js";

export function publicAddress(address: string) {
  if (!isIP(address) || address.includes("%")) return false;
  const ip = ipaddr.process(address);
  return (
    ip.range() === "unicast" &&
    (ip.kind() === "ipv4" || ip.match(ipaddr.parse("2000::") as any, 3))
  );
}
const resolveHost = (host: string) => lookup(host, { all: true });
export async function readStore(url: string) {
  const parsed = new URL(url);
  if (
    !isHttps(url) ||
    parsed.port ||
    parsed.hostname.endsWith(".local") ||
    parsed.hostname === "localhost"
  )
    throw Error("Public HTTPS on port 443 required.");
  const host = parsed.hostname.replace(/^\[|\]$/g, "");
  const signal = AbortSignal.timeout(8500);
  const addresses = await new Promise<Awaited<ReturnType<typeof resolveHost>>>(
    (resolve, reject) => {
      const abort = () => reject(signal.reason);
      signal.addEventListener("abort", abort, { once: true });
      resolveHost(host)
        .then(resolve, reject)
        .finally(() => signal.removeEventListener("abort", abort));
    },
  );
  if (!addresses.length || addresses.some((a) => !publicAddress(a.address)))
    throw Error("Blocked network address.");
  return new Promise<string>((resolve, reject) => {
    const req = request(
      parsed,
      {
        signal,
        family: addresses[0].family,
        agent: false,
        lookup: (_host, _opts, callback) =>
          callback(null, addresses[0].address, addresses[0].family),
        headers: { Accept: "application/json" },
      },
      (res) => {
        if (
          res.statusCode !== 200 ||
          !res.headers["content-type"]?.includes("application/json")
        ) {
          res.destroy();
          reject(
            Error("Public JSON endpoint required. Redirects are disabled."),
          );
          return;
        }
        let size = 0;
        const chunks: Buffer[] = [];
        res.on("data", (chunk) => {
          size += chunk.length;
          if (size > limit) res.destroy(Error("Response exceeds 2 MiB."));
          else chunks.push(chunk);
        });
        res.on("error", reject);
        res.on("end", () => {
          try {
            resolve(
              new TextDecoder("utf-8", { fatal: true }).decode(
                Buffer.concat(chunks),
              ),
            );
          } catch {
            reject(Error("Invalid UTF-8 response."));
          }
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
}
