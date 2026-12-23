# Beyond the Execution Pipeline: Capabilities in Phantom v0.1 [ATHENA]

## Introduction

Earlier articles covered pre-release tested Phantom's serverless architecture and the ways teams can keep existing tradecraft. This article covers the execution layer of the **v0.1 stable release**: the changes made to call routing, the RISC-V virtual machine, BOF loading, memory stomping policy, engagement controls, stack spoofing on CET-enabled hosts and the scripting runtimes that automate the teamserver and drive the browser console.

The common thread is control. Each capability gives the operator a documented setting or command, applies at runtime where possible, and has defined fallback behaviour when a host or configuration does not support it. The sections below explain what each feature does, how it is configured, and where its limits are.

> Phantom has marked the end of its pre-release phase and moved into a **v0.1 stable release**. Access is available to vetted security professionals and teams, subject to application, review and approval. To request access, contact `phantom@herculessuite.io`.

---

## 1. BeaconGate: Custom Stack Frames

BeaconGate routes selected API calls through a resident COFF module supplied by the operator. The module is commonly called a sleepmask because sleep obfuscation was its first use, but the handler runs for any routed call, whether the agent is sleeping or awake.

In situations whereby the frames of a synthtic stack were fixed for every call, on every host. That is a weakness when a target process starts its threads through a different function, or when the same chain appears across unrelated processes. A fixed chain is also easy to compare across samples.

BeaconGate supports two independent ways to customize the frames used for a call.

### Agent-wide frame profiles

A frame profile is a named list of return addresses. Profiles are created on a live agent:

```text
gate frames set team <module!Export+offset> <module!Export+offset> gadget
gate frames use team
gate frames show team
gate frames list
```

The agent validates a profile before it becomes active:

| Check | Rejection condition |
|---|---|
| Frame count | More than 16 frames |
| Unwind data | A frame with no usable unwind metadata |
| Address form | A non-canonical address |
| Order | Unwind offsets that do not increase from outer to inner |
| Total size | A combined frame stack |

Unusual but valid chains produce a warning instead of a rejection. 

### Per-call frames from a sleepmask

The Sleepmask SDK (refrenced in [Bring Your Tradecraft: Injection, Execution Hooks and Memory Tradecraft](/blog/bring-your-tradecraft)) exposes a second control through `Sm->Api.CallFrames`. A handler can pass its own frame array for one call without changing the active profile. The array uses the same outermost-first order and the same `gadget` requirement.

This gives a team two levels of control: one chain for the agent's normal operation, and a different chain for a specific call made by the mask.

### Interaction with CET

Operator frames are not available when the CET engine is active, because the CET engine does not build a synthetic return chain. It uses real call and return instructions on a real Windows thread. A request for a profile on a CET or BYOUD host falls back to the engine default, and the operator is told once.

### Commands

| Command | Purpose |
|---|---|
| `gate frames set <name> <spec>...` | Create or replace a profile |
| `gate frames use <name\|default>` | Activate a profile or restore the default |
| `gate frames list` | List profiles and fallback counts |
| `gate frames show <name\|default>` | Show the resolved chain |
| `gate frames remove <name>` | Delete a profile |
| `gate frames clear` | Remove all profiles |

The frame profile does not change which calls are routed. Route creation, removal, hint selection and fail mode remain under the existing `gate route.*` and `gate fail` commands.

---

## 2. RISC-VM: A Resident Interpreter and a Standard ISA

The previous VM (as first described in [Inside Phantom: Serverless Architecture and Extensible Execution](/blog/inside-phantom)) used a custom instruction set. That design required the project to own four components:

1. A language front-end for the C-like script language.
2. An assembler.
3. An instruction encoder.
4. An interpreter.

The new VM uses RV64IM, the standard 64-bit RISC-V integer instruction set. Clang and LLD compile freestanding C and RV64 assembly on the teamserver. The agent receives one RV64 image. Phantom now owns the interpreter and the host ABI, and the compiler toolchain owns the front-end, assembler and encoder.

