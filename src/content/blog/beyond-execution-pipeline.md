# Beyond the Execution Pipeline: New Capabilities in Phantom

## Introduction

Earlier articles covered Phantom's serverless architecture and the ways teams can keep existing tradecraft. This article covers the execution layer itself: the changes made to call routing, the RISC-V virtual machine, BOF loading, memory stomping policy, engagement controls and stack spoofing on CET-enabled hosts.

The common thread is control. Each capability gives the operator a documented setting or command, applies at runtime where possible, and has defined fallback behaviour when a host or configuration does not support it. The sections below explain what each feature does, how it is configured, and where its limits are.

---

## 1. BeaconGate: Custom Stack Frames

BeaconGate routes selected API calls through a resident COFF module supplied by the operator. The module is commonly called a sleepmask because sleep obfuscation was its first use, but the handler runs for any routed call, whether the agent is sleeping or awake.

Every spoofed call previously used one synthetic stack:

```text
NULL -> ntdll!RtlUserThreadStart+0x21 -> kernel32!BaseThreadInitThunk+0x14 -> gadget
```

Only the innermost gadget was randomized. The outer frames were fixed for every call, on every host. That is a weakness when a target process starts its threads through a different function, or when the same chain appears across unrelated processes. A fixed chain is also easy to compare across samples.

BeaconGate now supports two independent ways to change the frames used for a call.

### Agent-wide frame profiles

A frame profile is a named list of return addresses. Profiles are created on a live agent:

```text
gate frames.set team ntdll!RtlUserThreadStart+0x21 kernel32!BaseThreadInitThunk+0x14 kernel32!Sleep gadget
gate frames.use team
gate frames.show team
gate frames.list
```

Frames are listed outermost first. The innermost entry must be the literal `gadget`, which keeps the final return randomized and returns control to the agent's restore code. A specification is either `module!Export+offset` or `gadget`. When the module is omitted, the agent searches `ntdll`, `kernel32`, `kernelbase` and then `user32`.

The agent validates a profile before it becomes active:

| Check | Rejection condition |
|---|---|
| Frame count | More than 16 frames |
| Unwind data | A frame with no usable unwind metadata |
| Address form | A non-canonical address |
| Order | Unwind offsets that do not increase from outer to inner |
| Total size | A combined frame stack above `0x4000` |

Unusual but valid chains produce a warning instead of a rejection. Examples include an outermost frame that is not a thread-start function, or a repeated frame.

Profiles live only in agent memory. A payload restart returns the agent to the default chain. If a module referenced by a profile is unloaded or remapped, the next call falls back to the default chain, the fallback counter increases, and `gate frames.list` shows the stale profile. Running `gate frames.use <name>` resolves the specifications again.

### Per-call frames from a sleepmask

The Sleepmask SDK exposes a second control through `Sm->Api.CallFrames`. A handler can pass its own frame array for one call without changing the active profile. The array uses the same outermost-first order and the same `gadget` requirement.

`CallFrames` was added after the first ABI, so a mask must check `Sm->Version` against `EC_GATE_ABI_VERSION` before calling it. A mask built against an older header must use `Sm->Api.Call` instead. A per-call list is not merged with the active profile, and an invalid list falls back to the profile or the default chain.

This gives a team two levels of control: one chain for the agent's normal operation, and a different chain for a specific call made by the mask.

### Interaction with CET

Operator frames are not available when the CET engine is active, because the CET engine does not build a synthetic return chain. It uses real call and return instructions on a real Windows thread. A request for a profile on a CET or BYOUD host falls back to the engine default, and the operator is told once.

### Commands

| Command | Purpose |
|---|---|
| `gate frames.set <name> <spec>...` | Create or replace a profile |
| `gate frames.use <name\|default>` | Activate a profile or restore the default |
| `gate frames.list` | List profiles and fallback counts |
| `gate frames.show <name\|default>` | Show the resolved chain |
| `gate frames.remove <name>` | Delete a profile |
| `gate frames.clear` | Remove all profiles |

The frame profile does not change which calls are routed. Route creation, removal, hint selection and fail mode remain under the existing `gate route.*` and `gate fail` commands.

---

## 2. RISC-VM: A Resident Interpreter and a Standard ISA

The previous VM used an instruction set designed for Phantom. That design required the project to own four components:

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

The cost is real. An RV64 image is larger than the old compact bytecode, and interpretation is slower than direct native execution. The gain is broad freestanding C coverage, fewer project-owned components, and a compiler backend that receives fixes independently of Phantom.

### The interpreter as a resident module

On x64, the interpreter is no longer part of the payload. It ships as a resident module and is mapped once per agent process:

```text
rvm load
rvm status
rvm unload
```

This changes the amount of Phantom code present in the payload image. The template contains the loader, the agent core and the host ABI; the interpreter is delivered and mapped separately. The interpreter can then be mapped through the same resident-module loader as UDC2 channel modules. With a stomp module configured, the mapping uses the selected stomp technique and becomes file-backed image memory. Without one, the loader falls back to a private read/write allocation that is made executable. A failed stomp attempt does not fail the load.

The resident mapping is registered with the agent's sleep obfuscation path. Before the sleep wait, the agent makes the mapped executable sections writable, encrypts the image, and restores the original protections after the wait. The same treatment applies to resident UDC2 modules and to built-in sleep techniques. Operator sleepmasks participate when they call `Sm->Api.MaskSleep`; a mask that implements its own wait without calling `MaskSleep` skips this step.

