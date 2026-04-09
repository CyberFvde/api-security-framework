import { useState } from "react";

const API_TYPES = [
  { id: "universal", label: "Universal", icon: "◉" },
  { id: "rest", label: "REST", icon: "⇄" },
  { id: "graphql", label: "GraphQL", icon: "◇" },
  { id: "grpc", label: "gRPC", icon: "⚡" },
  { id: "soap", label: "SOAP/XML", icon: "✉" },
  { id: "websocket", label: "WebSocket", icon: "⟳" },
  { id: "webhook", label: "Webhook", icon: "↩" },
];

const CONTROL_TIERS = [
  { id: "prevent", label: "PREVENT", color: "#e74c3c", desc: "Kill the bug class at the source" },
  { id: "detect", label: "DETECT", color: "#f39c12", desc: "Catch what slips through" },
  { id: "respond", label: "RESPOND", color: "#3498db", desc: "Automated containment" },
  { id: "govern", label: "GOVERN", color: "#9b59b6", desc: "Policy-as-code enforcement" },
];

const FRAMEWORK = {
  universal: [
    {
      tier: "prevent",
      controls: [
        { name: "AuthN at the Gateway", detail: "mTLS, OAuth2/OIDC, API key rotation — enforced at gateway layer (Kong, Apigee, Cloudflare API Shield). No API endpoint should ever handle its own auth. Zero trust by default.", lift: "Medium", roi: "Critical" },
        { name: "AuthZ as Middleware", detail: "OPA/Rego policies externalized from app code. Every request evaluated against RBAC/ABAC before hitting business logic. Decoupled, auditable, version-controlled.", lift: "Medium", roi: "Critical" },
        { name: "Input Validation Schema", detail: "JSON Schema, Protobuf definitions, XSD, or GraphQL type system — strict schema validation at the edge. Reject malformed payloads before they touch your code.", lift: "Low", roi: "High" },
        { name: "Rate Limiting + Quota", detail: "Per-identity, per-endpoint, per-operation rate limits. Not per-IP — per authenticated principal. Sliding window algorithm. Burst + sustained limits.", lift: "Low", roi: "High" },
        { name: "TLS Everywhere", detail: "TLS 1.3 minimum. mTLS for service-to-service. Certificate pinning for mobile clients. No plaintext internal traffic — east-west encryption mandatory.", lift: "Low", roi: "Critical" },
        { name: "Secrets Management", detail: "No hardcoded keys/tokens. Vault/AWS Secrets Manager/GCP Secret Manager for all API credentials. Auto-rotation policies. Scanned by TruffleHog in CI.", lift: "Low", roi: "Critical" },
      ],
    },
    {
      tier: "detect",
      controls: [
        { name: "API Anomaly Detection", detail: "Baseline normal traffic patterns per API. Alert on deviations: unusual payload sizes, new parameter injection, auth token reuse across IPs, geographic anomalies.", lift: "Medium", roi: "High" },
        { name: "SIEM Correlation", detail: "Ship all API gateway logs (4xx/5xx spikes, auth failures, rate limit hits) to SIEM. Correlate with WAF events and identity provider logs for full attack chain visibility.", lift: "Medium", roi: "High" },
        { name: "Schema Drift Detection", detail: "Monitor production APIs for undocumented endpoints/fields. Shadow APIs are the #1 blind spot. Tools: Noname, Salt Security, or custom OpenAPI diff in CI.", lift: "Low", roi: "High" },
      ],
    },
    {
      tier: "respond",
      controls: [
        { name: "Auto-Block on Threshold", detail: "SOAR playbook: 10 auth failures in 60s from same identity → auto-revoke token + alert SOC + trigger step-up auth on next login. No human in the loop.", lift: "Medium", roi: "High" },
        { name: "Circuit Breaker Pattern", detail: "When downstream API errors exceed threshold, circuit opens → returns cached/degraded response. Prevents cascade failures. Istio/Envoy handle this at mesh layer.", lift: "Medium", roi: "High" },
        { name: "Incident Runbooks", detail: "Pre-built API-specific runbooks: compromised API key, data exfil via API, DDoS on API layer. Automated containment steps with manual escalation gates.", lift: "Low", roi: "Medium" },
      ],
    },
    {
      tier: "govern",
      controls: [
        { name: "API Registry/Catalog", detail: "Every API registered with owner, classification, auth method, data sensitivity tier. No shadow APIs. Backstage, Optic, or SwaggerHub as source of truth.", lift: "Medium", roi: "Critical" },
        { name: "OPA/Conftest CI Gates", detail: "Policy-as-code that blocks deployment if API doesn't meet security baseline: auth required, rate limits configured, logging enabled, no sensitive data in query params.", lift: "Low", roi: "High" },
        { name: "Data Classification Labels", detail: "Every API response field tagged: PII, PHI, PCI, Internal, Public. Drives downstream controls like masking, encryption, retention, and access restrictions automatically.", lift: "Medium", roi: "High" },
      ],
    },
  ],
  rest: [
    {
      tier: "prevent",
      controls: [
        { name: "BOLA/IDOR Prevention", detail: "Never use sequential/guessable resource IDs in URLs. UUIDs minimum. Server-side ownership check on every resource access — not just 'is authenticated' but 'does this user OWN this resource.'", lift: "Low", roi: "Critical" },
        { name: "HTTP Method Restriction", detail: "Explicitly allowlist methods per route. Block PUT/DELETE/PATCH on read-only resources at gateway. Most BFLA (Broken Function Level Auth) happens here.", lift: "Low", roi: "High" },
        { name: "Response Filtering", detail: "Never return full DB objects. Explicit serializers/view models per endpoint. Internal fields (is_admin, internal_id, password_hash) must never hit the wire.", lift: "Low", roi: "High" },
        { name: "Pagination Enforcement", detail: "Max page size enforced server-side (e.g., 100). No unbounded queries. Cursor-based pagination over offset for large datasets. Prevents data scraping.", lift: "Low", roi: "Medium" },
      ],
    },
    {
      tier: "detect",
      controls: [
        { name: "OWASP API Top 10 Scanning", detail: "DAST scanning with Burp Suite/ZAP focused on API-specific vulns: BOLA, mass assignment, excessive data exposure. Run against staging on every release.", lift: "Medium", roi: "High" },
        { name: "Parameter Tampering Detection", detail: "Monitor for requests adding unexpected query params or body fields (mass assignment attempts). Log and alert on any parameter not in the OpenAPI spec.", lift: "Low", roi: "High" },
      ],
    },
    {
      tier: "govern",
      controls: [
        { name: "OpenAPI Spec as Contract", detail: "Every REST API must have an OpenAPI 3.x spec checked into the repo. CI validates implementation matches spec. Spec drives WAF rules, test generation, and documentation.", lift: "Low", roi: "High" },
        { name: "Versioning Policy", detail: "Enforce URI or header-based versioning. Deprecation policy: announce → sunset header → 90-day window → kill. No zombie endpoints running unpatched.", lift: "Low", roi: "Medium" },
      ],
    },
  ],
  graphql: [
    {
      tier: "prevent",
      controls: [
        { name: "Query Depth Limiting", detail: "Hard cap at 5-7 levels. Anything deeper is either a bug or an attack. Implement at gateway (Apollo Router, Stellate) not in app code.", lift: "Low", roi: "Critical" },
        { name: "Complexity Scoring", detail: "Assign cost to each field/resolver. Total query cost capped (e.g., 1000 points). Nested lists multiply cost. Prevents resource exhaustion from legal-looking but expensive queries.", lift: "Medium", roi: "Critical" },
        { name: "Persisted Queries Only", detail: "In production, only allow pre-registered query hashes. Clients send hash, server looks up approved query. Eliminates arbitrary query injection entirely. The single highest-ROI GraphQL control.", lift: "Medium", roi: "Critical" },
        { name: "Disable Introspection in Prod", detail: "Introspection = handing attackers your entire schema. One config toggle. No reason to leave it on outside dev/staging.", lift: "Low", roi: "High" },
        { name: "Field-Level AuthZ", detail: "Authorization in EVERY resolver, not just at the query/mutation level. Use directive-based auth (@auth, @hasRole) so it's declarative in the schema, not scattered in code.", lift: "Medium", roi: "Critical" },
        { name: "Batch/Alias Limiting", detail: "Cap query aliases and batched operations (e.g., max 5 per request). Attackers use aliases to brute-force auth or enumerate data in a single HTTP request, bypassing rate limits.", lift: "Low", roi: "High" },
      ],
    },
    {
      tier: "detect",
      controls: [
        { name: "Query Pattern Monitoring", detail: "Log and analyze all unique query shapes. New query shapes in prod (if using persisted queries) = immediate alert. High-cost queries = performance + security event.", lift: "Medium", roi: "High" },
        { name: "N+1 Detection", detail: "Monitor resolver execution counts per query. A query triggering 500+ DB calls is either a missing dataloader or an attack. Alert on threshold.", lift: "Low", roi: "Medium" },
      ],
    },
    {
      tier: "govern",
      controls: [
        { name: "Schema Review in PR", detail: "Every schema change goes through security review. New fields exposing PII, new mutations, deprecated fields — all require AppSec sign-off via CODEOWNERS.", lift: "Low", roi: "High" },
        { name: "Schema Registry", detail: "Centralized schema registry (Apollo Studio, Hive) with breaking change detection, field usage analytics, and deprecation tracking.", lift: "Medium", roi: "High" },
      ],
    },
  ],
  grpc: [
    {
      tier: "prevent",
      controls: [
        { name: "mTLS by Default", detail: "gRPC over TLS is table stakes. Service-to-service must be mTLS via service mesh (Istio, Linkerd). No plaintext gRPC ever. Certificate rotation automated via cert-manager.", lift: "Low", roi: "Critical" },
        { name: "Protobuf Schema Enforcement", detail: "Protobuf is strongly typed — use it. Reject any message that doesn't match the .proto definition. This is built-in input validation for free. Don't bypass it with google.protobuf.Any.", lift: "Low", roi: "High" },
        { name: "Message Size Limits", detail: "Default gRPC max message is 4MB. Set it lower based on your use case. Large messages = DoS vector. Configure per-service based on actual payload needs.", lift: "Low", roi: "High" },
        { name: "Interceptor-Based Auth", detail: "gRPC interceptors (middleware equivalent) for auth token validation. Every service gets the same interceptor. Token propagation via metadata headers, never in the message body.", lift: "Medium", roi: "Critical" },
        { name: "Deadline Propagation", detail: "Always set deadlines/timeouts on gRPC calls. Without them, a hung downstream service holds connections open forever → resource exhaustion. Propagate deadlines across the call chain.", lift: "Low", roi: "High" },
      ],
    },
    {
      tier: "detect",
      controls: [
        { name: "Stream Abuse Monitoring", detail: "gRPC streaming (server/client/bidi) can be abused: unlimited stream duration, message flooding, stream multiplexing attacks. Monitor stream duration and message counts.", lift: "Medium", roi: "High" },
        { name: "Reflection API Lockdown", detail: "gRPC server reflection is the equivalent of GraphQL introspection. Disable in production. Attackers use it to enumerate all services and methods.", lift: "Low", roi: "High" },
      ],
    },
    {
      tier: "govern",
      controls: [
        { name: "Proto Buf Lint + Breaking Change CI", detail: "buf lint and buf breaking in CI. Prevents backwards-incompatible proto changes and enforces style guide. Security-relevant: catches accidental field exposure and type changes.", lift: "Low", roi: "High" },
        { name: "Service Mesh Policy", detail: "Istio AuthorizationPolicy or Linkerd ServerAuthorization — define which services can talk to which at the mesh layer. Zero trust service-to-service. Deny-by-default.", lift: "Medium", roi: "Critical" },
      ],
    },
  ],
  soap: [
    {
      tier: "prevent",
      controls: [
        { name: "XXE Prevention", detail: "Disable external entity processing in ALL XML parsers. This is the #1 SOAP-specific vuln. Set disallow-doctype-decl=true, disable external general/parameter entities. Test with Burp.", lift: "Low", roi: "Critical" },
        { name: "XML Bomb Protection", detail: "Billion Laughs / entity expansion attacks. Set entity expansion limits, max element depth, max attribute count at the parser level. Most XML libs have these settings — they're just off by default.", lift: "Low", roi: "Critical" },
        { name: "WS-Security Enforcement", detail: "SOAP-native security: XML signature for integrity, XML encryption for confidentiality, SAML/UsernameToken for auth. Enforce at the gateway (DataPower, Apigee, MuleSoft).", lift: "High", roi: "High" },
        { name: "Schema Validation (XSD/WSDL)", detail: "Strict XSD validation on every incoming SOAP envelope. Reject anything not matching the WSDL contract. This is your input validation — use it aggressively.", lift: "Low", roi: "High" },
        { name: "XSLT Injection Prevention", detail: "If your SOAP service does XML transformation, never allow user-controlled XSLT. Leads to RCE. Hardcode transformations server-side only.", lift: "Low", roi: "High" },
      ],
    },
    {
      tier: "detect",
      controls: [
        { name: "Oversized Payload Detection", detail: "SOAP XML payloads are verbose by nature. Set max payload size at gateway (e.g., 1MB). Log and alert on anything exceeding baseline. Catches both DoS and exfil attempts.", lift: "Low", roi: "High" },
        { name: "WSDL Exposure Scanning", detail: "Scan for publicly exposed ?wsdl endpoints. WSDL = full API documentation for attackers. Restrict WSDL access to internal networks only.", lift: "Low", roi: "Medium" },
      ],
    },
    {
      tier: "govern",
      controls: [
        { name: "Legacy SOAP Inventory", detail: "Most SOAP APIs are legacy. Catalog every one, map to business owner, classify data sensitivity. Priority: which ones are internet-facing and still running on EOL app servers?", lift: "Medium", roi: "Critical" },
        { name: "Migration Roadmap", detail: "Long-term: migrate SOAP → REST/gRPC. Short-term: put an API gateway in front of SOAP services for modern auth, rate limiting, and observability without rewriting the service.", lift: "High", roi: "High" },
      ],
    },
  ],
  websocket: [
    {
      tier: "prevent",
      controls: [
        { name: "Auth on Handshake + Messages", detail: "Authenticate on the HTTP upgrade request AND validate tokens on ongoing messages. WebSocket connections are long-lived — tokens can expire mid-session. Re-validate periodically.", lift: "Medium", roi: "Critical" },
        { name: "Origin Validation", detail: "Check the Origin header on the WebSocket handshake. Without it → Cross-Site WebSocket Hijacking (CSWSH). Only allow your domains. This is the CSRF equivalent for WebSockets.", lift: "Low", roi: "Critical" },
        { name: "Message Schema Validation", detail: "Validate every incoming WS message against a schema. Attackers send malformed/malicious payloads through the persistent connection. No different than REST input validation — just easier to forget.", lift: "Low", roi: "High" },
        { name: "Connection + Message Rate Limits", detail: "Limit: max connections per user, max messages per second per connection, max message size. Without these, a single client can DoS your WS server trivially.", lift: "Low", roi: "Critical" },
      ],
    },
    {
      tier: "detect",
      controls: [
        { name: "Connection Duration Monitoring", detail: "Alert on WebSocket connections open for abnormally long periods. Could indicate C2 channels, data exfil tunnels, or abandoned connections consuming resources.", lift: "Low", roi: "Medium" },
        { name: "Message Pattern Anomaly", detail: "Baseline normal message frequency/size per use case (chat, live data, notifications). Deviations = potential abuse. Hard to detect at WAF layer — need app-level telemetry.", lift: "Medium", roi: "High" },
      ],
    },
    {
      tier: "govern",
      controls: [
        { name: "WS Endpoint Registry", detail: "WebSocket endpoints are invisible to most API discovery tools. Explicitly register every WS endpoint in your API catalog with the same metadata as REST: owner, auth, data classification.", lift: "Low", roi: "High" },
      ],
    },
  ],
  webhook: [
    {
      tier: "prevent",
      controls: [
        { name: "HMAC Signature Verification", detail: "Every incoming webhook must be verified via HMAC-SHA256 signature using a shared secret. No signature = reject. This is your only proof the payload came from the real sender (Stripe, GitHub, etc.).", lift: "Low", roi: "Critical" },
        { name: "SSRF Prevention on Outbound", detail: "If YOUR app sends webhooks to user-configured URLs, validate the target: no internal IPs (127.0.0.1, 10.x, 169.254.x), no cloud metadata endpoints. Allowlist or DNS resolution check before sending.", lift: "Low", roi: "Critical" },
        { name: "Replay Protection", detail: "Include timestamp in webhook signature. Reject webhooks older than 5 minutes. Prevents replay attacks where an attacker re-sends a captured legitimate webhook.", lift: "Low", roi: "High" },
        { name: "Idempotency Keys", detail: "Process each webhook event ID exactly once. Store processed IDs. Prevents duplicate processing from retries or replay attacks causing double charges, duplicate records, etc.", lift: "Low", roi: "High" },
      ],
    },
    {
      tier: "detect",
      controls: [
        { name: "Signature Failure Alerting", detail: "Alert on HMAC verification failures. A spike = someone is sending forged webhooks to your endpoint. Correlate with source IPs.", lift: "Low", roi: "High" },
        { name: "Payload Anomaly Detection", detail: "Baseline expected webhook payload structure per provider. Alert on unexpected fields, sizes, or event types. Could indicate compromised webhook source.", lift: "Medium", roi: "Medium" },
      ],
    },
    {
      tier: "govern",
      controls: [
        { name: "Webhook Secret Rotation", detail: "Shared secrets must rotate on a schedule (90 days). Automate via Vault. Support dual-secret validation during rotation window so you don't drop events.", lift: "Low", roi: "High" },
        { name: "Inbound Webhook Inventory", detail: "Catalog every webhook endpoint: who sends to it, what secret, what data, what processing happens. Webhook endpoints are often forgotten attack surface.", lift: "Low", roi: "High" },
      ],
    },
  ],
};

