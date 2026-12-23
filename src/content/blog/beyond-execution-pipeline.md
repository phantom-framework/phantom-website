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

The previous VM used a custom instruction set owned end to end by Phantom. The new VM uses **RV64IM**, the standard 64-bit RISC-V integer instruction set. Clang and LLD compile freestanding C and RV64 assembly on the teamserver; the agent receives one image. Phantom owns only the interpreter and host ABI.

| Component | Previous custom ISA | RV64IM |
|---|---|---|
| Front-end, assembler, encoder | Phantom code | Clang / LLD |
| Interpreter and host ABI | Phantom code | Phantom code |
| ISA specification | Phantom documentation | Public RISC-V specification |
| Test suite | Phantom tests | Standard RV64 tests plus Phantom host tests |

Operators write `.c`, `.vmc`, or `.s` scripts. Compilation happens on the teamserver; the target receives only the compiled image.

The move to a standard ISA broadens freestanding C coverage, removes project-owned front-end, assembler and encoder code, and lets the compiler backend receive fixes independently of Phantom.

### The interpreter as a resident module

On x64 the interpreter ships as a resident module mapped once per agent process rather than inside the payload. The template contains the loader, agent core and host ABI.

```text
rvm load
rvm status
rvm unload
```

The interpreter shares the resident-module loading path used by UDC2 channel modules. If a configured placement option is unavailable, it loads through the loader's default path. Resident mappings participate in the agent's normal sleep lifecycle, as do resident UDC2 modules and sleepmasks that call `Sm->Api.MaskSleep`. A sleepmask with its own wait loop is responsible for its own handling.

On x86 the interpreter remains part of the agent image; `rvm load` is a no-op and `rvm status` reports it as built in.

### Guest memory and host calls

Guest instructions are interpreted as data. The guest address space is split into bounded regions with fixed permissions, so a script cannot address host memory outside its regions, overwrite the interpreter image, or execute guest data as native code.

Native calls pass through the agent's normal call path. A script resolves a function by module and name and invokes it through the host bridge; it never jumps directly to a resolved export.

### Beacon API compatibility and nested BOFs

The RVM header covers the pure-logic and agent-backed parts of the BOF Beacon API: output and formatting, argument parsing, heap, tokens, session values and BOF execution. It is a compatibility subset, not a full replacement for third-party `beacon.h`; anything outside it uses `resolve`/`syscall` or stays in a native BOF.

Three porting differences apply: `int` is 64-bit in the guest, format buffers and heap blocks do not grow automatically, and session values are opaque handles rather than guest pointers. Guest allocations are released when a script exits, traps or reaches its instruction budget.

A script can dispatch a native x64 COFF BOF from bytes it holds or from a file on the target. Arguments use the same packed block as `execute bof`, so a script can inspect or rewrite them before dispatch. Execution is synchronous unless async is requested.

### Custom headers

Shared declarations live with the VM kit under the **Headers** section of the RISC-V VM tab. Every C compile searches the bundled prelude first and the custom directory second. Headers are consumed on the teamserver at compile time, and a saved header is picked up by the next compile without a restart.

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

Module stomping lets a BOF or resident module be hosted inside a chosen module rather than a separate allocation. The payload generator and live agent expose the placement policy as a technique setting.

| Setting | Values | Applies to | Default |
|---|---|---|---|
| `stomp_module` | Full module path, or empty | `section`, `loadlibrary` | Empty in the API; a system module is suggested in the UI |
| `stomp_technique` | `section`, `loadlibrary`, `private` | All | `section` |
| `stomp_open` | `createfile`, `ntopenfile` | `section` | `createfile` |
| `stomp_view` | `readonly`, `readwrite` | `section` | `readonly` |
| `stomp_restore` | `on`, `off` | `loadlibrary` | `on` |

Each technique controls how the host image is selected and released. The loader tracks ownership per module path so multiple mappings coexist safely, and a placement that cannot be used falls back to a supported loading path.

The same `stomp_module` value drives loader stomping for `exe`, `dll` and `svc` payloads and for BOF, RVM and UDC2 mapping.

### Runtime changes

The policy can be changed on a live agent without rebuilding or re-injecting the payload:

```text
config stomp C:\Windows\System32\<module>.dll
config stomp technique section|loadlibrary|private
config stomp open createfile|ntopenfile
config stomp view readonly|readwrite
config stomp restore on|off
config stomp off
config info
```

Changes apply to the next BOF, RVM, UDC2 or injection-provider load.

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
