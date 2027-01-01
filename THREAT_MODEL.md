# Threat model

## Scope and data flows

The browser processes merchant drafts, files, product snapshots and signing keys in memory. The CLI reads local files and writes JSON to standard output. Only an explicit store import sends the store URL to the server. The server reads a public product feed and returns normalized fields. The network lab queries a fixed Autheo testnet RPC and requests accounts through an injected wallet on user action. The optional contract compiles locally.

Assets include merchant declarations, signing keys, catalog data, service availability and the integrity of published code. Treat remote feeds, URLs, files, RPC responses, wallet providers and user-entered data as untrusted.

| Boundary | Risk | Controls | Residual exposure |
| --- | --- | --- | --- |
| Public importer | SSRF, DNS rebinding, redirects | HTTPS on port 443, validated DNS results, pinned socket lookup, fresh connection, no redirects, TLS verification | Public servers may be hostile. DNS and platform networking remain dependencies. |
| API | Resource exhaustion | POST, JSON, one site field, 2 KiB request limit, 2 MiB response limit, 8.5 s network deadline, eight requests per peer per minute per instance | Distributed requests can bypass per-instance limits. Shared edge throttling and egress restrictions are operational controls. |
| Files and SDK | Ambiguous input, malformed Unicode, prototype keys | Strict parsing, duplicate-key rejection, bounded size and nesting, reserved-key rejection, schema and policy checks | Large valid files can still consume CPU. SDK callers should pass plain JSON data. |
| Browser | Script injection, framing | React text rendering, fixed links, restrictive CSP, frame restrictions and nosniff | Browser extensions, compromised dependencies and same-origin script execution can access data. Inline CSS remains allowed. |
| Signing | Altered payload, key substitution, replay | Validate before signing, canonical JSON, SHA-256, Ed25519, signed timestamp, optional expected-key binding | An independently authenticated key and freshness rules are required. A new key can sign an entirely different document. |
| Readiness and preview | Incorrect or outdated claims | Local field checks and simulated access policies | Scores reflect coverage. Prices, stock, credentials and merchant statements need independent verification. |
| Network lab | Misleading RPC or provider data | Fixed testnet RPC, chain ID comparison, explicit account access | A provider can misreport its state. The lab has no transaction flow. |
| Supply chain | Dependency compromise | Locked installs, npm audit, tests, local build and GitHub Actions | Advisory coverage is incomplete. CI and hosting credentials must be restricted. |

## Publication boundaries

A valid signature establishes integrity under the supplied key. Legal identity, authorization, customer protections and payment availability require separate evidence. A digest can reveal correlations with known documents. A deployed registry would expose the submitting address, digest and version. Keep product databases, private keys and personal records off-chain.

## Verification

Run the offline suite and browser checks using the commands in README.md. The public release snapshot records one run. This project review has no independent certification.
