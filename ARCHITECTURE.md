# Architecture

The root package builds three entry points. packages/sdk contains the schema, document engine, local signatures, importer, scoring and preview. packages/cli adds file I/O and the HTTPS reader. apps/web uses the same SDK in React. server.mjs serves dist/site and the constrained import route.

TypeScript emits SDK and CLI modules. compile.mjs generates standalone Ajv validators for a browser policy that prohibits runtime code generation. Vite bundles those validators with the UI. The API returns product snapshots only. The browser keeps merchant data in memory. The registry is a separate Solidity prototype.
