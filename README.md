# THEONIC

[Live site](https://theonic.vercel.app) · [Security & Transparency](https://theonic.vercel.app/#security) · [Test results](apps/web/public/test-results.json) · [Security policy](SECURITY.md) · [Threat model](THREAT_MODEL.md) · [Roadmap](ROADMAP.md)

An MIT-licensed toolkit for merchant discovery in the Autheo ecosystem. The schema follows the [Merchant Agent Readiness Kit](https://www.autheo.com/docs/merchant-agent-readiness) v0.1 working draft. THEONIC adds local versioning, timestamps and access rules.

## Run locally

Use Node 24 and npm from the repository root.

```sh
npm ci
npm run build
npm start
```

Open http://127.0.0.1:4173. Choose Manifest Studio, load the fictional sample, then validate it. Work lives in the current tab. Export before refreshing. For a public deployment run this server behind HTTPS. Set HOST and PORT as needed. Configure a reverse proxy with request limits. The WooCommerce proxy requires the Node server.

## CLI

Run npm link after building or replace theonic with node dist/packages/cli/index.js.

```sh
theonic schema > schema.json
theonic generate fixtures/valid.json > merchant.json
theonic validate merchant.json
theonic scan merchant.json
theonic import woocommerce https://woocommerce.com
theonic sign merchant.json > signed.json
theonic verify signed.json
theonic hash merchant.json
```

Commands print JSON. Status 0 indicates success, 1 indicates failed validation or verification, and 2 indicates input or runtime errors. Validation errors include field, code and fix. Use verify with a second argument containing a trusted hex public key to check key continuity. For Windows PowerShell use UTF-8 without a BOM.

## SDK

Use npm install with the absolute path to the built project. Import from theonic, or import directly from dist/packages/sdk/index.js. Type declarations accompany the build.

```ts
import {parseJSON, validateManifest, signManifest, verifyManifest} from 'theonic'
const merchant = parseJSON(raw)
const report = validateManifest(merchant)
if (report.valid) {
  const signed = await signManifest(merchant)
  console.log(await verifyManifest(signed))
}
```

- generateManifest(partial) sets the version, timestamp and default publication URL. Inspect the output with validateManifest before publishing.
- validateDocument(value) also checks signed envelopes. parseJSON(raw) rejects duplicate keys and reserved properties.
- calculateReadiness(value) returns the score, category totals and missing paths.
- importProducts(raw, csv) reads JSON arrays or CSV rows. importWooCommerce(site, read) takes an optional bounded reader. In Node pass readStore from dist/packages/cli/remote.js.
- canonicalizeManifest(value) returns canonical JSON. hashManifest(value) returns lowercase SHA-256 hex.
- signManifest(value) returns an envelope. verifyManifest(envelope, expectedKey) returns a boolean.
- previewAgentAccess(manifest, request) evaluates action, protocol, region, optional product and hypothetical KYA issuer and scopes.

## Data and publication

The schema is available at /schema.json. See fixtures for valid, incomplete, malformed and modified examples. Use country codes, optional subdivisions and WORLD for unrestricted geography. An explicit empty allowedActions array denies access. Declare accepted protocols using dotted identifiers. Custom protocols produce warnings. Publish merchant.json at /.well-known/merchant.json with application/json over HTTPS. Distribute signed.json separately with a trusted public key reference. Update the timestamp and signature whenever declarations change.

The public WooCommerce importer requests the first 20 products and maps feed metadata. JSON and CSV snapshots stay separate from the manifest. Provide name, id or sku, price, currency and inStock where known. Confirm legal, payment and access fields manually.

The scanner awards equal points per checked field in each category. Identity 15, catalog 20, policies 15, agent compatibility 20, payment and settlement 15, security and trust 15. Scores describe local field coverage. See packages/sdk/tools.ts for the exact checks.

## Testing and network

Run npm run lint and npm audit. The optional read-only integration check uses node tests/woocommerce-live.mjs https://woocommerce.com for the public Store API. Use only a storefront you are authorized to test. The check prints aggregate counts and discards product data. The release snapshot is a record of a specific run. GitHub Actions runs offline tests separately.

Run npm test after building. For browser tests install Chrome or run npx playwright install chromium and set CHROME_CHANNEL=chromium. Run npm run e2e. The local registry prototype compiles with node contracts/compile.mjs. The lab reads the Autheo testnet chain ID 21270, requests wallet access on demand and compares hashes locally. See [network reference](https://docs.autheo.com/reference/networks). No deployment is required.

For troubleshooting, verify HTTPS and the public Store API, use a JSON snapshot for unavailable stores and keep files under 2 MiB. Use a modern browser with Web Crypto for signatures.
