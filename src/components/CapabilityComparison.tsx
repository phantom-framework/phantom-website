const structural = [
  {
    title: "Relay-first, direct when you want it",
    detail:
      "Relay mode keeps the teamserver unexposed: agents check in through stateless functions on AWS, Azure, or GCP, or an embedded local relay. Direct mode is native too: traditional agent-facing listeners served straight from the teamserver, the familiar model, whenever the operator prefers it.",
  },
  {
    title: "User-defined C2 channels (UDC2)",
    detail:
      "Transport logic lives in a COFF or ELF module implementing the UDC2 ABI. Embed it in the payload or load it into a live agent without regenerating the payload.",
  },
  {
    title: "Drop-in loaders and stagers",
    detail:
      "UDRL, external-builder loaders, and delivery stagers are registered from drop-in extension kits. No teamserver changes or vendor integration required.",
  },
  {
    title: "External agent plugin SDK",
    detail:
      "Any beacon or builder integrates as a supervised separate process speaking JSON-RPC 2.0 over stdin/stdout, written in any language.",
  },
  {
    title: "Cross-platform BOF execution",
    detail:
      "COFF and BOF-PE on Windows, ELF64 on Linux. BOF API calls route through the agent's evasion layer.",
  },
  {
    title: "Tamper-evident audit trail",
    detail:
      "Append-only, hash-chained records of every operator action and command, with exports and telemetry forwarding to Ghostwriter or generic webhooks.",
  },
];

const evasion = [
  {
    title: "Call-path control",
    detail:
      "BeaconGate routes selected Windows API calls through an operator-supplied COFF module. Agent-wide stack frame profiles and per-call frames control the call chain, and the same routing covers sleep and active calls.",
  },
  {
    title: "Stack and syscall integrity",
    detail:
      "A CET-compatible call path on Windows hosts enforcing shadow stacks, with direct-path fallback when CET is unavailable or the agent is impersonating. Direct and indirect syscall modes cover critical NT APIs and bypass userland hooks.",
  },
  {
    title: "In-memory footprint",
    detail:
      "Module stomping places BOF, RVM, UDC2 and loader-wrapped payloads inside a chosen legitimate module. Heap masking, Windows and Linux sleep obfuscation, and a BOF API proxy limit plaintext and private-allocation exposure.",
  },
  {
    title: "Cross-platform coverage",
    detail:
      "AMSI and ETW bypass, including .NET execution contexts, alongside polymorphic loading, plus seccomp-notify injection and Linux sleep masking on Spectre.",
  },
];

