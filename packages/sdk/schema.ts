const text = { type: "string", pattern: "\\S", maxLength: 512 };
const url = { ...text, format: "https" };
const list = (items: object = text) => ({
  type: "array",
  items,
  minItems: 1,
  maxItems: 100,
  uniqueItems: true,
});
const protocol = {
  ...text,
  pattern: "^[a-zA-Z][a-zA-Z0-9_-]*(\\.[a-zA-Z0-9_-]+)+$",
};
const object = (
  properties: Record<string, object>,
  required: string[] = [],
) => ({ type: "object", properties, required, additionalProperties: false });
const policy = {
  anyOf: [url, object({ summary: text, details: url }, ["summary"])],
};
const regions = list({
  ...text,
  pattern: "^(?:[A-Z]{2}(?:-[A-Z0-9]{1,3})?|WORLD)$",
});
export const actions = ["browse", "quote", "checkout"];
export const fields = {
  identity: object(
    {
      merchantId: text,
      displayName: text,
      legalEntity: text,
      website: url,
      contact: object(
        { email: { ...text, format: "email" }, phone: text, address: text },
        ["email"],
      ),
      merchantCredentialRef: text,
    },
    ["merchantId", "displayName", "legalEntity", "website", "contact"],
  ),
  policies: object(
    {
      returns: policy,
      shipping: policy,
      shippingRegions: regions,
      privacy: url,
      terms: url,
      disputes: policy,
      geoRestrictions: object(
        { allowed: regions, disallowed: { ...regions, minItems: 0 } },
        ["allowed", "disallowed"],
      ),
    },
    [
      "returns",
      "shipping",
      "shippingRegions",
      "privacy",
      "terms",
      "geoRestrictions",
    ],
  ),
  catalog: object(
    {
      catalogFeed: url,
      feedFormat: protocol,
      inventorySignal: text,
      updateCadence: text,
    },
    ["catalogFeed", "feedFormat"],
  ),
  agentSupport: object(
    {
      acceptsKyaAgents: { type: "boolean" },
      kyaPolicy: object(
        { requiredScopes: list(), acceptedIssuers: list(), constraints: text },
        ["requiredScopes", "acceptedIssuers"],
      ),
      acceptedAgentProtocols: list(protocol),
      accessPolicy: object(
        {
          allowedActions: { ...list({ enum: actions }), minItems: 0 },
          requiresKya: { type: "boolean" },
        },
        ["allowedActions", "requiresKya"],
      ),
    },
    ["acceptsKyaAgents", "acceptedAgentProtocols", "accessPolicy"],
  ),
  paymentRoutes: object({ acceptedPaymentProtocols: list(protocol) }, [
    "acceptedPaymentProtocols",
  ]),
  settlementRails: object({ acceptedSettlementRails: list(protocol) }, [
    "acceptedSettlementRails",
  ]),
  compliance: object(
    {
      jurisdiction: text,
      kybReference: text,
      salesTaxBehavior: text,
      regulatedCategories: list(),
    },
    ["jurisdiction"],
  ),
  trust: object({
    readinessScore: { type: "integer", minimum: 0, maximum: 100 },
    attestations: list(url),
    auditLog: url,
  }),
  endpoints: object(
    {
      manifestUrl: url,
      checkoutEndpoint: url,
      agentContactEndpoint: url,
      webmcpEndpoint: url,
      mcpEndpoint: url,
    },
    ["manifestUrl", "checkoutEndpoint"],
  ),
};
export const schema = {
  $schema: "http://json-schema.org/draft-07/schema#",
  $id: "urn:theonic:merchant:0.1",
  ...object(
    {
      version: { const: "0.1" },
      lastUpdated: {
        type: "string",
        format: "date-time",
        pattern:
          "^\\d{4}-\\d{2}-\\d{2}T(?:[01]\\d|2[0-3]):[0-5]\\d:[0-5]\\d(?:\\.\\d{1,9})?Z$",
      },
      ...fields,
    },
    ["version", "lastUpdated", ...Object.keys(fields)],
  ),
};
export const envelopeSchema = object(
  {
    manifest: schema,
    algorithm: { const: "Ed25519" },
    hash: { type: "string", pattern: "^[a-f0-9]{64}$" },
    publicKey: { type: "string", pattern: "^[a-f0-9]{64}$" },
    signature: { type: "string", pattern: "^[a-f0-9]{128}$" },
  },
  ["manifest", "algorithm", "hash", "publicKey", "signature"],
);
