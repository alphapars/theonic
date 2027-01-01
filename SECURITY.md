# Security policy

## Private disclosure

Use [GitHub private vulnerability reporting](https://github.com/alphapars/theonic/security/advisories/new). Include the affected version, relevant component, expected and observed behavior, and a minimal reproduction using fictional data. Remove private keys, merchant records, tokens and personal details. Please coordinate disclosure through the report before publishing details.

## Supported code

The current release and the main branch receive fixes. The scope includes the web application, public product importer, SDK and CLI. The Solidity registry is a local prototype. Report issues in third-party software to its upstream maintainers as well.

## Key handling

The browser and CLI generate an ephemeral Ed25519 key pair per signing operation. The private key is non-exportable and held in memory. THEONIC exports the public key, signature, digest and manifest. The application has no private key import endpoint or signing service. A fresh signature produces a different public key. Preserve the signed document and authenticate the key through a separate trusted channel.

## Safe operation

Use HTTPS, Node 24 and a modern browser. Keep credentials out of storefront URLs, manifests and logs. Verify signed imports against an independently trusted public key. Review timestamps and merchant claims before relying on them. Apply network egress restrictions and shared rate limits when operating the proxy at scale.

Review [the threat model](THREAT_MODEL.md) and [release checks](https://theonic.vercel.app/#security) for current scope and limitations.
