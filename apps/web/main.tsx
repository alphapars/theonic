import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  FileJson2,
  ShieldCheck,
  ScanLine,
  Blocks,
  Fingerprint,
  BadgeCheck,
  Route,
  Cable,
  Database,
  ClipboardCheck,
  ShoppingBag,
  RefreshCw,
  Bot,
  Network,
  Terminal,
  BookOpen,
  Menu,
  X,
  Download,
  Upload,
} from "lucide-react";
import "@fontsource-variable/inter/wght.css";
import "@fontsource/ibm-plex-mono/latin-400.css";
import "./style.css";
import {
  generateManifest,
  validateDocument,
  validateManifest,
  calculateReadiness,
  parseJSON,
  hashManifest,
  signManifest,
  verifyManifest,
  previewAgentAccess,
  importProducts,
  importWooCommerce,
  limit,
  actions,
  type Product,
} from "../../packages/sdk/index.js";
import { fields } from "../../packages/sdk/schema.js";
import example from "../../fixtures/valid.json";
import sampleProducts from "../../fixtures/products.json";
import { documentation } from "./docs.js";
import { Security, Roadmap, GithubLink } from "./security.js";

const tools = [
  [
    "studio",
    "Merchant Manifest Studio",
    FileJson2,
    "Create and export a machine-readable merchant manifest.",
  ],
  [
    "validator",
    "Manifest Validator",
    ShieldCheck,
    "Check your manifest for schema errors and policy conflicts.",
  ],
  [
    "scanner",
    "Readiness Scanner",
    ScanLine,
    "Score your store’s readiness for autonomous agents.",
  ],
  [
    "signature",
    "Signature Lab",
    Fingerprint,
    "Sign and verify manifests with Ed25519.",
  ],
  [
    "integrations",
    "E-Commerce Integrations",
    Blocks,
    "Import product data from WooCommerce, JSON or CSV.",
  ],
  [
    "preview",
    "Agent Preview",
    Bot,
    "Simulate how an agent reads your store and access rules.",
  ],
  [
    "network",
    "Autheo Network Lab",
    Network,
    "Check testnet connectivity and inspect manifest hashes.",
  ],
  [
    "docs",
    "Developer Docs",
    Terminal,
    "Build with the TypeScript SDK, CLI and JSON Schema.",
  ],
] as const;
const plannedTools = [
  [
    "Agent Identity & KYA",
    BadgeCheck,
    "Check agent credentials, issuers and authorized scopes.",
  ],
  [
    "Cross-Protocol Router",
    Route,
    "Match agent requests to compatible commerce protocols.",
  ],
  [
    "MCP Integration",
    Cable,
    "Expose merchant data through Model Context Protocol tools.",
  ],
  [
    "Merchant Trust Registry",
    Database,
    "Publish and look up merchant manifest hashes on Autheo.",
  ],
  [
    "Mission Compliance Reporting",
    ClipboardCheck,
    "Compare agent actions with the limits of an assigned mission.",
  ],
  [
    "Shopify Integration",
    ShoppingBag,
    "Import product and inventory data from Shopify stores.",
  ],
  [
    "Automated Manifest Sync",
    RefreshCw,
    "Refresh manifest data when a storefront changes.",
  ],
] as const;
const names: Record<string, string> = {
  home: "Home",
  dashboard: "Dashboard",
  about: "About",
  roadmap: "Roadmap",
  security: "Security & Transparency",
  changelog: "Changelog",
  ...Object.fromEntries(tools.map((t) => t.slice(0, 2))),
};
function Brand() {
  return (
    <a className="brand" href="#home">
      <img src="/logo.jpg" alt="" />
      THEONIC
    </a>
  );
}
function Header({ page }: { page: string }) {
  const [open, set] = useState(false);
  const [menu, toggle] = useState(false);
  const head = useRef<HTMLElement>(null);
  useEffect(() => {
    function close(e: Event) {
      if (!head.current?.contains(e.target as Node)) {
        set(false);
        toggle(false);
      }
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") {
        set(false);
        toggle(false);
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  function link(id: string) {
    return (
      <a href={"#" + id} aria-current={page === id ? "page" : undefined}>
        {names[id]}
      </a>
    );
  }
  return (
    <header
      ref={head}
      onClick={(e) => {
        if ((e.target as Element).closest("a")) {
          set(false);
          toggle(false);
        }
      }}
    >
      <div className="wrap bar">
        <Brand />
        <nav className={menu ? "show" : ""}>
          {link("home")}
          <div className="drop">
            <button aria-expanded={open} onClick={() => set(!open)}>
              Toolkit <ChevronDown size={15} />
            </button>
            {open && (
              <div className="dropdown">
                {tools.map(([id, name, Icon]) => (
                  <a key={id} href={"#" + id}>
                    <Icon size={17} />
                    {name}
                  </a>
                ))}
              </div>
            )}
          </div>
          {link("docs")}
          {link("roadmap")}
          {link("about")}
          <a
            href="#security"
            aria-current={page === "security" ? "page" : undefined}
          >
            Security
          </a>
          <GithubLink />
        </nav>
        <a className="button launch" href="#dashboard">
          Open Dashboard <ArrowUpRight size={17} />
        </a>
        <button
          className="mobile"
          aria-label="Toggle navigation"
          aria-expanded={menu}
          onClick={() => toggle(!menu)}
        >
          {menu ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
function Docs({ page }: { page: string }) {
  if (page !== "docs")
    return (
      <article className="panel">
        <p>{documentation[page]}</p>
        {page === "about" && (
          <a href="https://www.autheo.com/docs/merchant-agent-readiness">
            Autheo Merchant Agent Readiness Kit ↗
          </a>
        )}
      </article>
    );
  return (
    <article className="panel">
      <div className="row">
        <a href="/schema.json" download>
          Download schema ↓
        </a>
        <a href="#studio">Open studio →</a>
      </div>
      {Object.entries(documentation)
        .slice(3)
        .map(([title, body]) => (
          <section key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </section>
        ))}
      <h2>Installation and CLI</h2>
      <pre>{`# Node 24 · from the source directory
npm ci
npm run build
npm link
theonic generate fixtures/valid.json > merchant.json
theonic validate merchant.json
theonic scan merchant.json
theonic import woocommerce https://store.example
theonic sign merchant.json > signed.json
theonic verify signed.json
theonic hash merchant.json`}</pre>
      <p>
        Commands emit JSON. Exit codes are 0 for success, 1 for failed
        verification or validation, and 2 for input errors.
      </p>
      <h2>TypeScript SDK</h2>
      <pre>{`import { parseJSON, validateManifest, signManifest } from 'theonic'
const manifest = parseJSON(raw)
if (validateManifest(manifest).valid) {
  const envelope = await signManifest(manifest)
  console.log(envelope.hash)
}`}</pre>
    </article>
  );
}
function Preview({ data, products }: { data: any; products: Product[] }) {
  const [region, set] = useState("US");
  const [action, choose] = useState("browse");
  const [protocol, select] = useState(
    String(data?.agentSupport?.acceptedAgentProtocols?.[0] ?? ""),
  );
  const [product, pick] = useState(0);
  const [issuer, setIssuer] = useState("");
  const [scopes, setScopes] = useState("");
  if (!validateManifest(data).valid)
    return (
      <p>
        Complete a valid manifest in{" "}
        <a href="#studio">Merchant Manifest Studio</a> or load the example.
      </p>
    );
  const result = previewAgentAccess(data, {
    region: region.toUpperCase(),
    action,
    protocol,
    product: products[product],
    kya: issuer
      ? { issuer, scopes: scopes.split(",").map((s) => s.trim()) }
      : undefined,
  });
  return (
    <>
      <p>
        Local simulation · No orders or payments. KYA inputs are hypothetical.
      </p>
      <div className="form">
        <label>
          Region
          <input value={region} onChange={(e) => set(e.target.value)} />
        </label>
        <label>
          Action
          <select value={action} onChange={(e) => choose(e.target.value)}>
            {actions.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          Protocol
          <input value={protocol} onChange={(e) => select(e.target.value)} />
        </label>
        <label>
          Product
          <select
            value={product}
            onChange={(e) => pick(Number(e.target.value))}
          >
            {products.length ? (
              products.map((p, i) => (
                <option key={i} value={i}>
                  {p.name}
                </option>
              ))
            ) : (
              <option>No snapshot imported</option>
            )}
          </select>
        </label>
        <label>
          Simulated issuer
          <input value={issuer} onChange={(e) => setIssuer(e.target.value)} />
        </label>
        <label>
          Simulated scopes
          <input value={scopes} onChange={(e) => setScopes(e.target.value)} />
        </label>
      </div>
      <h3>
        {result.allowed ? "Allowed by declared rules" : "Access restricted"}
      </h3>
      <pre>{snap(result)}</pre>
    </>
  );
}
function App() {
  const [page, go] = useState(location.hash.slice(1) || "home");
  const [raw, setRaw] = useState(snap(generateManifest({})));
  const [products, setProducts] = useState<Product[]>([]);
  const [message, set] = useState("");
  const [site, url] = useState("");
  const [form, showForm] = useState(true);
  const [revision, refresh] = useState(0);
  const [busy, working] = useState(false);
  const [checked, setReport] = useState<{
    source: string;
    result: Awaited<ReturnType<typeof validateDocument>>;
  }>();
  const report = checked?.source === raw ? checked.result : undefined;
  const [key, setKey] = useState("");
  const [verified, confirm] = useState("");
  const operation = useRef(0);
  useEffect(() => {
    function change() {
      operation.current++;
      working(false);
      go(location.hash.slice(1) || "home");
      set("");
      window.scrollTo(0, 0);
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  let parsed: any,
    problem = "";
  try {
    parsed = parseJSON(raw);
  } catch (e) {
    problem = String(e);
  }
  const envelope = parsed && typeof parsed === "object" && "manifest" in parsed;
  const data = envelope ? parsed.manifest : parsed;
  const scan = calculateReadiness(data);
  useEffect(() => {
    let active = true;
    setReport(undefined);
    confirm("");
    if (!problem)
      validateDocument(parsed).then((r) => {
        if (active) setReport({ source: raw, result: r });
      });
    return () => {
      active = false;
    };
  }, [raw]);
  function replace(obj: unknown) {
    setRaw(snap(obj));
    refresh((n) => n + 1);
    set("");
  }
  function load() {
    replace(example);
    setProducts(sampleProducts);
    showForm(true);
    set("Fictional example loaded.");
  }
  function run(task: (current: () => boolean) => Promise<void>) {
    const id = ++operation.current;
    working(true);
    const current = () => operation.current === id;
    task(current)
      .catch((e) => {
        if (current()) set(String(e));
      })
      .finally(() => {
        if (current()) working(false);
      });
  }
  function upload(file: File, product = false) {
    run(async (current) => {
      if (file.size > limit) throw Error("Maximum file size is 2 MiB.");
      const text = new TextDecoder("utf-8", { fatal: true }).decode(
        await file.arrayBuffer(),
      );
      if (!current()) return;
      if (product) {
        const rows = importProducts(
          text,
          file.name.toLowerCase().endsWith(".csv"),
        );
        setProducts(rows);
        set(rows.length + " products loaded.");
      } else {
        const value = parseJSON(text);
        replace(value);
        setProducts([]);
        showForm(false);
        set("Document imported.");
      }
    });
  }
  const file = (product = false) => (
    <label className="button">
      <Upload size={16} />
      {product ? "Import JSON or CSV" : "Import JSON"}
      <input
        className="file"
        type="file"
        disabled={busy}
        accept={product ? ".json,.csv" : ".json"}
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) upload(f, product);
          e.target.value = "";
        }}
      />
    </label>
  );
  const errors = report?.errors ?? [];
  const status =
    problem ||
    (!report
      ? "Checking…"
      : report.valid
        ? "Valid " + (envelope ? "signed envelope" : "manifest")
        : errors.length + " issues to resolve");
  const studio = page === "studio";
  const editable =
    data && typeof data === "object" && !Array.isArray(data) && !envelope;
  const content = !Object.hasOwn(names, page) ? (
    <a href="#home">Return home</a>
  ) : page === "home" ? (
    <Home />
  ) : page === "dashboard" ? (
    <>
      <div className="panel flow">
        <div>
          <h2>
            {data?.identity?.displayName &&
            typeof data.identity.displayName === "string"
              ? data.identity.displayName
              : "New manifest"}
          </h2>
          <p>
            {status} · {scan.score}/100 readiness
          </p>
        </div>
        <div className="row">
          <a className="button primary" href="#studio">
            Edit manifest
          </a>
          <a className="button" href="#validator">
            Validate
          </a>
          <a className="button" href="#signature">
            Sign
          </a>
        </div>
      </div>
      <Cards />
    </>
  ) : page === "security" ? (
    <Security />
  ) : page === "roadmap" ? (
    <Roadmap />
  ) : documentation[page] || page === "docs" ? (
    <Docs page={page} />
  ) : page === "network" ? (
    <NetworkLab key={raw} data={envelope && !report?.valid ? null : data} />
  ) : (
    <div className="panel">
      <div className="row">
        {page !== "integrations" && file()}
        <button disabled={busy} onClick={load}>
          Load example
        </button>
        {report?.valid && (
          <button
            onClick={() =>
              save(envelope ? "signed.json" : "merchant.json", parsed)
            }
          >
            <Download size={16} /> Download {envelope ? "envelope" : "manifest"}
          </button>
        )}
        {envelope && (
          <button
            disabled={busy || !report?.valid}
            onClick={() => replace(data)}
          >
            Extract manifest
          </button>
        )}
        {studio && (
          <a className="button primary" href="#validator">
            Validate <ArrowRight size={16} />
          </a>
        )}
      </div>
      {message && <p role="status">{message}</p>}
      {studio && (
        <>
          <p>
            Changes stay in this tab. Separate lists with commas. Download your
            work before leaving.
          </p>
          <div className="row">
            <button disabled={!editable || busy} onClick={() => showForm(true)}>
              Fields
            </button>
            <button disabled={busy} onClick={() => showForm(false)}>
              JSON
            </button>
            <button
              disabled={busy}
              onClick={() => {
                replace(generateManifest({}));
                setProducts([]);
                showForm(true);
              }}
            >
              New manifest
            </button>
          </div>
          {form && editable ? (
            <fieldset disabled={busy} className="draft">
              <Form
                key={revision}
                data={data}
                change={(obj) => setRaw(snap(obj))}
              />
            </fieldset>
          ) : (
            <textarea
              disabled={busy}
              aria-label="Manifest JSON"
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
            />
          )}
          <p>{status}</p>
        </>
      )}
      {page === "validator" && (
        <>
          <h2>{status}</h2>
          {[...errors, ...(report?.warnings ?? [])].map((e, i) => (
            <p key={i}>
              <strong>{e.field}</strong> · {e.code} · {e.fix}
            </p>
          ))}
          <div className="row">
            <a href="#studio">Edit manifest →</a>
            {report && (
              <button onClick={() => save("validation.json", report)}>
                Download report
              </button>
            )}
          </div>
          <textarea
            disabled={busy}
            aria-label="Document JSON"
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
          />
        </>
      )}
      {page === "scanner" && (
        <>
          <h2>{scan.score} / 100</h2>
          <p>
            THEONIC’s open-source assessment of declared fields. Scores provide
            no certification or security guarantee.
          </p>
          {scan.categories.map((c) => (
            <section key={c.name}>
              <h3>
                {c.name} · {c.score}/{c.max}
              </h3>
              <progress max={c.max} value={c.score} />
              <p>
                {c.missing.length
                  ? "Add or correct: " + c.missing.join(", ")
                  : "All checks passed."}
              </p>
            </section>
          ))}
        </>
      )}
      {page === "integrations" && (
        <>
          <h2>WooCommerce</h2>
          <p>
            Read up to 20 products from a public Store API. Review payment
            methods, permissions and policies in the studio.
          </p>
          <label>
            Store URL
            <input
              placeholder="https://store.example"
              value={site}
              onChange={(e) => url(e.target.value)}
            />
          </label>
          <div className="row">
            <button
              disabled={busy}
              onClick={() =>
                run(async (current) => {
                  const result = await importWooCommerce(site);
                  if (!current()) return;
                  setProducts(result.products);
                  replace(
                    generateManifest({ ...data, catalog: result.catalog }),
                  );
                  set(
                    result.products.length +
                      " products imported. Review the catalog in Merchant Manifest Studio.",
                  );
                })
              }
            >
              Import store
            </button>
            {file(true)}
            <a href="#studio">Review manifest →</a>
          </div>
          <h3>{products.length} products</h3>
          <pre>{snap(products)}</pre>
        </>
      )}
      {page === "signature" && (
        <>
          <p>
            Each signature uses a fresh, non-exportable Ed25519 key. Integrity
            checks alone cannot establish legal trust.
          </p>
          <p>{status}</p>
          {envelope ? (
            <>
              <label>
                Trusted public key (optional)
                <input
                  value={key}
                  disabled={busy}
                  onChange={(e) => {
                    setKey(e.target.value);
                    confirm("");
                  }}
                />
              </label>
              <button
                disabled={busy}
                onClick={() =>
                  run(async (current) => {
                    const valid = await verifyManifest(
                      parsed,
                      key.trim() || undefined,
                    );
                    if (current())
                      confirm(
                        valid ? "Signature verified." : "Verification failed.",
                      );
                  })
                }
              >
                Verify signature
              </button>
              <p role="status">{verified}</p>
            </>
          ) : (
            <button
              disabled={busy || !report?.valid}
              onClick={() =>
                run(async (current) => {
                  const signed = await signManifest(data);
                  if (!current()) return;
                  replace(signed);
                  set("Signed locally. Download the envelope to keep it.");
                })
              }
            >
              Sign manifest
            </button>
          )}
          <pre>{raw}</pre>
        </>
      )}
      {page === "preview" &&
        (envelope && !report?.valid ? (
          <p>Verify the signed envelope before previewing its contents.</p>
        ) : (
          <Preview key={raw} data={data} products={products} />
        ))}
    </div>
  );
  return (
    <>
      <Header page={page} />
      <main className="wrap">
        {page !== "home" && (
          <div className="title page">
            <h1>{names[page] ?? "Page unavailable"}</h1>
            <a href="#dashboard">
              Dashboard <ArrowRight size={16} />
            </a>
          </div>
        )}
        {content}
      </main>
      <footer className="wrap">
        <Brand />
        <a href="#docs">Docs</a>
        <a href="#roadmap">Roadmap</a>
        <a href="#changelog">Changelog</a>
        <a href="#about">About</a>
        <a href="#security">Security & Transparency</a>
        <GithubLink />
      </footer>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
function Orb() {
  return (
    <div className="orb" aria-hidden="true">
      <div className="ring outer" />
      <div className="ring ticks" />
      <div className="ring orbit" />
      <div className="ring inner" />
      <div className="ring core" />
      <img src="/logo.jpg" alt="" />
      {[0, 1, 2, 3, 4, 5].map((n) => (
        <div
          className="ray"
          key={n}
          style={{ transform: "rotate(" + n * 60 + "deg)" }}
        >
          <i />
        </div>
      ))}
    </div>
  );
}
function Cards() {
  return (
    <>
      <div className="cards">
        {tools.map(([id, name, Icon, description]) => (
          <a key={id} href={"#" + id}>
            <div className="cardtop">
              <span>
                <Icon size={25} strokeWidth={1.7} />
              </span>
              <ArrowUpRight size={19} />
            </div>
            <h3>{name}</h3>
            <p>{description}</p>
          </a>
        ))}
      </div>
      <section className="planned" aria-labelledby="planned-heading">
        <div className="title">
          <h2 id="planned-heading">Planned tools</h2>
          <a href="#roadmap">
            View roadmap <ArrowRight size={16} />
          </a>
        </div>
        <div className="cards">
          {plannedTools.map(([name, Icon, description]) => (
            <article key={name}>
              <div className="cardtop">
                <span>
                  <Icon size={25} strokeWidth={1.7} />
                </span>
                <strong className="soon" aria-label="Coming soon">
                  SØØN
                </strong>
              </div>
              <h3>{name}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
function Home() {
  return (
    <>
      <section className="hero">
        <div className="heroText">
          <div className="eyebrow">
            <i /> Autheo Ecosystem
          </div>
          <h1>
            Agentic Commerce
            <br />
            <span>Developer Toolkit</span>
          </h1>
          <p>
            Open-source tools to create, validate, and sign merchant manifests
            for AI agents on the Autheo network.
          </p>
          <div className="row">
            <a className="button primary" href="#studio">
              Create Manifest <ArrowRight size={18} />
            </a>
            <a className="button" href="#docs">
              <BookOpen size={18} /> Read Docs
            </a>
          </div>
        </div>
        <Orb />
      </section>
      <section className="toolkit">
        <div className="title">
          <h2>THEONIC Toolkit</h2>
          <a href="#dashboard">
            View dashboard <ArrowRight size={16} />
          </a>
        </div>
        <Cards />
      </section>
      <section className="intro">
        <div>
          <h2>From storefront to agent</h2>
          <p>
            Store policies, prices and checkout rules often live on separate
            pages. A merchant manifest gives agents one place to discover your
            catalog, check permissions and find the right checkout path.
          </p>
        </div>
        <a className="button" href="#about">
          About THEONIC <ArrowRight size={16} />
        </a>
      </section>
    </>
  );
}
function save(name: string, value: unknown) {
  const a = document.createElement("a");
  a.download = name;
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const snap = (value: unknown) => JSON.stringify(value, null, 2);
const get = (obj: any, path: string) =>
  path.split(".").reduce((value, key) => value?.[key], obj);
const label = (value: string) =>
  value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (s) => s.toUpperCase())
    .replace(/Kya/g, "KYA")
    .replace(/Url/g, "URL")
    .replace(/\bId\b/g, "ID");
function controls(node: any, path = ""): string[] {
  return node.properties
    ? Object.entries(node.properties).flatMap(([key, field]) =>
        controls(field, path ? path + "." + key : key),
      )
    : [path];
}
const hints: Record<string, string> = {
  merchantId: "did:web:store.example",
  allowed: "US, CA",
  disallowed: "GB",
  shippingRegions: "US, CA",
  acceptedAgentProtocols: "acp.checkoutSession",
  acceptedSettlementRails: "card.network",
  acceptedPaymentProtocols: "card.network.token",
  feedFormat: "schema.org.product.v2",
  allowedActions: "browse, quote, checkout",
  requiredScopes: "catalog.read",
  acceptedIssuers: "did:web:issuer.example",
};
function Form({ data, change }: { data: any; change: (obj: any) => void }) {
  function edit(path: string, node: any, value: string) {
    const draft = structuredClone(data);
    if (
      path === "identity.website" &&
      draft.endpoints?.manifestUrl &&
      data.identity?.website
    ) {
      try {
        if (
          new URL("/.well-known/merchant.json", data.identity.website).href ===
          draft.endpoints.manifestUrl
        )
          delete draft.endpoints.manifestUrl;
      } catch {}
    }
    const parts = path.split(".");
    const key = parts.pop()!;
    let target = draft;
    for (const part of parts) {
      if (
        !target[part] ||
        typeof target[part] !== "object" ||
        Array.isArray(target[part])
      )
        target[part] = {};
      target = target[part];
    }
    if (node.anyOf && value.startsWith("{")) {
      try {
        target[key] = parseJSON(value);
      } catch {
        target[key] = value;
      }
    } else if (value === "" && key !== "disallowed" && key !== "allowedActions")
      delete target[key];
    else if (node.type === "array")
      target[key] = value
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    else if (node.type === "boolean") target[key] = value === "true";
    else if (node.type === "integer") target[key] = Number(value);
    else target[key] = value;
    change(generateManifest(draft));
  }
  return (
    <>
      {Object.entries(fields).map(([section, node]) => (
        <details key={section} open={section === "identity"}>
          <summary>{label(section)}</summary>
          <div className="form">
            {controls(node, section).map((path) => {
              const key = path.split(".").at(-1)!;
              const rule = get(
                { [section]: node },
                path.split(".").join(".properties."),
              );
              const val = get(data, path);
              const display = Array.isArray(val)
                ? val
                    .map((item) =>
                      typeof item === "string" ? item : snap(item),
                    )
                    .join(", ")
                : typeof val === "object"
                  ? snap(val)
                  : String(val ?? "");
              return (
                <label key={path}>
                  {label(key)}
                  {rule.type === "boolean" ? (
                    <select
                      value={display}
                      onChange={(e) => edit(path, rule, e.target.value)}
                    >
                      <option value="">Select</option>
                      <option value="true">Yes</option>
                      <option value="false">No</option>
                    </select>
                  ) : (
                    <input
                      type={rule.type === "integer" ? "number" : "text"}
                      key={display}
                      defaultValue={display}
                      placeholder={
                        hints[key] ??
                        (rule.format === "https" || rule.anyOf
                          ? "https://…"
                          : "")
                      }
                      onBlur={(e) => {
                        if (e.target.value !== display)
                          edit(path, rule, e.target.value);
                      }}
                    />
                  )}
                </label>
              );
            })}
          </div>
        </details>
      ))}
    </>
  );
}
function NetworkLab({ data }: { data: unknown }) {
  const [info, set] = useState("");
  const [wallet, setWallet] = useState("");
  const [hash, setHash] = useState("");
  const [expected, expect] = useState("");
  async function connect() {
    const provider = (window as any).ethereum;
    if (!provider) throw Error("Install an EVM wallet extension to connect.");
    const accounts = await provider.request({ method: "eth_requestAccounts" });
    const chain = await provider.request({ method: "eth_chainId" });
    if (
      !Array.isArray(accounts) ||
      !/^0x[a-f0-9]{40}$/i.test(accounts[0]) ||
      typeof chain !== "string" ||
      !/^0x[0-9a-f]+$/i.test(chain)
    )
      throw Error("Invalid wallet response.");
    setWallet(
      accounts[0] +
        " · Chain " +
        Number(chain) +
        (Number(chain) === 21270
          ? " · Autheo Testnet"
          : " · Select Autheo Testnet in your wallet."),
    );
  }
  async function probe() {
    set("Checking RPC…");
    const result = await fetch("https://rpc.testnet.autheo.com", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "eth_chainId",
        params: [],
      }),
      signal: AbortSignal.timeout(8000),
    }).then((r) => r.json());
    set(
      result?.jsonrpc === "2.0" && result.id === 1 && result.result === "0x5316"
        ? "Connected · Autheo Testnet (21270)"
        : "Unexpected RPC response.",
    );
  }
  return (
    <div className="panel">
      <h2>Autheo Testnet</h2>
      <p>EVM chain ID 21270 · THEO · https://rpc.testnet.autheo.com</p>
      <div className="row">
        <button
          onClick={() =>
            probe().catch(() =>
              set("RPC unavailable. Check connectivity or browser access."),
            )
          }
        >
          Check RPC
        </button>
        <button onClick={() => connect().catch((e) => setWallet(e.message))}>
          Connect wallet
        </button>
        <a href="https://evm-explorer.testnet.autheo.com">Explorer ↗</a>
        <a href="https://faucet.testnet.autheo.com">Faucet ↗</a>
      </div>
      <p role="status">
        {info} {wallet}
      </p>
      <h3>Local SHA-256 comparison</h3>
      <label>
        Expected hash (optional)
        <input value={expected} onChange={(e) => expect(e.target.value)} />
      </label>
      <button
        onClick={() =>
          hashManifest(data)
            .then(setHash)
            .catch(() => setHash("Load a valid manifest first."))
        }
      >
        Calculate hash
      </button>
      {hash && (
        <pre>
          {hash}
          {expected && hash.length === 64
            ? hash === expected.trim().toLowerCase()
              ? " · Match"
              : " · Mismatch"
            : ""}
        </pre>
      )}
      <p>Read-only lab. No registry deployment or transaction is required.</p>
    </div>
  );
}
