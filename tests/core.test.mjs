import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import * as sdk from "../dist/packages/sdk/index.js";
import { publicAddress, readStore } from "../dist/packages/cli/remote.js";
import { server } from "../server.mjs";
const valid = JSON.parse(await readFile("fixtures/valid.json"));
const check = (value) => sdk.validateManifest(value).valid;
test("generate, export and reimport", () => {
  const draft = sdk.generateManifest(valid);
  assert.ok(check(draft));
  assert.deepEqual(sdk.parseJSON(JSON.stringify(draft)), draft);
});
test("required fields", () => assert.equal(check({}), false));
test("types", () => assert.equal(check({ ...valid, identity: 1 }), false));
test("URLs", () =>
  assert.equal(
    check({
      ...valid,
      endpoints: { ...valid.endpoints, checkoutEndpoint: "https://[bad]" },
    }),
    false,
  ));
test("timestamp", () =>
  assert.equal(
    check({ ...valid, lastUpdated: "2025-02-30T00:00:00Z" }),
    false,
  ));
test("duplicate names", () =>
  assert.throws(() => sdk.parseJSON('{"a":1,"a":2}'), /DUPLICATE/));
test("catalog import", async () => {
  const result = await sdk.importWooCommerce(
    "https://example.com",
    async (url) => {
      assert.equal(
        url,
        "https://example.com/wp-json/wc/store/v1/products?per_page=20",
      );
      return '[{"id":1,"name":"Pen","prices":{"price":"129","currency_minor_unit":2,"currency_code":"USD"},"is_in_stock":false}]';
    },
  );
  assert.deepEqual(result.products, [
    { id: "1", name: "Pen", price: "1.29", currency: "USD", inStock: false },
  ]);
  assert.equal(
    sdk.importProducts("Name,SKU,Regular price\nPen,P,1.29", true)[0].price,
    "1.29",
  );
});
test("deterministic hash", async () =>
  assert.equal(
    await sdk.hashManifest(valid),
    await sdk.hashManifest(Object.fromEntries(Object.entries(valid).reverse())),
  ));
test("signature and trusted key", async () => {
  const signed = await sdk.signManifest(valid);
  assert.ok(await sdk.verifyManifest(signed, signed.publicKey));
  assert.equal(await sdk.verifyManifest(signed, "bad"), false);
  await assert.rejects(sdk.signManifest({}));
});
test("tampering", async () => {
  const signed = await sdk.signManifest(valid);
  for (const change of [
    { manifest: { ...valid, lastUpdated: "2025-01-03T00:00:00Z" } },
    { publicKey: "00".repeat(32) },
    { signature: "00".repeat(64) },
    { hash: "ff".repeat(32) },
  ]) {
    assert.equal(await sdk.verifyManifest({ ...signed, ...change }), false);
  }
});
test("readiness", () => {
  assert.equal(sdk.calculateReadiness(valid).score, 100);
  assert.equal(sdk.calculateReadiness({}).score, 0);
});
test("agent access", () => {
  const request = {
    region: "US",
    action: "browse",
    protocol: "acp.checkoutSession",
  };
  assert.ok(sdk.previewAgentAccess(valid, request).allowed);
  assert.equal(
    sdk.previewAgentAccess(valid, { ...request, action: "checkout" }).allowed,
    false,
  );
  assert.equal(
    sdk.previewAgentAccess(valid, { ...request, region: "FR" }).allowed,
    false,
  );
});
test("network filtering", async () => {
  for (const ip of [
    "127.0.0.1",
    "169.254.169.254",
    "10.0.0.1",
    "192.168.1.1",
    "::1",
    "::ffff:127.0.0.1",
    "fe80::1",
    "fc00::1",
    "100.64.0.1",
  ])
    assert.equal(publicAddress(ip), false);
  await assert.rejects(readStore("https://127.0.0.1"), /Blocked/);
});
test("HTTP limits", async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const url = "http://127.0.0.1:" + server.address().port;
    assert.equal((await fetch(url + "/schema.json")).status, 200);
    const post = (body) =>
      fetch(url + "/api/woocommerce", {
        method: "POST",
        body,
        headers: { "Content-Type": "application/json" },
      });
    assert.equal((await post("a".repeat(3000))).status, 413);
    for (let i = 0; i < 7; i++)
      assert.equal((await post('{"site":"https://127.0.0.1"}')).status, 400);
    assert.equal((await post("{}")).status, 429);
  } finally {
    server.close();
  }
});
test("CLI", () => {
  const invoke = (command) =>
    JSON.parse(
      execFileSync(process.execPath, [
        "dist/packages/cli/index.js",
        command,
        "fixtures/valid.json",
      ]),
    );
  assert.ok(invoke("validate").valid);
  assert.equal(invoke("scan").score, 100);
  assert.ok(check(invoke("generate")));
  assert.equal(invoke("sign").algorithm, "Ed25519");
});