| Component | Previous custom ISA | RV64IM |
|---|---|---|
| Language front-end | Phantom code | Clang |
| Assembler | Phantom code | Clang integrated assembler |
| Encoder | Phantom code | LLD |
| Interpreter | Phantom code | Phantom code |
| Host ABI | Phantom code | Phantom code |
| ISA specification | Phantom documentation | Public RISC-V specification |
| Test suite | Phantom tests | Standard RV64 tests plus Phantom host tests |

The source formats remain the same. Operators write `.c` or `.vmc` scripts, or `.s` for assembly. Both compile on the teamserver into one image; the target never receives source, never runs a compiler, and never creates executable guest memory.

```text
.c or .s source -> clang/LLD (teamserver) -> RV64 image -> agent
```

### Why the change was made

The custom ISA limited script coverage. Any C feature outside the supported subset had to be added to the front-end, the assembler, the encoder and the interpreter. The standard target removes that work and gives the VM an external specification, a standard conformance suite, and a stable target for future host architectures.

The gain is broad freestanding C coverage, fewer project-owned components, and a compiler backend that receives fixes independently of Phantom.

### The interpreter as a resident module

On x64, the interpreter is no longer part of the payload. It ships as a resident module and is mapped once per agent process:

```text
rvm load
rvm status
rvm unload
```

This changes the amount of Phantom code present in the payload image. The template contains the loader, the agent core and the host ABI; the interpreter is delivered and mapped separately. The interpreter can then be mapped through the same resident-module loader as UDC2 channel modules. With a stomp module configured, the mapping uses the selected stomp technique and becomes file-backed image memory. Without one, the loader falls back to a private read/write allocation that is made executable. A failed stomp attempt does not fail the load.

The resident mapping is registered with the agent's sleep obfuscation path. Before the sleep wait, the agent makes the mapped executable sections writable, encrypts the image, and restores the original protections after the wait. The same treatment applies to resident UDC2 modules and to built-in sleep techniques. Operator sleepmasks participate when they call `Sm->Api.MaskSleep`; a mask that implements its own wait without calling `MaskSleep` skips this step.

On x86 the interpreter remains part of the agent image, `rvm load` is a no-op, and `rvm status` reports the interpreter as built in.

### Guest memory is data

The evasion property is unchanged. Guest instructions are read as data by a dispatch loop. The interpreter does not allocate executable memory for a script, and no instruction fetch ever targets the guest image as code.

The guest address space is split into regions with fixed permissions:

| Region | Access |
|---|---|
| Image text | Read, instruction fetch |
| Image rodata | Read |
| Image data and BSS | Read, write |
| Guest heap | Read, write |
| Guest stack | Read, write |

Instruction fetch must land in image text on a 4-byte boundary. Loads and stores outside a region trap. Stack accesses outside the stack region trap. Multi-byte loads and stores are composed bytewise, so packed and unaligned accesses are well defined.

This region table is also a safety boundary. A buggy or malicious script cannot name a host address outside its own regions, cannot overwrite the interpreter image, and cannot turn guest data into executed code.

### Host calls

Native API calls made by a script pass through the agent's spoofed call path. The script resolves a function by module and name, then calls it through the host bridge. The interpreter never jumps directly to a resolved export; doing so would skip stack spoofing, syscall setup and the agent's call lock.

The VM also tracks guest allocations and releases them when the script exits, traps or reaches its instruction budget. Repeated script execution does not accumulate guest heap or stack.

### Beacon API Compatibility

`rvm_beacon.h` covers the pure-logic and agent-backed parts of the BOF Beacon API under the same names: output and formatting, argument parsing, format buffers, heap, tokens, session values, and BOF execution. It is a compatibility subset, not a replacement for every third-party `beacon.h`; anything outside it is written with `resolve`/`syscall` or left in a native BOF.