const comparisons = [
  {
    capability: "RELAY AND DIRECT MODES",
    phantom: [
      "Relay mode: stateless AWS, Azure, or GCP relay functions, or an embedded local relay. The teamserver has no agent-facing port.",
      "Direct mode: embedded HTTP and DoH listeners served directly by the teamserver, the traditional listener model, built in for operators who prefer it.",
      "Full Terraform IaC for cloud relay infrastructure, with ephemeral deployment that can be torn down and redeployed in minutes.",
    ],
    other: [
      "Other frameworks typically require you to stand up, expose, and harden your own listener infrastructure. Serverless relay hosting is not native to the framework.",
    ],
  },
  {
    capability: "USER-DEFINED C2 CHANNELS (UDC2)",
    phantom: [
      "Transport logic lives in a loadable module: an operator-written COFF (Windows) or ELF (Linux) object implementing the UDC2 ABI.",
      "Two deployment modes: embed the module in the payload, or load it into a running agent without regenerating the payload.",
    ],
    other: [
      "Custom transports usually require modifying the implant or framework itself, through source changes or a private fork. New protocols typically mean a new listener, a schema change, or a fork of the C2 chain, and live agents cannot switch transport without redeployment.",
    ],
  },
  {
    capability: "RUNTIME COMMS HOT-SWAP",
    phantom: [
      "Move a live HTTP agent to a different listener or comms profile without re-injection.",
      "The command is staged by the agent and applied at the top of the next task cycle, after the result reporting the change has been sent on the old generation.",
    ],
    other: [
      "Changing an agent's communication configuration typically requires generating a new payload or redeploying the agent.",
    ],
  },
  {
    capability: "USER-DEFINED REFLECTIVE LOADER (UDRL)",
    phantom: [
      "Operators can supply their own reflective loader to control how the agent is mapped and executed in memory, replacing the default loading flow.",
      "Loader logic is decoupled from the agent build, so custom allocation, relocation, and entry-point handling can be tailored per engagement without forking the implant.",
    ],
    other: [
      "Reflective loading is typically a fixed, vendor-provided implementation. Custom loaders usually require patching framework internals or maintaining a private fork.",
    ],
  },
  {
    capability: "EXTERNAL AGENT PLUGINS (SDK)",
    phantom: [
      "Integrate any external beacon, or your own payload builder/loader, as a supervised separate process speaking JSON-RPC 2.0 over stdin/stdout. Custom agents integrate seamlessly.",
      "The wire contract is plain JSON, so plugins can be written in any language.",
    ],
    other: [
      "Adding a new implant family usually means changing framework internals, through source modifications or a private fork. Supported agents are limited to the vendor's own implementations.",
    ],
  },
  {
    capability: "BOF & BOF-PE EXECUTION",
    phantom: [
      "Windows: x64 COFF & BOF-PE loader with full Beacon API compatibility and async execution.",
      "Linux: ELF64 loader with broad libc symbol resolution.",
      "A BOF API proxy routes calls through the agent's spoofed call stack and indirect syscall path.",
    ],
    other: [
      "BOF support is often Windows-only. Linux BOF execution is rare. API proxying through syscalls is not standard.",
    ],
  },
  {
    capability: "AUDIT TRAIL & OPERATOR ACCOUNTABILITY",
    phantom: [
      "Tamper-evident, real-time, append-only audit log of every operator action and command sent to beacons. Each record captures the full command, execution output, operator identity, associated agent, and timestamp.",
      "Records are hash-chained with HMAC-SHA256 for integrity verification.",
      "External integrations and telemetry forwarding, including Ghostwriter and generic webhooks, consume sealed audit records.",
    ],
    other: [
      "Audit logging capabilities, coverage, integrity protections, and external telemetry dependencies vary across competing frameworks.",
    ],
  },
  {
    capability: "RUNTIME CHANNEL MANAGEMENT",
    phantom: [
      "Load a UDC2 channel module into a running agent, start or stop it, and update its arguments without regenerating the payload.",
      "A payload with a bootstrap transport can load a new channel later, without re-embedding it into the payload.",
    ],
    other: [
      "Changing an agent's communication configuration typically requires generating a new payload or redeploying the agent.",
    ],
  },
  {
    capability: "CDN-FRONTED RELAYS",
    phantom: [
      "First-class CDN integration across all three cloud providers: CloudFront on AWS, Azure Front Door on Azure, and Cloud CDN on GCP.",
      "Agents connect through high-reputation cloud domains, with an optional custom domain and managed TLS certificates.",
      "Pair with HTTPS SNI spoofing when egress controls inspect hostnames.",
    ],
    other: [
      "CDN-fronted relay hosting is usually manual, provider-specific, or not supported out of the box.",
    ],
  },
  {
    capability: "HTTPS SNI SPOOFING",
    phantom: [
      "Windows and Linux agents support spoofing the Server Name Indication (SNI) hostname used during HTTPS TLS handshakes.",
      "Bypass network controls and filtering rules that make decisions based on observed SNI values.",
    ],
    other: [
      "Not supported or unavailable in many competing frameworks.",
    ],
  },
  {
    capability: "AGENT ARCHITECTURE",
    phantom: [
      "Fully position-independent shellcode agent with zero static imports.",
      "All Win32 APIs resolved at runtime. Zero static imports in the import table.",
      "Native Linux agent with optional static linking for zero-dependency deployment.",
    ],
    other: [
      "Commonly depend on reflective DLL loading or managed runtimes with larger footprints and more observable loading behavior.",
    ],
  },
  {
    capability: "LLVM-BASED POLYMORPHIC LOADER",
    phantom: [
      "Every build produces a unique binary.",
      "Multi-layer string obfuscation with randomized encoding per build.",
    ],
    other: [
      "Operators often rely on external packers, manual obfuscation, or static loader templates that share signatures across deployments.",
    ],
  },
  {
    capability: "MODULE STOMPING",
    phantom: [
      "BOF, RVM, UDC2, and loader-wrapped payloads can be hosted inside a chosen legitimate module rather than a separate allocation.",
      "The placement policy is configurable per payload and can be updated on a live agent, taking effect on the next load.",
    ],
    other: [
      "Shellcode typically runs from privately allocated RWX memory, which is more visible to memory scanners and ETW telemetry.",
    ],
  },
  {
    capability: "SLEEP OBFUSCATION",
    phantom: [
      "Sleep obfuscation in both Windows and Linux implants, with configurable masking modes, heap masking and in-memory encryption while the agent sleeps.",
      "A sleepmask SDK lets operators author their own masks instead of relying on a fixed vendor-provided implementation.",
    ],
    other: [
      "Sleep obfuscation is often a fixed, vendor-provided technique; custom masks may not be supported.",
    ],
  },
  {
    capability: "STACK SPOOFING & CET-COMPATIBLE CALLS",
    phantom: [
      "CET-compatible call path on Windows hosts enforcing Intel CET shadow stacks, with a direct-path fallback when CET is unavailable or the agent is impersonating another user.",
      "BeaconGate synthetic stack frame forgery with agent-wide profiles and per-call frames for routed API calls.",
    ],
    other: [
      "Stack spoofing is often limited to sleep calls or a narrow set of APIs, leaving other calls exposed to stack-walking detections.",
    ],
  },
  {
    capability: "DIRECT & INDIRECT SYSCALLS",
    phantom: [
      "Three configurable modes: disabled, direct, or indirect.",
      "Covers critical NT APIs. Bypasses userland hooks entirely.",
    ],
    other: [
      "Syscall support is frequently all-or-nothing with no operator control over the mode, or relies on public implementations that are well-known to EDR vendors.",
    ],
  },
  {
    capability: "AMSI / ETW BYPASS",
    phantom: [
      "Built-in bypass for both AMSI and ETW-TI.",
      "Separate bypass for .NET assembly execution contexts.",
    ],
    other: [
      "Runtime patching approaches are increasingly detected. Some frameworks omit ETW-TI bypass entirely.",
    ],
  },
  {
    capability: "MALLEABLE PROFILES",
    phantom: [
      "JSON-based malleable HTTP profiles shared by Eclipse and Spectre, with per-URI client and server output configuration, direct and relay transport modes, and runtime profile swapping on live HTTP agents.",
      "Output placement in body, query, header, cookie, or path carriers, encoded as raw, base64, base64url, base32, or hex, with prepend/append camouflage bytes and static query parameters.",
      "Server response shaping per profile: staging path, extra response headers, and decoy not-found status, content type, and body.",
      "String replacement, payload transforms, and PE header policy (compile time, Rich header, checksum) for build-time artifact control.",
      "Cobalt Strike .profile import with transformed http-get/http-post, stager, stage transform/string, PE header, and post-ex transform directives.",
      "Operational profile defaults for session timing, loader/stage selection, and agent build options layered beneath per-build choices.",
    ],
    other: [
      "Profile systems vary in format and transform depth. Cobalt Strike-style profiles are common but usually lack native JSON profiles, runtime swapping, and declarative build-time transforms.",
    ],
  },
  {
    capability: "RISC-V VIRTUAL MACHINE (RVM)",
    phantom: [
      "Resident RISC-V VM interpreter on x64, mapped once per agent process with bounded guest memory.",
      "Standard RISC-V ISA with a server-side assembler, plus a Beacon API compatibility layer covering output, formatting, argument parsing, heap/tokens, session values, and nested x64 COFF BOF execution.",
      "The interpreter participates in the agent's sleep lifecycle and routes native calls through the normal call path.",
    ],
    other: [
      "Not commonly available. Post-exploitation logic typically runs as shellcode or BOFs with no abstraction layer.",
    ],
  },
  {
    capability: "EXTENSION SYSTEM",
    phantom: [
      "JavaScript scripting engine with sandboxed execution, an import system, and typed command definitions.",
      "Supports teamserver control, client UI control, pre-hook argument parsing, agent automation, BOF/VM parameter packing, post-hook operations, eventing, scheduled jobs, and dispatching commands across beacons en masse.",
      "Hot-loadable extension packs with platform and agent-type filtering.",
    ],
    other: [
      "Extension models vary: some frameworks expose scripting for commands and plugins, while deeper integration may require source changes.",
    ],
  },
  {
    capability: "LATERAL MOVEMENT",
    phantom: [
      "BOF-based PsExec, SCShell, WinRM, WMI, and DCOM execution.",
      "SMB named pipe/TCP pivoting for agent chaining.",
    ],
    other: [
      "Lateral movement modules are present but often rely on fork-and-run patterns or external tooling.",
    ],
  },
  {
    capability: "PEER-TO-PEER",
    phantom: [
      "SMB named pipe & TCP pivoting for agent chaining. Parent agents relay traffic for child agents that have no direct internet access.",
      "Link and unlink agents at runtime. The pivot graph is tracked in the UI with parent/child relationships.",
      "Child agents inherit the parent's relay path. No additional infrastructure required to reach segmented networks.",
    ],
    other: [
      "P2P pivoting is available in some frameworks but often limited to a single transport or requires manual configuration. Dynamic link/unlink and integrated pivot tracking are uncommon.",
    ],
  },
  {
    capability: "SOCKS & TUNNELING",
    phantom: [
      "SOCKS4 and SOCKS5 proxy with optional username/password authentication.",
      "Local and reverse port forwarding through the agent.",
      "Per-connection channel multiplexing over the C2 protocol.",
    ],
    other: [
      "SOCKS support is common but often limited to a single protocol version without authentication.",
    ],
  },
  {
    capability: "CREDENTIAL OPERATIONS",
    phantom: [
      "Token manipulations, LSASS dump, DCSync with automatic credential parsing, SAM hashdump, LAPS retrieval.",
      "Credential store with automatic extraction from BOF output. Parsed results are immediately available to the operator.",
    ],
    other: [
      "Credential extraction often requires manual parsing of tool output. Integrated credential stores are uncommon.",
    ],
  },
  {
    capability: "ACTIVE DIRECTORY",
    phantom: [
      "Credential extraction results are automatically parsed and fed into the framework's credential store. DCSync hashes, LAPS passwords, and Kerberos keys appear in the operator console immediately.",
      "Enumerated hosts are auto-populated into the Targets panel for tracking across the engagement.",
      "Integrated relay viability checks across LDAP, SMB, HTTP, and MSSQL protocols.",
    ],
    other: [
      "Credential output usually requires manual parsing, and results are not fed back into the framework automatically.",
    ],
  },
  {
    capability: "MODEL CONTEXT PROTOCOL (MCP)",
    phantom: [
      "Optional phantom-mcp service bridges AI applications to the operator API over stdio.",
      "Three permission layers (server policy, local tool policy, client approval) plus redacted secrets, bounded output, and audited service identity.",
    ],
    other: [
      "MCP support is uncommon, and integrations rarely preserve server-side permissions, licensing, OPSEC, and audit controls.",
    ],
  },
  {
    capability: "PAYLOAD HOSTING",
    phantom: [
      "Upload and serve payloads directly from the operator console.",
      "Host and unhost payloads on demand. Cloud storage lifecycle is fully managed by the teamserver.",
    ],
    other: [
      "Payload hosting is typically manual. Operators stage files on infrastructure they manage separately from the C2 framework.",
    ],
  },
  {
    capability: ".NET & PE EXECUTION",
    phantom: [
      "In-process or fork-and-run .NET assembly execution with synchronous and async modes.",
      "Unmanaged PE execution in agent memory with support for EXE and DLL binaries, method selection, PE caching, and dependency loading.",
      "AMSI and ETW bypass applied to .NET execution contexts.",
    ],
    other: [
      ".NET execution is common but frequently uses fork-and-run, spawning a sacrificial process per assembly. In-memory PE loading with caching and dependency handling is rare.",
    ],
  },
  {
    capability: "RULES OF ENGAGEMENT & GUARDRAILS",
    phantom: [
      "Administrator-enforced Rules of Engagement policy checked on the teamserver before every task is queued or delivered.",
      "Locked command patterns and blocked IPv4/IPv6 networks. Rejected tasks never reach the beacon, and every rejection is written to the audit log.",
      "Target validation by username, hostname, IP address, and domain, plus kill date and worktime restrictions.",
    ],
    other: [
      "Guardrails are often limited to kill dates. Target-aware execution constraints and server-side enforcement are uncommon.",
    ],
  },
];

