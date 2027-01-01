import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  ShieldCheck,
  KeyRound,
  Network,
  FileCheck2,
} from "lucide-react";

const repository = "https://github.com/alphapars/theonic";
export function GithubLink() {
  return (
    <a href={repository} className="github">
      GitHub <ArrowUpRight size={15} />
    </a>
  );
}

export function Roadmap() {
  return (
    <div className="roadmap">
      <a
        className="roadmapArt"
        href="/roadmap.jpg"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Open the full-size THEONIC roadmap"
      >
        <img
          src="/roadmap.jpg"
          width="1280"
          height="720"
          alt="THEONIC roadmap with six connected phases"
        />
      </a>
      <ol className="phases">
        <li>Foundation &amp; MVP</li>
        <li>Security &amp; Developer Tools</li>
        <li>Merchant Integration</li>
        <li>Agent Identity &amp; KYA</li>
        <li>Cross-Protocol Commerce</li>
        <li>Global Commerce Infrastructure</li>
      </ol>
      <div className="panel security">
        <section>
          <h2>Available now</h2>
          <p>
            Create and validate merchant manifests, import public WooCommerce
            products or local files, score readiness, sign documents and
            simulate agent access. The SDK and CLI share the same validation
            engine.
          </p>
          <p>
            The Autheo lab checks the testnet RPC, requests wallet access and
            compares hashes locally. The registry prototype compiles locally.
          </p>
        </section>
        <section>
          <h2>Planned work</h2>
          <p>
            Shopify integration, automated manifest sync, persistent signing
            identities, TheoID and KYA credential verification, protocol routing
            for ACP, UCP, AP2 and x402, MCP tools and mission compliance checks.
          </p>
          <p>
            Registry deployment and on-chain verification require separate
            testnet work. Protocol declarations currently describe the
            merchant’s capabilities.
          </p>
        </section>
      </div>
    </div>
  );
}
type Results = {
  completed: string;
  node: string;
  passed: number;
  failed: number;
  skipped: number;
  browser: string;
  widths: number[];
  axe: number;
  advisories: number;
  woo: { sdk: number; cli: number; source: string };
  checks: string[];
  followUpTimeouts: number;
};
function Evidence() {
  const [result, set] = useState<Results>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/test-results.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error("Unavailable");
        return r.json();
      })
      .then(set)
      .catch(() => {
        if (!controller.signal.aborted) fail(true);
      });
    return () => controller.abort();
  }, []);
  return (
    <section className="panel security">
      <h2>Release checks</h2>
      {result ? (
        <>
          <p>
            Recorded {result.completed.slice(0, 10)} UTC · Node {result.node} ·
            Chrome {result.browser}
          </p>
          <dl className="evidence">
            <div>
              <dt>Unit and integration tests</dt>
              <dd>
                {result.passed} passed · {result.failed} failed ·{" "}
                {result.skipped} skipped
              </dd>
            </div>
            <div>
              <dt>Browser workflows</dt>
              <dd>{result.widths.join(", ")} px</dd>
            </div>
            <div>
              <dt>Homepage accessibility</dt>
              <dd>{result.axe} axe violations</dd>
            </div>
            <div>
              <dt>npm audit</dt>
              <dd>{result.advisories} reported advisories</dd>
            </div>
            <div>
              <dt>Public WooCommerce catalog</dt>
              <dd>
                SDK {result.woo.sdk} · CLI {result.woo.cli} products
              </dd>
            </div>
          </dl>
          <p>
            Public catalog checks can vary with store availability.{" "}
            {result.followUpTimeouts} repeat attempts timed out. The counts
            above come from a successful read.
          </p>
          <p>
            These results describe the release checks. Browser checks used
            emulated viewports. Dependency findings can change as new advisories
            appear.
          </p>
          <div className="row">
            <a href="/test-results.json" download>
              Download results ↓
            </a>
            <a href={repository + "/tree/main/tests"}>Test sources ↗</a>
            <a href={repository + "/actions"}>GitHub Actions ↗</a>
          </div>
        </>
      ) : (
        <p role="status">
          {failed ? "Release results unavailable." : "Loading release results…"}
        </p>
      )}
    </section>
  );
}
export function Security() {
  const controls = [
    [
      ShieldCheck,
      "Input validation",
      "The SDK rejects duplicate keys, invalid Unicode and oversized JSON. Schema checks cover required fields, HTTPS URLs, timestamps and agent policies.",
    ],
    [
      Network,
      "Store access",
      "The importer checks DNS addresses, pins the connection to a public address and rejects redirects. It requests up to 20 products. The server receives the store URL.",
    ],
    [
      KeyRound,
      "Local signing",
      "Web Crypto creates a non-exportable Ed25519 private key for each signature. The signed payload includes a SHA-256 digest and timestamp. Compare the public key with a trusted source.",
    ],
    [
      FileCheck2,
      "Trust boundaries",
      "A signature checks integrity. Merchant identity, policy accuracy and freshness require independent checks. Readiness measures field coverage. Agent Preview simulates declared rules.",
    ],
  ] as const;
  return (
    <div className="security">
      <div className="panel">
        <h2>How THEONIC handles your data</h2>
        <p>
          Drafts and catalog snapshots stay in the current tab. The server
          fetches public products when you request an import. The network lab
          contacts Autheo Testnet only when you check the RPC.
        </p>
        <div className="securityGrid">
          {controls.map(([Icon, title, text]) => (
            <section key={title}>
              <Icon size={23} />
              <h3>{title}</h3>
              <p>{text}</p>
            </section>
          ))}
        </div>
      </div>
      <Evidence />
      <section className="panel">
        <h2>Report a vulnerability</h2>
        <p>
          Send a private report with the affected version and a minimal
          reproduction. Remove credentials, private keys and customer data. The
          review and tests are maintained by the project team.
        </p>
        <div className="row">
          <a
            className="button primary"
            href={repository + "/security/advisories/new"}
          >
            Report privately <ArrowUpRight size={16} />
          </a>
          <a href={repository + "/blob/main/SECURITY.md"}>Security policy ↗</a>
          <a href={repository + "/blob/main/THREAT_MODEL.md"}>Threat model ↗</a>
          <a href={repository + "/blob/main/LICENSE"}>MIT license ↗</a>
        </div>
      </section>
    </div>
  );
}
