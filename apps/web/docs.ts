export const documentation: Record<string, string> = {
  about:
    "THEONIC is an MIT-licensed merchant toolkit for the Autheo ecosystem. It turns storefront data into a single, machine-readable declaration. Agents can discover products and check access rules before they attempt checkout. The toolkit follows the Merchant Agent Readiness v0.1 draft with local extensions for access policy, version and timestamps.",
  roadmap:
    "The current release covers merchant manifests, WooCommerce imports, local signatures and agent simulations. Future work includes additional storefront adapters, TheoID and KYA credential checks, ACP, UCP, AP2 and x402 routing, MCP tools, mission compliance and shared trust registries.",
  changelog:
    "Version 0.1.0 introduces the merchant schema, studio, validator, readiness scanner, product imports, Ed25519 signatures, agent preview, TypeScript SDK, CLI and read-only Autheo testnet tools.",
  "Quick start":
    "Open Merchant Manifest Studio. Load the fictional example or enter your store details. Separate multiple values with commas. Select Validate to identify missing fields. Review the JSON, sign it in Signature Lab, then download merchant.json.",
  "Publish a manifest":
    "Serve the unsigned JSON at /.well-known/merchant.json over HTTPS with Content-Type application/json. Publish the signed envelope separately and distribute its public key through a trusted channel. Refresh the timestamp and signature whenever the data changes.",
  "Schema and policies":
    "Use HTTPS URLs, UTC timestamps ending in Z, region codes such as US or CA, and dotted protocol identifiers. List permitted actions from browse, quote and checkout. An empty list denies all actions. Enter KYA issuers and scopes if accepting KYA agents. The JSON editor accepts inline shipping and return policies with a summary field.",
  WooCommerce:
    "Enter the HTTPS storefront URL to fetch up to 20 public products from /wp-json/wc/store/v1/products. Confirm the feed and fill in policies manually. CSV and JSON accept name, id or sku, price, currency and inStock. Snapshots stay in this tab and feed Agent Preview.",
  Signatures:
    "The browser creates a fresh, non-exportable Ed25519 key for each signature. The signed payload covers the manifest, timestamp, SHA-256 hash, algorithm and public key. Verification checks integrity. Match the key against a trusted source to establish continuity. A signature alone cannot prove legal identity.",
  Readiness:
    "THEONIC checks declared data for identity (15), catalog (20), policies (15), agent compatibility (20), payment and settlement (15) and trust (15). Each listed field earns an equal share of its category. This local assessment provides no Autheo certification or security guarantee.",
  "Network lab":
    "Use the RPC check to compare eth_chainId with 21270. Select Autheo Testnet in your EVM wallet and approve account access. Compare a locally computed hash with an independently obtained digest. No payments or transfers occur.",
  Troubleshooting:
    "Use a modern browser on HTTPS or localhost for Web Crypto. If a store rejects a request, check its public feed and use a JSON export. Avoid redirects. Files must be under 2 MiB. Download your work before refreshing this tab.",
};