export function CapabilityComparison() {
  return (
    <section id="comparison" className="py-24 sm:py-32">
      <div className="mx-auto max-w-7xl px-6">

        {/* Section introduction */}
        <div className="mb-16 max-w-3xl">
          <p className="mb-4 font-mono text-xs tracking-[0.2em] text-primary">
            PHANTOM / CAPABILITY MATRIX
          </p>

          <h2 className="text-3xl font-semibold tracking-tight sm:text-5xl">
            A closer look at the architecture.
          </h2>

          <p className="mt-6 leading-relaxed text-muted-foreground">
            Explore the architecture, agent capabilities, infrastructure
            options, extensibility and operator experience that define
            Phantom.
          </p>
        </div>

        {/* Structural differentiators */}
        <div className="mb-20">
          <div className="mb-7">
            <p className="mb-2 font-mono text-xs tracking-widest text-primary">
              00 / STRUCTURALLY DIFFERENT
            </p>
            <h3 className="text-2xl font-semibold">
              Where Phantom changes the model.
            </h3>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {structural.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-border bg-secondary/10 p-5"
              >
                <h4 className="text-sm font-semibold">{item.title}</h4>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Native agent comparison */}
        <div className="mb-20">
          <div className="mb-7">
            <p className="mb-2 font-mono text-xs tracking-widest text-primary">
              01 / NATIVE AGENTS
            </p>
            <h3 className="text-2xl font-semibold">
              Two native implants. Two platforms.
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Two native implants. No interpreted languages, no managed
              runtimes, no framework dependencies.
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b border-border bg-secondary/40">
                  <th className="w-[190px] px-5 py-4 font-mono text-xs text-muted-foreground">
                    AGENT
                  </th>
                  <th className="px-5 py-4 font-mono text-xs text-primary">
                    ECLIPSE
                  </th>
                  <th className="px-5 py-4 font-mono text-xs text-primary">
                    SPECTRE
                  </th>
                </tr>
              </thead>
              <tbody>
                {[
                  ["Platform", "Windows", "Linux"],
                  ["Language", "C++ / x64 NASM", "C"],
                  ["Output", "PIC shellcode, EXE, DLL, Service EXE", "ELF, raw binary"],
                  ["Linking", "Fully position-independent, zero static imports", "PIE with optional musl static linking"],
                  ["BOF engine", "COFF loader with Beacon API compatibility", "ELF loader with trampoline table resolution"],
                  ["Channels", "HTTP, DNS over HTTPS, TCP, SMB, UDC2 channel modules", "HTTP, TCP, UDC2 channel modules"],
                ].map(([label, eclipse, spectre]) => (
                  <tr key={label} className="border-b border-border last:border-0">
                    <td className="px-5 py-5 align-top text-sm font-semibold">
                      {label}
                    </td>
                    <td className="px-5 py-5 align-top text-sm leading-relaxed">
                      {eclipse}
                    </td>
                    <td className="px-5 py-5 align-top text-sm leading-relaxed">
                      {spectre}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="mt-5 text-sm leading-relaxed text-muted-foreground">
            These are the built-ins. Any other beacon - your own implant,
            a team-specific loader, a research agent - slots in as an external
            process through the plugin SDK.
          </p>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            v0.1 scope: Windows x64 (Eclipse) and Linux x64 (Spectre). macOS is
            not part of the v0.1 release. UDC2 channel modules are x64-only.
          </p>
        </div>

        {/* EDR evasion */}
        <div className="mb-20">
          <div className="mb-7">
            <p className="mb-2 font-mono text-xs tracking-widest text-primary">
              02 / EDR EVASION
            </p>
            <h3 className="text-2xl font-semibold">
              Evasion across the execution path.
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              Call routing, stack and syscall handling, memory placement and
              platform coverage, working together on both Windows and Linux.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {evasion.map((item) => (
              <div
                key={item.title}
                className="rounded-lg border border-border bg-secondary/10 p-5"
              >
                <h4 className="text-sm font-semibold">{item.title}</h4>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Full capability comparison */}
        <div>
          <div className="mb-7">
            <p className="mb-2 font-mono text-xs tracking-widest text-primary">
              03 / CAPABILITY OVERVIEW
            </p>
            <h3 className="text-2xl font-semibold">
              Phantom C2 capability comparison
            </h3>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground">
              A detailed breakdown of Phantom C2 capabilities and the
              approaches commonly found in other frameworks.
            </p>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[1050px] border-collapse text-left">
              <thead className="sticky top-0 z-10">
                <tr className="border-b border-border bg-[#15171c]">
                  <th className="w-[220px] px-5 py-5 font-mono text-xs tracking-wider text-muted-foreground">
                    CAPABILITY
                  </th>
                  <th className="w-[440px] px-5 py-5 font-mono text-xs tracking-wider text-primary">
                    PHANTOM C2
                  </th>
                  <th className="w-[390px] px-5 py-5 font-mono text-xs tracking-wider text-muted-foreground">
                    OTHER VENDORS
                  </th>
                </tr>
              </thead>

              <tbody>
                {comparisons.map((item, index) => (
                  <tr
                    key={item.capability}
                    className={`border-b border-border last:border-0 ${
                      index % 2 === 0
                        ? "bg-background"
                        : "bg-secondary/10"
                    }`}
                  >
                    <td className="px-5 py-6 align-top">
                      <span className="text-xs font-semibold tracking-wide">
                        {item.capability}
                      </span>
                    </td>

                    <td className="px-5 py-6 align-top">
                      <ul className="space-y-3">
                        {item.phantom.map((feature, i) => (
                          <li
                            key={i}
                            className="flex gap-3 text-sm leading-relaxed"
                          >
                            <span className="mt-1 text-primary">•</span>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </td>

                    <td className="px-5 py-6 align-top">
                      <ul className="space-y-3">
                        {item.other.map((feature, i) => (
                          <li
                            key={i}
                            className="flex gap-3 text-sm leading-relaxed text-muted-foreground"
                          >
                            <span className="mt-1 text-muted-foreground">•</span>
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5 flex flex-col gap-2 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-start sm:justify-between">
            <span>PHANTOM C2 BY HERCULES SUITE</span>
            <span className="sm:max-w-[560px] sm:text-right">
              Comparative statements reflect publicly documented capabilities
              of commonly used frameworks as of the release date. Configurations
              and versions vary.
            </span>
          </div>
        </div>

      </div>
    </section>
  );
}
