import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { importWooCommerce } from "../dist/packages/sdk/index.js";
import { readStore } from "../dist/packages/cli/remote.js";

// Read-only opt-in check. Keep product details in memory.
const site = process.argv[2];
if (!site)
  throw Error("Provide a public storefront you are authorized to test.");
const result = await importWooCommerce(site, readStore);
assert.equal(result.catalog.feedFormat, "woocommerce.store.v1");
assert.ok(result.products.length > 0 && result.products.length <= 20);
for (const item of result.products) {
  assert.ok(item.name && item.id);
  if (item.price) assert.match(item.price, /^\d+(\.\d+)?$/);
}
const cli = JSON.parse(
  execFileSync(
    process.execPath,
    ["dist/packages/cli/index.js", "import", "woocommerce", site],
    { encoding: "utf8" },
  ),
);
assert.deepEqual(cli.catalog, result.catalog);
assert.ok(cli.products.length > 0 && cli.products.length <= 20);
console.log(
  JSON.stringify({
    checkedAt: new Date().toISOString(),
    source: result.catalog.catalogFeed,
    sdk: result.products.length,
    cli: cli.products.length,
  }),
);