const LiftBadge = ({ lift }) => {
  const colors = { Low: "#2ecc71", Medium: "#f39c12", High: "#e74c3c" };
  return (
    <span style={{ background: colors[lift] + "22", color: colors[lift], padding: "2px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 700, letterSpacing: "0.5px" }}>
      {lift} LIFT
    </span>
  );
};

const RoiBadge = ({ roi }) => {
  const colors = { Medium: "#95a5a6", High: "#3498db", Critical: "#e74c3c" };
  return (
    <span style={{ background: colors[roi] + "22", color: colors[roi], padding: "2px 8px", borderRadius: "4px", fontSize: "11px", fontWeight: 700, letterSpacing: "0.5px" }}>
      {roi} ROI
    </span>
  );
};

export default function ApiSecFramework() {
  const [activeType, setActiveType] = useState("universal");
  const [expandedControl, setExpandedControl] = useState(null);
  const [filterLift, setFilterLift] = useState(null);

  const data = FRAMEWORK[activeType] || [];
  const filteredData = data.map((tier) => ({
    ...tier,
    controls: tier.controls.filter((c) => (!filterLift || c.lift === filterLift)),
  })).filter((tier) => tier.controls.length > 0);

  const totalControls = data.reduce((sum, t) => sum + t.controls.length, 0);
  const lowLiftCount = data.reduce((sum, t) => sum + t.controls.filter(c => c.lift === "Low").length, 0);

  return (
    <div style={{ fontFamily: "'JetBrains Mono', 'SF Mono', 'Fira Code', monospace", background: "#0a0a0f", color: "#e0e0e0", minHeight: "100vh", padding: "24px" }}>
      {/* Header */}
      <div style={{ borderBottom: "1px solid #1a1a2e", paddingBottom: "20px", marginBottom: "24px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "4px" }}>
          <span style={{ background: "#e74c3c", color: "#fff", padding: "2px 10px", borderRadius: "3px", fontSize: "11px", fontWeight: 800, letterSpacing: "1px" }}>L7+</span>
          <h1 style={{ fontSize: "20px", fontWeight: 800, margin: 0, letterSpacing: "-0.5px", color: "#fff" }}>Universal API Security Framework</h1>
        </div>
        <p style={{ fontSize: "12px", color: "#666", margin: "8px 0 0 0" }}>
          Staff/Principal-Level Platform Controls — {totalControls} controls mapped · {lowLiftCount} low-lift quick wins
        </p>
      </div>

      {/* API Type Selector */}
      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "20px" }}>
        {API_TYPES.map((t) => (
          <button
            key={t.id}
            onClick={() => { setActiveType(t.id); setExpandedControl(null); }}
            style={{
              background: activeType === t.id ? "#1a1a2e" : "transparent",
              border: `1px solid ${activeType === t.id ? "#3498db" : "#1a1a2e"}`,
              color: activeType === t.id ? "#3498db" : "#666",
              padding: "8px 14px",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 700,
              fontFamily: "inherit",
              transition: "all 0.15s",
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <span style={{ fontSize: "14px" }}>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </div>

      {/* Lift Filter */}
      <div style={{ display: "flex", gap: "6px", marginBottom: "24px", alignItems: "center" }}>
        <span style={{ fontSize: "11px", color: "#555", marginRight: "4px" }}>FILTER:</span>
        {[null, "Low", "Medium", "High"].map((f) => (
          <button
            key={f || "all"}
            onClick={() => setFilterLift(f)}
            style={{
              background: filterLift === f ? "#1a1a2e" : "transparent",
              border: `1px solid ${filterLift === f ? "#555" : "#1a1a2e"}`,
              color: filterLift === f ? "#e0e0e0" : "#555",
              padding: "4px 10px",
              borderRadius: "4px",
              cursor: "pointer",
              fontSize: "11px",
              fontFamily: "inherit",
              fontWeight: 600,
            }}
          >
            {f || "All"}
          </button>
        ))}
      </div>

      {/* Control Tiers */}
      {filteredData.map((tierData) => {
        const tierMeta = CONTROL_TIERS.find((t) => t.id === tierData.tier);
        return (
          <div key={tierData.tier} style={{ marginBottom: "28px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
              <span style={{
                background: tierMeta.color + "22",
                color: tierMeta.color,
                padding: "3px 10px",
                borderRadius: "4px",
                fontSize: "11px",
                fontWeight: 800,
                letterSpacing: "1.5px",
              }}>
                {tierMeta.label}
              </span>
              <span style={{ fontSize: "11px", color: "#555" }}>{tierMeta.desc}</span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
              {tierData.controls.map((ctrl, i) => {
                const key = `${tierData.tier}-${i}`;
                const isOpen = expandedControl === key;
                return (
                  <div
                    key={key}
                    onClick={() => setExpandedControl(isOpen ? null : key)}
                    style={{
                      background: isOpen ? "#111118" : "#0d0d14",
                      border: `1px solid ${isOpen ? tierMeta.color + "44" : "#141422"}`,
                      borderRadius: "6px",
                      padding: "12px 16px",
                      cursor: "pointer",
                      transition: "all 0.15s",
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ color: tierMeta.color, fontSize: "10px" }}>▸</span>
                        <span style={{ fontSize: "13px", fontWeight: 600, color: "#ccc" }}>{ctrl.name}</span>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        <LiftBadge lift={ctrl.lift} />
                        <RoiBadge roi={ctrl.roi} />
                      </div>
                    </div>
                    {isOpen && (
                      <div style={{
                        marginTop: "12px",
                        paddingTop: "12px",
                        borderTop: "1px solid #1a1a2e",
                        fontSize: "12px",
                        lineHeight: "1.7",
                        color: "#999",
                      }}>
                        {ctrl.detail}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}

      {/* Footer */}
      <div style={{ borderTop: "1px solid #1a1a2e", paddingTop: "16px", marginTop: "32px" }}>
        <p style={{ fontSize: "10px", color: "#333", lineHeight: "1.6", margin: 0 }}>
          Framework designed for Staff/Principal-level API security architecture. Controls are platform-level — enforced via gateway, mesh, CI/CD, and policy-as-code. Not developer checklists.
        </p>
      </div>
    </div>
  );
}