Output and formatting are handled by the agent runtime, so a script and a BOF look identical in the console. Argument parsing matches the BOF block format, and the parser and format-builder types keep the BOF layout. Three things change when porting: `int` is 64-bit in the guest, format buffers and heap blocks do not grow automatically, and session values are opaque handles rather than guest pointers.

Guest allocations are tracked and released when the script ends.

### Nested BOF execution

A script can dispatch a native x64 COFF BOF, either from bytes it already holds or from a BOF file present on the target. This is orchestration, not emulation: the guest stays data-only, and the BOF runs under the agent's normal BOF loader with the agent's argument packing, output and async handling.

Arguments use the same packed block an `execute bof` command carries, so a script can build or rewrite them before dispatch. Execution is synchronous unless async is requested. The common pattern is to enumerate in the script; processes, services, sessions; then run one BOF per match.

The split is deliberate: logic that benefits from the VM stays in the script; work that needs a native image or a third-party library stays a BOF, and the script calls it.

### Authoring custom headers

Shared declarations live with the VM kit and are edited from the **Headers** section of the RISC-V VM tab. Every C compile path searches the bundled prelude first and the custom directory second, so a script includes them like any other header. Bundled prelude names are reserved.

The typical use is a ported tool's Windows surface: typedefs, constants, packed structures and small `resolve`/`syscall` helpers shared across scripts. Headers are consumed on the teamserver at compile time; the agent receives only the compiled image; and a saved header is picked up by the next compile without a restart. 


---

## 3. BOF-PE Support

Eclipse now loads x64 PE files through the same BOF command. A BOF-PE is an ordinary PE image that exports `go(const char *data, int len)` and imports the Beacon API. The agent checks the first two bytes of the blob. An `MZ` header goes to the BOF-PE loader; everything else stays on the COFF path. The command and wire format do not change.

```text
execute bof payload.x64.exe
execute bof payload.x64.exe --async --timeout 120
```

The image is mapped privately, relocated when its preferred base is unavailable, and its imports are resolved. The Beacon API is bound to the agent's own implementation and other DLL imports resolve normally. Unwind data is registered, TLS callbacks run, and the exported entry is called. The mapping is released when the entry returns. x64 is supported in this release.

This matters for teams that already build tools as PE executables with the Beacon API, or that want to test a tool as a normal Windows program before loading it as a COFF. The existing BOF pipeline, argument packing and async handling stay in use.

---

## 4. Stomp Technique Configuration

Module stomping places a BOF or resident module inside the executable section of a real DLL instead of a private allocation. The first implementation used one technique and one fixed set of choices. The payload generator and the live agent now expose the technique as separate settings.

| Setting | Values | Applies to | Default |
|---|---|---|---|
| `stomp_module` | Full DLL path, or empty | `section`, `loadlibrary` | Empty in the API; a system DLL is suggested in the UI |
| `stomp_technique` | `section`, `loadlibrary`, `private` | All | `section` |
| `stomp_open` | `createfile`, `ntopenfile` | `section` | `createfile` |
| `stomp_view` | `readonly`, `readwrite` | `section` | `readonly` |
| `stomp_restore` | `on`, `off` | `loadlibrary` | `on` |

The techniques differ in how the host image is obtained and how it is released:

| Technique | Host image | Release |
|---|---|---|
| `section` | A private image view of the DLL, created from the file | Unmap the view and close the handle |
| `loadlibrary` | The DLL loaded into the process, with its largest executable section reused | Restore the original bytes and unload the DLL |
| `private` | No host image; a normal private allocation | Free the allocation |

`section` creates an independent copy-on-write view per mapping. Multiple BOFs, a resident interpreter and a UDC2 module can name the same DLL without overwriting each other, and a write through one view does not change the file on disk or another view's pages. `loadlibrary` adds the DLL to the process module list and gives one owner per path for the lifetime of the mapping; a transient BOF on a path held by a resident module falls back to private memory.

