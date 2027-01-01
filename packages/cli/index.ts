#!/usr/bin/env node
import { open } from "node:fs/promises";
import {
  parseJSON,
  limit,
  generateManifest,
  validateDocument,
  calculateReadiness,
  signManifest,
  verifyManifest,
  importWooCommerce,
  requireValid,
  schema,
  hashManifest,
} from "../sdk/index.js";
import { readStore } from "./remote.js";

async function run() {
  const [command, file, arg] = process.argv.slice(2);
  if (command === "schema") return schema;
  if (command === "import" && file === "woocommerce" && arg)
    return importWooCommerce(arg, readStore);
  if (
    !file ||
    !["generate", "validate", "scan", "sign", "verify", "hash"].includes(
      command,
    )
  )
    throw Error(
      "Usage: theonic <generate|validate|scan|sign|verify|hash> file.json | import woocommerce https://store.example | schema",
    );
  const handle = await open(file, "r");
  let input: unknown;
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > limit)
      throw Error("Expected a regular file up to 2 MiB.");
    const raw = Buffer.alloc(stat.size + 1);
    const { bytesRead } = await handle.read(raw, 0, raw.length, 0);
    if (bytesRead !== stat.size) throw Error("File changed while reading.");
    input = parseJSON(
      new TextDecoder("utf-8", { fatal: true }).decode(
        raw.subarray(0, bytesRead),
      ),
    );
  } finally {
    await handle.close();
  }
  if (command === "verify") {
    const valid = await verifyManifest(input, arg);
    if (!valid) process.exitCode = 1;
    return { valid };
  }
  if (command === "validate") {
    const result = await validateDocument(input);
    if (!result.valid) process.exitCode = 1;
    return result;
  }
  if (command === "scan") return calculateReadiness(input);
  if (command === "sign") return signManifest(input);
  if (command === "hash") return { hash: await hashManifest(input) };
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw Error("Expected a merchant object.");
  return requireValid(generateManifest(input as any));
}
run()
  .then((result) => console.log(JSON.stringify(result, null, 2)))
  .catch((error) => {
    console.error(JSON.stringify({ code: "INPUT", message: error.message }));
    process.exitCode = 2;
  });
