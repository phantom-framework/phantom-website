# Beyond the Execution Pipeline: Capabilities in Phantom v0.1 [ATHENA]

## Introduction

Earlier articles covered Phantom's serverless architecture and the ways teams keep existing tradecraft. This article covers the **v0.1 stable release** execution layer: call routing, the RISC-V virtual machine, BOF loading, module placement policy, engagement controls, CET-compatible call handling and the scripting runtimes that automate the teamserver and browser console.

The common thread is control. Each capability exposes a documented setting or command, applies at runtime where possible, and defines fallback behaviour when a host or configuration does not support it.

> Phantom has marked the end of its pre-release phase and moved into a **v0.1 stable release**. Access is available to vetted security professionals and teams, subject to application, review and approval. To request access, contact `phantom@herculessuite.io`.

---

## 1. BeaconGate: Custom Stack Frames

BeaconGate routes selected API calls through a resident COFF module supplied by the operator. The module is commonly called a sleepmask because sleep obfuscation was its first use, but it runs for any routed call, whether the agent is sleeping or awake.

BeaconGate offers two independent controls:

- **Agent-wide profiles.** A named profile is a list of return addresses created on a live agent. Profiles are validated for structural consistency before activation; unusual but valid chains warn instead of being rejected.
- **Per-call frames.** The Sleepmask SDK exposes `Sm->Api.CallFrames`, letting a handler pass a frame array for one call without changing the active profile.

Custom profiles are not available when the CET-compatible call path is active. Requests in that mode fall back to the engine default with a one-time operator notice.

| Command | Purpose |
|---|---|
| `gate frames set <name> <spec>...` | Create or replace a profile |
| `gate frames use <name\|default>` | Activate a profile or restore the default |
| `gate frames list` | List profiles and fallback counts |
| `gate frames show <name\|default>` | Show the resolved chain |
| `gate frames remove <name>` | Delete a profile |
| `gate frames clear` | Remove all profiles |

Frame profiles do not change which calls are routed. Route creation, removal, hint selection and fail mode remain under `gate route.*` and `gate fail`.

---

## 2. RISC-VM: A Resident Interpreter and a Standard ISA

The VM compiles freestanding C and RV64 assembly on the teamserver and sends the agent one **RV64IM** image. Operators write `.c`, `.vmc`, or `.s` scripts; the target receives only the compiled image. Using the standard RISC-V ISA replaces Phantom's custom instruction set, broadens C coverage, and moves front-end, assembler and encoder maintenance to the compiler toolchain.

On x64 the interpreter ships as a resident module mapped once per agent process rather than embedded in the payload. It shares the resident-module loading path with UDC2 channel modules and participates in the agent's normal sleep lifecycle. On x86 it remains part of the agent image.

```text
rvm load
rvm status
rvm unload
```

The interpreter runs scripts as data within bounded guest memory and routes native calls through the agent's normal call path. A Beacon API compatibility layer covers output, formatting, argument parsing, heap/tokens, session values and nested x64 COFF BOF execution; APIs outside the subset stay in a native BOF.

Shared declarations live with the VM kit under the **Headers** section of the RISC-V VM tab and are consumed on the teamserver at compile time. A saved header is picked up by the next compile without a restart.

---

## 3. BOF-PE Support

Eclipse loads x64 PE files through the same BOF command. A BOF-PE is an ordinary PE image that exports `go(const char *data, int len)` and imports the Beacon API. The agent distinguishes it from a COFF object by its image header; the command and wire format are unchanged.

```text
execute bof payload.x64.exe
execute bof payload.x64.exe --async --timeout 120
```

The loader binds the Beacon API to the agent's implementation, resolves imports, calls the exported entry and releases the image when it returns. x64 is supported in this release. The existing BOF argument packing and async handling remain in use.

---

## 4. Stomp Technique Configuration

Module stomping lets a BOF or resident module be hosted inside a chosen module rather than a separate allocation. The payload generator and live agent expose the placement policy as a setting that can be updated without rebuilding the payload. The same policy applies across BOF, RVM, UDC2 and loader-wrapped payload mappings, and changes take effect on the next load.

---

## 5. Rules of Engagement

The Rules of Engagement engine is an administrator control on the teamserver. It checks every task before serialization or delivery. The web console, command aliases, pre-hooks, script editor, scheduled scripts and extension commands all pass through the same check. A rejected task never reaches the beacon or appears as queued; the operator receives the configured rejection message.