The same `stomp_module` value drives loader stomping for `exe`, `dll` and `svc` payloads and BOF, RVM and UDC2 mapping. One module configures both consumers.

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

The Rules of Engagement engine is an administrator control on the teamserver. It checks every task before the task is serialized or sent to an agent. The web console, command aliases, pre-hooks, the script editor, scheduled scripts and extension commands all pass through the same check.

A rejected task never reaches the beacon and never appears as a queued task. The operator receives the configured rejection message.

### Policy

Only administrators can open or change the policy, under **Settings → Policy**. 

### Locked commands

Entries match the command and its subcommand, case-insensitively:

| Entry | Blocks |
|---|---|
| `shell` | `shell` and every `shell` subcommand |
| `token steal` | Only `token steal` |
| `token*` | `token`, `tokens` and any command with that prefix |
| `ls` | `ls` and its canonical `fs ls` form |

Aliases are checked in both directions. A pre-hook is checked twice: once on the operator's typed command before the hook runs, and again when the resolved command is queued. A script cannot bypass the check by queuing the task itself.

### Blocked networks

An entry is an IPv4 address, an IPv4 CIDR range, an IPv6 CIDR range or a single IPv6 address. A bare address is treated as a `/32` or `/128`. The engine checks both the beacon's internal and external address. Operators cannot task, open a SOCKS proxy or create a reverse port forward to a beacon inside a blocked range. The live UI marks connected beacons that currently fall inside a configured range.

### Rejection messages and audit

The rejection text supports placeholders:

| Placeholder | Value |
|---|---|
| `{command}` | The attempted command and subcommand |
| `{agent}` | The beacon hostname |
| `{ip}` | The beacon's internal or external address |
| `{reason}` | `locked command` or `out-of-scope target` |

Every rejection writes an `opsec.blocked` record to the audit trail with the operator, beacon, attempted command and reason. The event log also shows a warning. A script-issued denial is attributed to the script's operator, or to `server` when no operator is attached.

### Behaviour and limits

- Changes apply to the next task. In-flight tasks are unaffected.
- Administrators are exempt by default. 
- Disabling enforcement keeps the stored rules and stops rejecting tasks.
- The policy is a safety control, not an authorization system. 

---

## 6. CET-Compliant Stack Spoofing

Intel CET adds a shadow stack: a second, hardware-protected stack that records return addresses. On a thread with an active shadow stack, a return address on the normal stack must match the shadow stack. A synthetic return address causes a control-protection fault.

The trampoline engine builds synthetic frames, so it cannot run safely on such a thread. The CET engine uses a different approach: it never fakes a return. Each spoofed call is handed to a temporary Windows thread-pool thread, enters a real Windows callback, and runs the target API from that callback. Both the normal stack and the shadow stack contain real return addresses.

The engine keeps 64 call slots. A call that cannot get a slot, whose callback does not run, or whose internal entry point is unhealthy follows a defined fallback. The engine also registers its entry points with Control Flow Guard before first use; if registration fails, it stays on the direct call path instead of risking process termination.

### Coverage

CET can only spoof calls whose result does not depend on the calling thread. It keeps an allowlist of thread-independent calls, mostly memory, section and process-open operations, which are the calls most likely to be inspected during injection. Everything else uses a direct call. A call made while the agent is impersonating another user also uses a direct call.

### Selection

On x64 the engine is included by default. The `auto` policy selects it when two checks pass:

1. The CPU reports CET shadow-stack support.
2. Windows reports an active user-mode shadow stack for the process.

If the policy query is unavailable, the engine reports `policy=unknown` and uses a path that works with or without a shadow stack. `config stack byoud` is refused when a shadow stack is active.

### Commands

```text
cet status
cet list
config stack cet
```

`cet status` reports readiness, CPU support, shadow-stack policy, the selected mode and slot usage, followed by cumulative counters for calls, successful runs, retries, direct fallbacks and unhealthy entries. `cet list` shows each registered entry with its address, health, hit count and argument values.

