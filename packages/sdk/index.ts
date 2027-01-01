import { check, signed } from "./checks.cjs";
import canonicalize from "canonicalize";
import { visit } from "jsonc-parser";

import { schema, envelopeSchema } from "./schema.js";
export { schema, actions } from "./schema.js";

export type Manifest = {
  version: "0.1";
  lastUpdated: string;
  identity: {
    merchantId: string;
    displayName: string;
    legalEntity: string;
    website: string;
    contact: { email: string; phone?: string; address?: string };
    merchantCredentialRef?: string;
  };
  policies: {
    returns: string | object;
    shipping: string | object;
    shippingRegions: string[];
    privacy: string;
    terms: string;
    disputes?: string | object;
    geoRestrictions: { allowed: string[]; disallowed: string[] };
  };
  catalog: {
    catalogFeed: string;
    feedFormat: string;
    inventorySignal?: string;
    updateCadence?: string;
  };
  agentSupport: {
    acceptsKyaAgents: boolean;
    kyaPolicy?: {
      requiredScopes: string[];
      acceptedIssuers: string[];
      constraints?: string;
    };
    acceptedAgentProtocols: string[];
    accessPolicy: { allowedActions: string[]; requiresKya: boolean };
  };
  paymentRoutes: { acceptedPaymentProtocols: string[] };
  settlementRails: { acceptedSettlementRails: string[] };
  compliance: {
    jurisdiction: string;
    kybReference?: string;
    salesTaxBehavior?: string;
    regulatedCategories?: string[];
  };
  trust: {
    readinessScore?: number;
    attestations?: string[];
    auditLog?: string;
  };
  endpoints: {
    manifestUrl: string;
    checkoutEndpoint: string;
    agentContactEndpoint?: string;
    webmcpEndpoint?: string;
    mcpEndpoint?: string;
  };
};
export type Envelope = {
  manifest: Manifest;
  algorithm: "Ed25519";
  hash: string;
  publicKey: string;
  signature: string;
};
export type Issue = { code: string; field: string; fix: string };
export const limit = 2 * 1024 * 1024;
const reservedKeys = new Set(["__proto__", "constructor", "prototype"]);
function checkValue(value: unknown, depth = 0): void {
  if (depth > 32) throw Error("DEPTH: Maximum nesting is 32.");
  if (typeof value === "string" && !value.isWellFormed())
    throw Error("Invalid Unicode.");
  if (typeof value === "number" && !Number.isFinite(value))
    throw Error("Invalid JSON number.");
  if (value === null || ["string", "number", "boolean"].includes(typeof value))
    return;
  if (
    !value ||
    typeof value !== "object" ||
    (!Array.isArray(value) &&
      ![null, Object.prototype].includes(Object.getPrototypeOf(value)))
  )
    throw Error("Expected a plain JSON value.");
  for (const [key, item] of Object.entries(value)) {
    if (reservedKeys.has(key) || !key.isWellFormed())
      throw Error("Reserved or malformed property.");
    checkValue(item, depth + 1);
  }
}
function checkSize(raw: string) {
  if (raw.length > limit || new TextEncoder().encode(raw).length > limit)
    throw Error("SIZE: Maximum file size is 2 MiB.");
}
export function parseJSON(raw: string): unknown {
  checkSize(raw);
  const stack: Set<string>[] = [];
  let depth = 0;
  visit(raw, {
    onObjectBegin() {
      stack.push(new Set());
      if (++depth > 32) throw Error("DEPTH: Maximum nesting is 32.");
    },
    onObjectEnd() {
      stack.pop();
      depth--;
    },
    onArrayBegin() {
      if (++depth > 32) throw Error("DEPTH: Maximum nesting is 32.");
    },
    onArrayEnd() {
      depth--;
    },
    onObjectProperty(key, _o, _l, _r, _c, path) {
      const field = [...path(), key].join(".");
      if (stack.at(-1)?.has(key))
        throw Error("DUPLICATE: " + field + " — keep only one value.");
      if (reservedKeys.has(key)) throw Error("Reserved property: " + field);
      stack.at(-1)?.add(key);
    },
  });
  const value = JSON.parse(raw);
  checkValue(value);
  return value;
}
export function isHttps(value: string) {
  try {
    if (
      typeof value !== "string" ||
      /[\u0000-\u001f\u007f]/.test(value) ||
      !/^https:\/\/[^/?#]+/i.test(value)
    )
      return false;
    const u = new URL(value);
    return (
      /^https:\/\//i.test(value) &&
      !/[\s\\]/.test(value) &&
      !value.split(/[/?#]/)[2]?.includes("@") &&
      !u.password &&
      !u.username &&
      u.protocol === "https:"
    );
  } catch {
    return false;
  }
}

export function generateManifest(input: Partial<Manifest>) {
  const draft = {
    ...input,
    version: "0.1" as const,
    lastUpdated: new Date().toISOString(),
  };
  const website = input.identity?.website;
  if (website && isHttps(website) && !input.endpoints?.manifestUrl) {
    draft.endpoints = {
      ...input.endpoints,
      manifestUrl: new URL("/.well-known/merchant.json", website).href,
    } as Manifest["endpoints"];
  }
  return draft;
}
const known = [
  "acp.checkoutSession",
  "ucp.universalCart",
  "mcp.toolBridge",
  "a2a.directNegotiation",
  "ap2.mandate",
  "card.network.token",
  "x402.http.usdc",
  "chain.stablecoin.signedTransfer",
  "card.network",
  "chain.stablecoin.usdc.evm",
];
export function validateManifest(input: unknown) {
  const errors: Issue[] = [],
    warnings: Issue[] = [];
  try {
    checkValue(input);
    checkSize(JSON.stringify(input));
  } catch {
    return {
      valid: false,
      errors: [
        {
          field: "root",
          code: "INPUT",
          fix: "Use plain, finite JSON with valid Unicode, a maximum depth of 32 and a 2 MiB size limit.",
        },
      ],
      warnings,
    };
  }
  if (!check(input)) {
    for (const e of check.errors ?? []) {
      const field =
        [
          e.instancePath.slice(1).replaceAll("/", "."),
          e.params.missingProperty ?? e.params.additionalProperty,
        ]
          .filter(Boolean)
          .join(".") || "root";
      const fix =
        e.keyword === "required"
          ? "Provide this field."
          : e.keyword === "additionalProperties"
            ? "Remove the unknown property."
            : e.keyword === "format"
              ? "Enter a valid " + e.params.format + " value."
              : e.keyword === "pattern"
                ? "Use the documented format: " + e.params.pattern
                : e.keyword === "uniqueItems"
                  ? "Remove duplicate entries."
                  : "Value " + e.message;
      errors.push({ field, code: e.keyword.toUpperCase(), fix });
    }
  } else {
    const {
      agentSupport: a,
      policies: p,
      identity,
      endpoints,
      lastUpdated,
    } = input;
    for (const [field, value] of Object.entries({
      "catalog.catalogFeed": input.catalog.catalogFeed,
      "policies.returns.details":
        typeof p.returns === "object"
          ? (p.returns as { details?: string }).details
          : undefined,
      "policies.shipping.details":
        typeof p.shipping === "object"
          ? (p.shipping as { details?: string }).details
          : undefined,
      "policies.disputes.details":
        typeof p.disputes === "object"
          ? (p.disputes as { details?: string }).details
          : undefined,
      "trust.auditLog": input.trust.auditLog,
      ...Object.fromEntries(
        (input.trust.attestations ?? []).map((v, i) => [
          "trust.attestations." + i,
          v,
        ]),
      ),
    })) {
      if (value !== undefined && !isHttps(value))
        errors.push({ field, code: "URL", fix: "Enter a valid HTTPS URL." });
    }
    for (const [path, value] of Object.entries({
      ...endpoints,
      ...p,
      website: identity.website,
    })) {
      if (typeof value === "string" && !isHttps(value))
        errors.push({
          field: path,
          code: "URL",
          fix: "Use an absolute HTTPS URL without credentials.",
        });
    }
    if (!isHttps(identity.website) || !isHttps(endpoints.manifestUrl))
      return { valid: false, errors, warnings };
    if (
      !Number.isFinite(Date.parse(lastUpdated)) ||
      Date.parse(lastUpdated) > Date.now() + 60000
    )
      errors.push({
        field: "lastUpdated",
        code: "FUTURE",
        fix: "Use the current UTC time.",
      });
    if (a.accessPolicy.requiresKya && !a.acceptsKyaAgents)
      errors.push({
        field: "agentSupport.accessPolicy.requiresKya",
        code: "POLICY",
        fix: "Enable KYA acceptance or remove the requirement.",
      });
    if (a.acceptsKyaAgents && !a.kyaPolicy)
      errors.push({
        field: "agentSupport.kyaPolicy",
        code: "POLICY",
        fix: "Declare scopes and issuers.",
      });
    if (
      p.geoRestrictions.allowed.some((x) =>
        p.geoRestrictions.disallowed.includes(x),
      )
    )
      errors.push({
        field: "policies.geoRestrictions",
        code: "REGION",
        fix: "Remove conflicting regions.",
      });
    if (
      new URL(identity.website).origin !== new URL(endpoints.manifestUrl).origin
    )
      errors.push({
        field: "endpoints.manifestUrl",
        code: "ORIGIN",
        fix: "Use the storefront origin.",
      });
    for (const [field, items] of Object.entries({
      "agentSupport.acceptedAgentProtocols": a.acceptedAgentProtocols,
      "paymentRoutes.acceptedPaymentProtocols":
        input.paymentRoutes.acceptedPaymentProtocols,
      "settlementRails.acceptedSettlementRails":
        input.settlementRails.acceptedSettlementRails,
    })) {
      for (const item of items)
        if (!known.includes(item))
          warnings.push({
            field,
            code: "CUSTOM_PROTOCOL",
            fix: "Confirm support for " + item + " with the merchant.",
          });
    }
  }
  return { valid: !errors.length, errors, warnings };
}
export function requireValid(input: unknown): Manifest {
  const report = validateManifest(input);
  if (!report.valid) throw Error(JSON.stringify(report));
  return input as Manifest;
}
export function canonicalizeManifest(input: unknown) {
  checkValue(input);
  checkSize(JSON.stringify(input));
  const result = canonicalize(input);
  if (!result) throw Error("Invalid Unicode or JSON.");
  return result;
}
const encode = (input: unknown) =>
  new TextEncoder().encode(canonicalizeManifest(input));
const hex = (bytes: ArrayBuffer) =>
  Array.from(new Uint8Array(bytes), (n) =>
    n.toString(16).padStart(2, "0"),
  ).join("");
const bytes = (s: string) =>
  Uint8Array.from(s.match(/../g)!, (b) => parseInt(b, 16));
export async function hashManifest(input: unknown) {
  return hex(
    await crypto.subtle.digest("SHA-256", encode(requireValid(input))),
  );
}
export async function signManifest(input: unknown): Promise<Envelope> {
  const manifest = structuredClone(requireValid(input));
  const keys = (await crypto.subtle.generateKey("Ed25519", false, [
    "sign",
    "verify",
  ])) as CryptoKeyPair;
  const hash = await hashManifest(manifest);
  const publicKey = hex(await crypto.subtle.exportKey("raw", keys.publicKey));
  const payload = { manifest, hash, publicKey, algorithm: "Ed25519" as const };
  const signature = hex(
    await crypto.subtle.sign("Ed25519", keys.privateKey, encode(payload)),
  );
  const envelope = { ...payload, signature };
  checkSize(JSON.stringify(envelope));
  return envelope;
}
export async function verifyManifest(input: unknown, expectedKey?: string) {
  try {
    checkValue(input);
    checkSize(JSON.stringify(input));
    if (!signed(input) || !validateManifest(input.manifest).valid) return false;
    const { signature, ...payload } = structuredClone(input);
    if (expectedKey !== undefined && expectedKey !== payload.publicKey)
      return false;
    const key = await crypto.subtle.importKey(
      "raw",
      bytes(payload.publicKey),
      "Ed25519",
      false,
      ["verify"],
    );
    return (
      payload.hash === (await hashManifest(payload.manifest)) &&
      (await crypto.subtle.verify(
        "Ed25519",
        key,
        bytes(signature),
        encode(payload),
      ))
    );
  } catch {
    return false;
  }
}
export async function validateDocument(input: unknown) {
  if (input && typeof input === "object" && "manifest" in input) {
    const report = validateManifest(input.manifest);
    if (!(await verifyManifest(input))) {
      report.errors.push({
        field: "signature",
        code: "SIGNATURE",
        fix: "Check the envelope, hash, key and signature against the original.",
      });
      report.valid = false;
    }
    return report;
  }
  return validateManifest(input);
}

export * from "./tools.js";