Only administrators can view or change the policy under **Settings → Policy**.

### Locked commands

Entries match the command and subcommand case-insensitively:

| Entry | Blocks |
|---|---|
| `shell` | `shell` and every `shell` subcommand |
| `token steal` | Only `token steal` |
| `token*` | `token`, `tokens` and any command with that prefix |
| `ls` | `ls` and its canonical `fs ls` form |

Aliases are checked both ways. A pre-hook is checked on the operator's typed command before the hook runs and again when the resolved command is queued. A script cannot bypass the check by queuing a task itself.

### Blocked networks

An entry is an IPv4 address, IPv4 CIDR, IPv6 CIDR or single IPv6 address; a bare address is treated as `/32` or `/128`. The engine checks both the beacon's internal and external address. Operators cannot task, open a SOCKS proxy, or create a reverse port forward to a beacon inside a blocked range. Connected beacons in a configured range are marked in the UI.

### Rejection and audit

| Placeholder | Value |
|---|---|
| `{command}` | Attempted command and subcommand |
| `{agent}` | Beacon hostname |
| `{ip}` | Beacon internal or external address |
| `{reason}` | `locked command` or `out-of-scope target` |

Every rejection writes an `opsec.blocked` audit record with operator, beacon, attempted command and reason, and adds a warning to the event log. Script-issued denials are attributed to the script's operator, or `server` when none is attached.

Changes apply to the next task; in-flight tasks are unaffected. Administrators are exempt by default. Disabling enforcement keeps stored rules without rejecting tasks. The policy is a safety control, not an authorization system.

---

## 6. CET-Compliant Stack Spoofing

Windows hosts with Intel CET enabled enforce shadow-stack checks on return addresses. Phantom includes a CET-compatible call path for calls that can use it.

On x64 the engine is included by default. The `auto` policy enables it when the CPU and Windows report an active user-mode shadow stack for the process. Calls that cannot use the CET path, and calls made while the agent is impersonating another user, use the direct call path. If host capability information is unavailable, the agent selects a path that works with or without a shadow stack and reports the policy as unknown.

```text
cet status
cet list
config stack cet
```

`cet status` reports readiness, CPU support, shadow-stack policy, selected mode and cumulative call counters including retries and fallbacks. `cet list` lists the calls covered by the engine. `config stack cet` forces the CET-compatible path for the current session.

---

## 7. Scripting: Server and Client Runtimes

Phantom scripting runs JavaScript (ES5.1) in two places. **Server scripts** run inside the teamserver and automate operator work. **Client UI scripts** run in each operator's browser inside a Web Worker and build UI pieces such as panels, menus and dialogs. The teamserver stores and serves client scripts but never runs them.

Scripts load from `extension_dir` at startup, from zip kits in the Extension Manager, or from the Script Editor. Saving a client script updates connected browsers. Unloading a script removes everything it registered.

### Server scripts

| Namespace | Controls |
|---|---|
| `pf.tasks` | Queue, inspect, wait for and cancel tasks |
| `pf.listeners` | List, validate, save, delete and re-apply listeners |
| `pf.payloads` | List, add, generate, remove, host and unhost payloads |
| `pf.stagers`, `pf.profiles` | Render delivery stagers and inspect build profiles |
| `pf.loader`, `pf.resourcekit`, `pf.channel` | Register loader profiles, delivery stagers and UDC2 channels |
| `pf.injection`, `pf.inline` | Register injection providers, selection hooks and inline-execute hooks |
| `pf.jobs` | Run callbacks on an interval or after a delay |
| `pf.server` | Read server summary counts |
| `event` | Subscribe to teamserver events such as `agent.new`, `task.result` and `download.complete` |

### Client UI scripts

A client script gets only `metadata`, `ui`, `console` and timers; no DOM, network or storage. Everything goes through `ui.*`.

| Area | Members |
|---|---|
| Events | `ui.event.on/once/off/list/emit`; mirrored `server.*` and `ui.*` events |
| State | `ui.state.get/watch/unwatch` for agents, selection, tabs, consoles and shell lists |
| Server requests | `ui.server.request` (read-only allowlist), `ui.server.actions`, `ui.server.fire`, `ui.server.call` |
| Presentation | `ui.notify`, `ui.nav.*`, `ui.dialog.*`, `ui.confirm`, `ui.prompt`, `ui.clipboard.*` |
| UI chrome | `ui.panel.*`, `ui.menu.*`, `ui.status.*`, `ui.keybind.*` |
| HTML panels | `ui.panel.register({html})`, `ui.html.post` (opt-in `ui.html` capability) |