`config stack cet` forces the CET engine for the current session. `cet status` runs a health check, so an entry marked unhealthy can recover on the next invocation.

---

## 7. Scripting: Server and Client Runtimes

Phantom scripting runs JavaScript (ES5.1) in two places. **Server scripts** run inside the teamserver and automate operator work: commands, events, jobs and server settings. **Client UI scripts** run in each operator's browser inside a Web Worker and build UI pieces such as panels, menus and dialogs. The teamserver stores and serves client scripts but never runs them.

Scripts load from `extension_dir` at startup, from zip kits in the Extension Manager, or from the Script Editor. Saving a client script updates connected browsers. Unloading a script removes everything it registered.

### Server scripts

Server scripts use the `pf` API to work with agents, tasks, files, events and server settings.

| Namespace | What it controls |
|---|---|
| `pf.tasks` | Queue, inspect, wait for and cancel tasks |
| `pf.listeners` | List, validate, save, delete and re-apply listeners |
| `pf.payloads` | List, add, generate, remove, host and unhost payloads |
| `pf.stagers`, `pf.profiles` | Render delivery stagers and inspect build profiles |
| `pf.loader`, `pf.resourcekit`, `pf.channel` | Register loader profiles, delivery stagers and UDC2 channels |
| `pf.injection`, `pf.inline` | Register injection providers, selection hooks and BOF inline-execute hooks |
| `pf.jobs` | Run callbacks on an interval or after a delay |
| `pf.server` | Read server summary counts |
| `event` | Subscribe to teamserver events such as `agent.new`, `task.result` and `download.complete` |


### Client UI scripts

A client script runs once per browser in its own Web Worker. It only gets `metadata`, `ui`, `console` and timers; no DOM, network or storage. Everything it does goes through `ui.*`.

| Area | Members |
|---|---|
| Events | `ui.event.on/once/off/list/emit`; mirrored `server.*` WebSocket events and `ui.*` host events |
| State | `ui.state.get/watch/unwatch` for agents, selection, tabs, consoles and the shell's lists |
| Server requests | `ui.server.request` (read-only allowlist), `ui.server.actions`, `ui.server.fire`, `ui.server.call` |
| Presentation | `ui.notify`, `ui.nav.*`, `ui.dialog.*`, `ui.confirm`, `ui.prompt`, `ui.clipboard.*` |
| UI chrome | `ui.panel.*`, `ui.menu.*`, `ui.status.*`, `ui.keybind.*` |
| HTML panels | `ui.panel.register({html})`, `ui.html.post` (opt-in `ui.html` capability) |


### Server-to-browser bridge

Server scripts and client scripts talk through a small bridge. Server scripts push to browsers, and client scripts call handlers exposed by server scripts:

| Direction | API | Notes |
|---|---|---|
| Server to browser | `pf.ui.notify`, `pf.ui.emit`, `pf.ui.open` | Best-effort push to connected browsers; requires `ui.push`; offline targets are dropped |
| Browser to server | `ui.server.fire`, `ui.server.call` | Requires `ui.bridge`; `call` invokes a handler exposed with `pf.ui.expose` |
| Browser to server handler | `pf.ui.on` / `pf.ui.off` | Server script subscribes to events fired by client scripts |

Exposed handlers run as the operator who called them, so a read-only operator can read but cannot write. Calls time out after 30 seconds, are limited to 1 MiB and 8 at a time per browser, and are written to the audit log. `ui.server.request` only accepts read-only requests.

### Editor and manager

- **Run** is disabled for client scripts; **Check** validates syntax for both runtimes.
- Saving a client script hot-reloads connected browsers. If a script fails on load or stops responding, its Worker is stopped and marked failed without affecting other scripts.
- The Extension Manager shows runtime badges, loaded state and per-browser client script status with recent logs.

---

## 8. Model Context Protocol (MCP) Integration