On x86 the interpreter remains part of the agent image, `rvm load` is a no-op, and `rvm status` reports the interpreter as built in. A process restart on x64 requires another `rvm load`.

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

### Tradeoffs and limits

- RV64 dispatch is slower than native code. The VM is suited to enumeration, collection, file operations and other tasks where the interpreter cost is small compared with the work being done.
- The image is larger than the old bytecode. Delivery size increases, and the image still fits the task transport limits.
- A standard ISA does not make a payload executable, imported or signed. The security property comes from the interpreter model: guest memory stays non-executable, and the image is read as data.
- Complex tasks that need direct hardware access, custom threading or functionality outside the host ABI remain better suited to a BOF or a native extension.

---

## 3. BOF-PE Support

Eclipse now loads x64 PE files through the same BOF command. A BOF-PE is an ordinary PE image that exports `go(const char *data, int len)` and imports the Beacon API. The agent checks the first two bytes of the blob. An `MZ` header goes to the BOF-PE loader; everything else stays on the COFF path. The command and wire format do not change.

```text
execute bof C:\tools\recon.x64.exe
execute bof C:\tools\recon.x64.exe --async --timeout 120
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
config stomp.technique section|loadlibrary|private
config stomp.open createfile|ntopenfile
config stomp.view readonly|readwrite
config stomp.restore on|off
config stomp off
config info
```

Changes apply to the next BOF, RVM, UDC2 or injection-provider load. They are runtime-only: a restarted payload returns to the value stored in its build configuration. `config info` shows the effective value.

### Limits

- A `section` or `loadlibrary` mapping requires a DLL that exists on the target and has an executable section large enough for the mapped image. A COFF layout that does not fit falls back to private memory.
- `loadlibrary` cannot use a DLL already loaded by the host process. Overwriting shared code would corrupt the process, so the agent declines and uses the fallback.
- `stomp_open` and `stomp_view` are ignored by `loadlibrary`; `stomp_restore` is ignored by `section` and `private`.
- A failed mapping falls back to private memory. The agent logs the fallback instead of failing the task.
- The technique changes the backing memory and release path. It does not change BOF layout, execution semantics or task format.

---

## 5. Rules of Engagement

The Rules of Engagement engine is an administrator control on the teamserver. It checks every task before the task is serialized or sent to an agent. The web console, command aliases, pre-hooks, the script editor, scheduled scripts and extension commands all pass through the same check.

A rejected task never reaches the beacon and never appears as a queued task. The operator receives the configured rejection message.

### Policy

Only administrators can open or change the policy, under **Settings → Rules of Engagement**. It is stored in `data/opsec.json` by default; `opsec_path` in `config.json` moves it. The file is written atomically with mode `0600`. A malformed policy aborts startup instead of starting with a weaker ruleset.

```json
{
  "enabled": true,
  "locked_commands": ["shell", "mimikatz", "token steal"],
  "blocked_networks": ["10.20.0.0/16", "192.168.5.9", "2001:db8:acme::/48"],
  "reject_message": "Bad OPSEC - Command rejected! (Contact administrator)",
  "enforce_admins": false
}
```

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
- Administrators are exempt by default. `enforce_admins` removes the exemption.
- Disabling enforcement keeps the stored rules and stops rejecting tasks.
- The policy is a safety control, not an authorization system. Anyone with write access to the teamserver host and the policy file can change it.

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

### Sleep interaction

CET code stays resident while the agent sleeps. While a CET call is in progress, the engine raises an in-flight counter. Built-in sleep masks do not start a rotation while that counter is nonzero, and the engine does not start a call while a mask is rotating. A custom sleepmask must follow the same rule.

### Limits

- CET runs each call on a temporary Windows thread. Thread-specific calls and Win32 calls use the direct path.
- One agent-owned frame remains visible below the API frame. That frame is the cost of returning the API's exact result.
- Operator-defined frame profiles are not used on CET. The engine reports this once and uses its own path.
- Strict mode, with no agent frame, is not supported.
- Testing real shadow-stack behaviour requires CET-capable hardware and a CET-enabled process. Build and fallback paths can be tested on any host.

---

## Summary

These changes share a pattern: a documented control, a runtime command where the setting can change, and a fallback that keeps the agent running when a host does not support the chosen path.

| Capability | Operator control | Scope |
|---|---|---|
| BeaconGate frame profiles | `gate frames.*`, SDK `CallFrames` | Per agent or per routed call |
| RVM interpreter | `rvm load`, `rvm status`, `rvm unload` | Per agent process on x64 |
| BOF-PE | `execute bof` with a PE image | Per task |
| Stomp policy | Build options, `config stomp.*` | BOF, RVM, UDC2, injection providers |
| Rules of Engagement | Web UI, `data/opsec.json` | Teamserver-wide |
| CET engine | `auto`, `config stack cet` | Per agent on CET hosts |

The execution layer now has separate controls for how a call is framed, how a script is interpreted, how an object is mapped, which commands are allowed and which stack technique is used. Each control can be changed without rebuilding the whole framework, and each has a recorded fallback when the environment does not allow it.

---

## Request Access / Demo

Phantom is available under pre-release to vetted security professionals and teams. Access is subject to application, review and approval. Contact `phantom@herculessuite.io`.

**Phantom by Hercules Suite**  
*Purpose-Built for Modern Tradecraft*