### Server-to-browser bridge

| Direction | API | Notes |
|---|---|---|
| Server to browser | `pf.ui.notify`, `pf.ui.emit`, `pf.ui.open` | Best-effort push requiring `ui.push`; offline targets are dropped |
| Browser to server | `ui.server.fire`, `ui.server.call` | Requires `ui.bridge`; `call` invokes a handler exposed with `pf.ui.expose` |
| Browser to server handler | `pf.ui.on` / `pf.ui.off` | Server script subscribes to events fired by client scripts |

Exposed handlers run as the calling operator, so a read-only operator can read but not write. Calls time out after 30 seconds, are limited to 1 MiB and 8 concurrent calls per browser, and are written to the audit log. `ui.server.request` accepts only read-only requests.

### Editor and manager

- **Run** is disabled for client scripts; **Check** validates both runtimes.
- Saving a client script hot-reloads connected browsers. A script that fails to load or stops responding has its Worker stopped and marked failed without affecting other scripts.
- The Extension Manager shows runtime badges, loaded state, and per-browser client script status with recent logs.

---

## 8. Model Context Protocol (MCP) Integration

Phantom ships an optional MCP server, `phantom-mcp`, so AI applications that support the Model Context Protocol can inspect engagement data and, when allowed, act through the same operator API as the web console.

The integration opens no inbound port. The AI client launches `phantom-mcp` as a local process and speaks MCP over standard input/output; `phantom-mcp` connects out to the teamserver. The teamserver remains authoritative for operator roles, read-only state, licensing, Rules of Engagement and audit.

```text
AI client (MCP host) <-> phantom-mcp (stdio) <-> phantom server (operator API)
```

### Service token and settings

An administrator enables MCP under **Runtime Settings → Model Context Protocol (MCP)**, chooses the policy and tool limits, and generates a service token. The token is stored, can be rotated or revoked, and is shown only once at generation.

The MCP service identity is a fixed, non-admin operator identity authenticated by that token. It is audited as `phantom-mcp` and does not consume a human operator license seat.

### Tool coverage

| Policy | Available actions |
|---|---|
| `read_only` | Status, agents, tasks, events, console/history, listeners, profiles, payload metadata, credential metadata (secrets hidden), targets, downloads, screenshots, scripts, VM metadata, audit queries and reports |
| `standard` | Reads plus console commands through the normal command path, target and credential records, chat, and agent notes/tags/color |
| `full` | Payload build/upload/hosting, listeners, profiles, scripts, extensions, VM actions, telemetry testing, bounded artifact fetches and audited credential secret reveal |

---

## Summary

| Capability | Operator control | Scope |
|---|---|---|
| BeaconGate frame profiles | `gate frames.*`, SDK `CallFrames` | Per agent or per routed call |
| RVM interpreter | `rvm load`, `rvm status`, `rvm unload` | Per agent process on x64 |
| BOF-PE | `execute bof` with a PE image | Per task |
| Stomp policy | Build options, `config stomp.*` | BOF, RVM, UDC2, injection providers |
| Rules of Engagement | Web UI | Teamserver-wide |
| CET-compatible call path | `auto`, `config stack cet` | Per agent on CET hosts |
| Scripting | `.pfs` metadata, `pf.*`, `ui.*`, `pf.ui.*` bridge | Teamserver and each operator browser |
| Model Context Protocol (MCP) | Runtime Settings, service token, local `phantom-mcp` policy | AI client over stdio, server-side policy enforced on teamserver |

The execution layer has separate controls for how a call is framed, how a script is interpreted, how an object is placed, which commands are allowed and how stack handling is selected. Each control can change without rebuilding the framework, and each has a recorded fallback when the environment does not allow it.

---

## Request Access / Demo

Phantom has marked the end of its pre-release phase and moved into a **v0.1 stable release**. Access is available to vetted security professionals and teams, subject to application, review and approval. To request access, contact `phantom@herculessuite.io`.

**Phantom by Hercules Suite**  
*Purpose-Built for Modern Tradecraft*