Phantom ships an optional MCP server, `phantom-mcp`, so AI applications that support the Model Context Protocol can inspect engagement data and, when allowed, take actions through the same operator API the web console uses.

The integration has no inbound port. The AI client launches `phantom-mcp` as a local process and speaks MCP over standard input and output; `phantom-mcp` connects out to the teamserver. The teamserver remains authoritative for operator roles, read-only state, licensing, Rules of Engagement, and audit.

```text
AI client (MCP host) <-> phantom-mcp (stdio) <-> phantom server (operator API)
```

### Permission layers

An action is allowed only when all three layers permit it:

| Layer | What it controls |
|---|---|
| Teamserver runtime settings | Enables MCP service access, sets the server-side policy (`read_only`, `standard`, or `full`), and optionally allows or denies specific tools |
| Local `phantom-mcp` config | Sets the client-side policy, allow/deny lists, timeouts, TLS verification, and maximum output size |
| AI client approval | Controls which tool calls the host asks the operator to approve before sending |

The server-side policy is enforced on the teamserver and cannot be widened by the local config. Secret values are hidden from normal results; revealing one requires the explicit reveal tool, `full` policy, and is audited. Output is size-bounded and target output is marked as untrusted engagement data.

### Service token and settings

An administrator enables MCP under **Runtime Settings → Model Context Protocol (MCP)**, chooses the policy and tool limits, and generates a service token. The token is stored like a credential, can be rotated or revoked, and is only shown once at generation. Revoking or rotating it disconnects active MCP sessions.

The MCP service identity is a fixed, non-admin operator identity authenticated by that token. It is audited as `phantom-mcp` and does not consume a human operator license seat.

### Tool coverage

| Policy | Available actions |
|---|---|
| `read_only` | Status, agents, tasks, events, console/history, listeners, profiles, payload metadata, credentials metadata (secrets hidden), targets, downloads, screenshots, scripts, VM metadata, audit queries and reports |
| `standard` | Reads plus console commands through the normal command path, target and credential records, chat, and agent notes/tags/color |
| `full` | Payload build/upload/hosting, listeners, profiles, scripts, extensions, VM actions, telemetry testing, bounded artifact fetches, and audited credential secret reveal |

Tool calls that change state are sent once and never replayed automatically; if the acknowledgement is lost, the result is reported as outcome-unknown. User management, terminal shell control, arbitrary filesystem access, task cancellation, and a generic raw API passthrough are deliberately not exposed.

---

## Summary

| Capability | Operator control | Scope |
|---|---|---|
| BeaconGate frame profiles | `gate frames.*`, SDK `CallFrames` | Per agent or per routed call |
| RVM interpreter | `rvm load`, `rvm status`, `rvm unload` | Per agent process on x64 |
| BOF-PE | `execute bof` with a PE image | Per task |
| Stomp policy | Build options, `config stomp.*` | BOF, RVM, UDC2, injection providers |
| Rules of Engagement | Web UI | Teamserver-wide |
| CET engine | `auto`, `config stack cet` | Per agent on CET hosts |
| Scripting | `.pfs` metadata, `pf.*`, `ui.*`, `pf.ui.*` bridge | Teamserver and each operator browser |
| Model Context Protocol (MCP) | Runtime Settings, service token, local `phantom-mcp` policy | AI client over stdio, server-side policy enforced on teamserver |

The execution layer now has separate controls for how a call is framed, how a script is interpreted, how an object is mapped, which commands are allowed and which stack technique is used. Each control can be changed without rebuilding the whole framework, and each has a recorded fallback when the environment does not allow it. Above that layer, scripting lets server automation and browser UI code reach the same controls through a capability-checked bridge.

---

## Request Access / Demo

Phantom has marked the end of its pre-release phase and moved into a **v0.1 stable release**. Access is available to vetted security professionals and teams, subject to application, review and approval. To request access, contact `phantom@herculessuite.io`.

**Phantom by Hercules Suite**  
*Purpose-Built for Modern Tradecraft*
