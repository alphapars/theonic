import test from "node:test";
import assert from "node:assert/strict";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { once } from "node:events";
import * as sdk from "../dist/packages/sdk/index.js";
import { publicAddress, readStore } from "../dist/packages/cli/remote.js";
import { server } from "../server.mjs";
const fixture = JSON.parse(await readFile("fixtures/valid.json", "utf8"));
test("strict JSON boundaries", () => {
  for (const text of [
    '{"x":{"x":1,"x":2}}',
    '{"constructor":{}}',
    '{"__proto__":{}}',
    '{"prototype":{}}',
    '"\\ud800"',
    "1e999",
    "[1,]",
    "[".repeat(33) + "]".repeat(33),
    " ".repeat(sdk.limit + 1),
  ])
    assert.throws(() => sdk.parseJSON(text));
  for (const input of [
    undefined,
    NaN,
    Infinity,
    new Date(),
    { extra: undefined },
  ])
    assert.equal(sdk.validateManifest(input).valid, false);
});
test("HTTPS and inline policy validation", () => {
  for (const url of [
    "https://user@example.com/",
    "https://example.com/\u0000",
    "https://[bad]",
    "http://example.com/",
    "https:///example.com/",
  ]) {
    assert.equal(sdk.isHttps(url), false);
    const draft = structuredClone(fixture);
    draft.policies.shipping = { summary: "Policy", details: url };
    assert.equal(sdk.validateManifest(draft).valid, false);
  }
});
test("strict UTC calendar and clock", () => {
  for (const lastUpdated of [
    "2025-01-01T24:00:00Z",
    "2025-01-01T23:59:60Z",
    "2039-01-01T01:00:00Z",
    "2025-01-01T00:00:00+00:00",
  ])
    assert.equal(
      sdk.validateManifest({ ...fixture, lastUpdated }).valid,
      false,
    );
});
test("SSRF address and transport policy", async () => {
  for (const ip of [
    "0.0.0.0",
    "192.0.2.1",
    "198.18.0.1",
    "224.0.0.1",
    "2001:db8::1",
    "::ffff:192.168.1.1",
    "::",
    "fe80::1%1",
    "bad",
  ])
    assert.equal(publicAddress(ip), false);
  for (const url of [
    "https://localhost",
    "https://example.local",
    "https://example.com:8443",
    "http://example.com",
    "https://user@example.com",
  ])
    await assert.rejects(readStore(url));
});
test("HTTP request validation, headers and bounded bytes", async () => {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const url = "http://127.0.0.1:" + server.address().port;
    const page = await fetch(url);
    assert.match(
      page.headers.get("content-security-policy"),
      /frame-ancestors 'none'/,
    );
    assert.equal(page.headers.get("x-content-type-options"), "nosniff");
    assert.equal((await fetch(url + "/api/woocommerce")).status, 405);
    const post = (body, type = "application/json") =>
      fetch(url + "/api/woocommerce", {
        method: "POST",
        body,
        headers: { "Content-Type": type },
      });
    assert.equal((await post("{}", "text/plain")).status, 415);
    assert.equal(
      (await post('{"site":"https://example.com","other":true}')).status,
      400,
    );
    assert.equal((await post('{"site":false}')).status, 400);
    assert.equal((await post("ş".repeat(1025))).status, 413);
    assert.equal((await post(Uint8Array.of(255))).status, 400);
  } finally {
    server.close();
  }
});
test("product validation and bounded catalog", () => {
  for (const rows of [
    [{ name: "Item", id: 1, price: [12] }],
    [{ name: "Item", id: 1, inStock: "yes" }],
    [
      { name: "Item", id: 1 },
      { name: "Item", id: 1 },
    ],
    Array(5001).fill({ name: "Item", id: 1 }),
  ])
    assert.throws(() => sdk.importProducts(JSON.stringify(rows)));
  assert.throws(() => sdk.importProducts("name,name,id\nA,B,1", true));
});
test("canonical order, key isolation and signer binding", async () => {
  assert.equal(
    sdk.canonicalizeManifest({ z: 1, a: [2, 3] }),
    '{"a":[2,3],"z":1}',
  );
  const one = await sdk.signManifest(fixture);
  const two = await sdk.signManifest(fixture);
  assert.notEqual(one.publicKey, two.publicKey);
  assert.equal(await sdk.verifyManifest(one, two.publicKey), false);
  assert.equal(await sdk.verifyManifest(one, ""), false);
  assert.deepEqual(Object.keys(one).sort(), [
    "algorithm",
    "hash",
    "manifest",
    "publicKey",
    "signature",
  ]);
  assert.equal(
    (await sdk.validateDocument({ ...one, extra: true })).valid,
    false,
  );
  assert.equal(
    (
      await sdk.validateDocument(
        sdk.parseJSON(await readFile("fixtures/tampered.json", "utf8")),
      )
    ).valid,
    false,
  );
});
test("Web Crypto keeps the signing key non-exportable", async (t) => {
  const subtle = crypto.subtle;
  const generate = subtle.generateKey.bind(subtle);
  let key;
  t.mock.method(subtle, "generateKey", async (...args) => {
    const result = await generate(...args);
    key = result.privateKey;
    return result;
  });
  const envelope = await sdk.signManifest(fixture);
  assert.equal(key.extractable, false);
  assert.deepEqual(key.usages, ["sign"]);
  await assert.rejects(subtle.exportKey("pkcs8", key), {
    name: "InvalidAccessError",
  });
  assert.ok(await sdk.verifyManifest(envelope));
});
test("signature uses a stable snapshot", async () => {
  const input = structuredClone(fixture);
  const pending = sdk.signManifest(input);
  input.identity.displayName = "Changed";
  const signed = await pending;
  assert.equal(
    signed.manifest.identity.displayName,
    fixture.identity.displayName,
  );
  assert.ok(await sdk.verifyManifest(signed));
});
test("policy preview denies malformed region and unsupported KYA", () => {
  const request = {
    action: "browse",
    protocol: "acp.checkoutSession",
    region: "US",
  };
  assert.equal(
    sdk.previewAgentAccess(fixture, { ...request, region: "US-" }).allowed,
    false,
  );
  assert.equal(
    sdk.previewAgentAccess(fixture, {
      ...request,
      kya: { issuer: "issuer", scopes: [] },
    }).allowed,
    false,
  );
});
test("CLI schema, digest, verification and exit codes", async () => {
  const dir = await mkdtemp(join(tmpdir(), "theonic-"));
  const file = join(dir, "signed.json");
  const run = (...args) =>
    spawnSync(process.execPath, ["dist/packages/cli/index.js", ...args], {
      encoding: "utf8",
    });
  try {
    const result = run("sign", "fixtures/valid.json");
    assert.equal(result.status, 0);
    await writeFile(file, result.stdout);
    const envelope = JSON.parse(result.stdout);
    assert.equal(run("verify", file, envelope.publicKey).status, 0);
    assert.equal(run("verify", file, "incorrect").status, 1);
    assert.equal(run("validate", "fixtures/invalid.json").status, 1);
    assert.equal(run("validate", "fixtures/tampered.json").status, 1);
    assert.equal(run("generate", "fixtures/incomplete.json").status, 2);
    assert.equal(
      JSON.parse(run("hash", "fixtures/valid.json").stdout).hash,
      envelope.hash,
    );
    assert.deepEqual(JSON.parse(run("schema").stdout), sdk.schema);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
