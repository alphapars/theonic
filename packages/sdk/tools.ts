import {
  requireValid,
  isHttps,
  parseJSON,
  validateManifest,
  limit,
} from "./index.js";
import { parse } from "csv-parse/browser/esm/sync";

const criteria: Record<string, string[]> = {
  Identity: [
    "identity.merchantId",
    "identity.displayName",
    "identity.legalEntity",
    "identity.website",
    "identity.contact.email",
  ],
  Catalog: [
    "catalog.catalogFeed",
    "catalog.feedFormat",
    "catalog.inventorySignal",
    "catalog.updateCadence",
  ],
  Policies: [
    "policies.returns",
    "policies.shipping",
    "policies.privacy",
    "policies.terms",
    "policies.geoRestrictions",
  ],
  "Agent compatibility": [
    "agentSupport.acceptsKyaAgents",
    "agentSupport.acceptedAgentProtocols",
    "agentSupport.accessPolicy",
    "endpoints.checkoutEndpoint",
  ],
  "Payment and settlement": [
    "paymentRoutes.acceptedPaymentProtocols",
    "settlementRails.acceptedSettlementRails",
    "policies.disputes",
  ],
  "Security and trust": [
    "identity.merchantCredentialRef",
    "trust.attestations",
    "trust.auditLog",
  ],
};
export function calculateReadiness(input: unknown) {
  const { errors } = validateManifest(input);
  const categories = Object.entries(criteria).map(([name, paths], i) => {
    const weight = [3, 5, 3, 5, 5, 5][i];
    const missing = paths.filter((path) => {
      const value = path.split(".").reduce<any>((v, key) => v?.[key], input);
      return (
        value == null ||
        errors.some(
          ({ field }) =>
            field === "root" ||
            field === path ||
            field.startsWith(path + ".") ||
            path.startsWith(field + "."),
        )
      );
    });
    return {
      name,
      max: paths.length * weight,
      score: (paths.length - missing.length) * weight,
      missing,
    };
  });
  return { score: categories.reduce((n, c) => n + c.score, 0), categories };
}
export type Product = {
  name: string;
  id: string;
  price?: string;
  currency?: string;
  inStock?: boolean;
};
export function importProducts(raw: string, csv = false): Product[] {
  if (raw.length > limit || new TextEncoder().encode(raw).length > limit)
    throw Error("Maximum file size is 2 MiB.");
  const data = csv
    ? parse(raw, {
        columns(headers: string[]) {
          if (
            new Set(headers).size !== headers.length ||
            headers.some((x) =>
              ["__proto__", "constructor", "prototype"].includes(x),
            )
          )
            throw Error("Invalid CSV headers.");
          return headers;
        },
        skip_empty_lines: true,
        max_record_size: 65536,
        bom: true,
        trim: true,
      })
    : parseJSON(raw);
  if (!Array.isArray(data) || !data.length || data.length > 5000)
    throw Error("Provide an array of 1–5,000 products.");
  const ids = new Set<string>();
  return data.map((row, i) => {
    if (!row || typeof row !== "object" || Array.isArray(row))
      throw Error("Expected a product object.");
    const name = row?.name ?? row?.Name;
    const id = row?.sku || row?.SKU || row?.id || row?.ID;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 4096 ||
      !name.isWellFormed() ||
      !["string", "number"].includes(typeof id) ||
      !String(id).trim() ||
      String(id).length > 512 ||
      (typeof id === "number" && !Number.isSafeInteger(id))
    )
      throw Error("Product " + (i + 1) + " needs a name and SKU or ID.");
    if (ids.has(String(id))) throw Error("Duplicate product identifier.");
    ids.add(String(id));
    const prices = row.prices;
    if (prices != null && (typeof prices !== "object" || Array.isArray(prices)))
      throw Error("Invalid price object.");
    const amount = prices?.price ?? row.price ?? row["Regular price"];
    const currency = prices?.currency_code ?? row.currency;
    const minor = prices?.currency_minor_unit;
    const stock = row.is_in_stock ?? row.inStock ?? row["In stock?"];
    const product: Product = { name, id: String(id) };
    if (amount != null && amount !== "") {
      if (
        !["string", "number"].includes(typeof amount) ||
        String(amount).length > 30 ||
        !/^\d+(\.\d+)?$/.test(String(amount))
      )
        throw Error("Invalid price for product " + (i + 1));
      if (prices) {
        if (
          !Number.isInteger(minor) ||
          minor < 0 ||
          minor > 8 ||
          !/^\d+$/.test(amount)
        )
          throw Error("Invalid currency units.");
        const digits = String(amount).padStart(minor + 1, "0");
        product.price = minor
          ? digits.slice(0, -minor) + "." + digits.slice(-minor)
          : digits;
      } else product.price = String(amount);
    }
    if (currency) {
      if (typeof currency !== "string" || !/^[A-Z]{3}$/.test(currency))
        throw Error("Invalid currency code.");
      product.currency = currency;
    }
    if ([true, "true", "1", 1].includes(stock)) product.inStock = true;
    if ([false, "false", "0", 0].includes(stock)) product.inStock = false;
    if (stock != null && stock !== "" && product.inStock === undefined)
      throw Error("Invalid stock flag.");
    return product;
  });
}
export async function importWooCommerce(
  site: string,
  read?: (url: string) => Promise<string>,
) {
  if (!isHttps(site) || site.length > 1024 || /[?#]/.test(site))
    throw Error("Enter a public HTTPS store URL without a query or fragment.");
  const feed = new URL(site);
  feed.hash = "";
  feed.search = "";
  feed.pathname =
    feed.pathname.replace(/\/$/, "") + "/wp-json/wc/store/v1/products";
  feed.searchParams.set("per_page", "20");
  const catalogFeed = feed.href;
  const raw = read
    ? await read(catalogFeed)
    : await fetch("/api/woocommerce", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site }),
        signal: AbortSignal.timeout(12000),
      }).then(async (res) => {
        if (!res.ok)
          throw Error(
            "Store API unavailable. Check the public products endpoint.",
          );
        return res.text();
      });
  return {
    catalog: {
      catalogFeed,
      feedFormat: "woocommerce.store.v1",
      inventorySignal: "is_in_stock",
    },
    products: importProducts(raw),
  };
}
export function previewAgentAccess(
  input: unknown,
  request: {
    action: string;
    region: string;
    protocol: string;
    product?: Product;
    kya?: { issuer: string; scopes: string[] };
  },
) {
  const m = requireValid(input);
  const a = m.agentSupport,
    p = m.policies;
  const match = (regions: string[]) =>
    regions.some(
      (r) =>
        r === "WORLD" ||
        r === request.region ||
        request.region.startsWith(r + "-"),
    );
  const reasons: string[] = [];
  if (!/^[A-Z]{2}(?:-[A-Z0-9]{1,3})?$/.test(request.region))
    reasons.push("Invalid region");
  if (request.kya && !a.acceptsKyaAgents) reasons.push("KYA agents restricted");
  if (!a.accessPolicy.allowedActions.includes(request.action))
    reasons.push("Action restricted");
  if (!a.acceptedAgentProtocols.includes(request.protocol))
    reasons.push("Protocol unsupported");
  if (!match(p.geoRestrictions.allowed) || match(p.geoRestrictions.disallowed))
    reasons.push("Region restricted");
  if (request.action === "checkout" && !match(p.shippingRegions))
    reasons.push("Shipping unavailable");
  if (request.action === "checkout" && request.product?.inStock === false)
    reasons.push("Out of stock");
  if (a.accessPolicy.requiresKya || request.kya) {
    const k = a.kyaPolicy;
    if (
      !request.kya ||
      !k?.acceptedIssuers.includes(request.kya.issuer) ||
      !k.requiredScopes.every((s) => request.kya!.scopes.includes(s))
    )
      reasons.push("KYA issuer or scopes missing");
    if (k?.constraints)
      reasons.push("Manual review required: " + k.constraints);
  }
  return {
    allowed: !reasons.length,
    reasons,
    merchant: m.identity.displayName,
    catalog: m.catalog,
    product: request.product,
    protocols: a.acceptedAgentProtocols,
    payments: m.paymentRoutes,
    settlement: m.settlementRails,
    shipping: p.shipping,
    returns: p.returns,
  };
}
