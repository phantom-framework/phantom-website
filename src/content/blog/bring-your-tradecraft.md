# Bring Your Tradecraft: Injection, Execution Hooks and Memory Tradecraft.

## Introduction

Red teams earn their edge over time. Custom BOFs, injection chains, BOF pipelines, loaders and Linux/Windows methodology become part of how a team operates. Moving to a new framework can put that R&D investment at risk. Any team arriving from Cobalt Strike or another framework would ask the same question: can we keep what we already built?

With Phantom, the answer is yes! The framework ships with a complete toolset, then opens the same surfaces so teams can add their own techniques. Five of those surfaces follow:

---

## Windows 

### 1. Custom Injection Providers

Phantom's Eclipse agent ships with a working injection library. It covers the common full chains and the pieces used to build them. Teams can use it as it is, or extend it with techniques they have built themselves.

Every injection is a chain of 3 decisions: how memory is allocated in the target, how its written into and how execution starts. The library exposes all layers, so operators can assemble combinations for each engagement.

| Layer | Technique | What it does |
|---|---|---|
| Fullchain | CreateRemoteThread | Allocates memory, writes the payload and starts a new thread in the target. |
| Fullchain | EarlyBird | Starts a suspended process, places the payload, queues APC and resumes it. |
| Fullchain | ThreadHijack | Redirects an existing thread to the payload. |
| Fullchain | SectionMap | Maps a section into the target and executes from that view. |
| Fullchain | TimerCallback | Runs the payload through a Windows timer queue callback. |


| Layer | Technique | What it does |
|---|---|---|
| Allocation | VirtualAllocEx | Standard Win32 remote allocation. |
| Allocation | NtAllocateVirtualMemory | Native allocation call for lower-level execution chains. |
| Allocation | SectionMap | Allocates through a shared section instead of a private region. |
| Allocation | RWX allocation | Allocates one region with read, write and execute rights. |

| Layer | Technique | What it does |
|---|---|---|
| Execution | CreateRemoteThread | Starts a new thread through the Win32 API. |
| Execution | NtCreateThreadEx | Native thread creation with more control over flags. |
| Execution | EarlyBirdAPC | Queues an APC to a thread before the process entry point runs. |
| Execution | ThreadHijack | Reuses an existing thread instead of creating one. |
| Execution | TimerCallback | Runs the payload through a timer queue callback. |
| Execution | RtlCreateUserThread | Creates a thread through an ntdll helper. |

Some names appear in more than one layer because the same primitive can serve as a complete technique or as one step inside another. 

Injection techniques can be registered during payload generation, or configured at runtime. 

When a team has a technique outside this set, a custom provider gives complete freedom to integrate it. The provider can replace the allocation step, the execution step, or the entire chain with a BOF built in house. Providers are registered using the Phantom Scripting Engine. This keeps your proven techniques in use. A team does not have to wait for a vendor release to run a technique it already trusts.  

A demonstrated example here, used an example `test-simple` BOF provider to perform custom injection with a Windows shellcode. The extension script is loaded on the teamserver (Phantom Scripting Engine) to register the new custom provider, then the operator parsed `--provider test-simple` flag to the `postex` command to override the default injection methods in favor of the `test-simple` injection BOF. This can be used for any injection operations like shellcode injection, .NET explicit/fork-and-run injection. 

![A test-simple Custom injection provider registered and selected in Phantom for Eclipse shellcode injection](/assets/blog/tradecraft/phantom-custom-injection.png)

The `test-simple` BOF is a deliberately simple injection provider to showcase the provider plumbing works end to end and to also help teams adapt their existing tooling with mininal effort


### 2. Inline Execute Hooks (BOF Cocktails)

Many teams maintain a BOF pipeline: e.g a Crystal Palace spec runner. Phantom's inline execute hook intercepts the raw bytes of an operator BOF before the task is queued and can return replacement bytes.

The hook is installed from a script. It receives the object file as supplied, plus the packed arguments. It may pass a BOF through, rewrite it inline, or send it to an external transformer over JSON on stdin and stdout.

> BOF Cocktails was a workaround concept created by [Rasta Mouse](https://rastamouse.me/bof-cocktails/) before the Cobalt Strike team introduced its `BEACON_INLINE_EXECUTE` hook

| Path | Use |
|---|---|
| Inline function | Small rewrites and per-agent routing |
| External transformer | Existing build tooling and spec runners |

This is likened to and adapted from Cobalt Strike hooks like `BEACON_INLINE_EXECUTE` which maps to Phantom's inline hook, while `PROCESS_INJECT_SPAWN` and `PROCESS_INJECT_EXPLICIT` map to Phantom's injection hooks. 

This lets a team keep its BOF pipeline instead of rebuilding it around a new framework.

For a demonstration, we installed a hook via an extension script that explicitly only rewrites a `whoami.x64.o` and lets other BOFs pass through: It does this by parsing the BOF to a `transformer.py`.

![BOF inline execution](/assets/blog/tradecraft/phantom-beacon-inline-exec-transform0.png)

![BOF inline transformer](/assets/blog/tradecraft/phantom-beacon-inline-exec-transform2.png)

We can track the execution path in the logs:

![BOF after the inline execute transform](/assets/blog/tradecraft/phantom-beacon-inline-exec-transform1.png)

### 3. BeaconGate: Operator-Controlled Call Routing

Built-in sleep masks protect the agent while it sleeps, but many teams already maintain their own sleepmask or want control over how specific API calls execute. BeaconGate is an in-agent call router that makes that possible.

Every Windows API call made through Eclipse's call path passes through one gate before it executes. When an API is routed, the agent packages the call and hands it to a resident sleepmask COFF supplied by the operator. The sleepmask can execute the call through the agent's existing stack-spoofing and indirect-syscall machinery, apply its own logic, or decline and let the call follow the configured fail mode. Unrouted calls are untouched.

The handler is not limited to sleep: it runs for any routed call, whether or not the agent is sleeping. The mechanism can customize allocation, memory protection, module loading, crypto or thread creation.

> Inspired by Cobalt Strike BeaconGate introduced in [4.10](https://www.cobaltstrike.com/blog/cobalt-strike-410-through-the-beacongate)

Everything is configurated at payload generation's evasion profile and also controllable on a live agent:

| Command | Purpose |
|---|---|
| `gate info` | Show gate state, route count and sleepmask status |
| `gate enable on\|off` | Turn call routing on or off |
| `gate sleep builtin\|operator` | Use the built-in masks or the operator sleepmask |
| `gate fail open\|closed` | Run unhandled calls normally, or return zero |
| `gate serialize on\|off` | Serialize routed calls through the gate lock |
| `gate route.add <module!api> [hint]` | Route an API through the sleepmask |
| `gate route.remove <module!api>` | Remove a route |
| `gate route.clear` / `gate route.list` | Clear or list the route table |
| `gate load` / `gate unload` | Load or unload an operator sleepmask COFF |

Teams that already maintain a sleepmask can keep it, using our `phantom-sleepmask-sdk` which provides the C ABI, a shared `Gate.h`, and an example that exports `sleep_mask`. 

![phantom-sleepmask-sdk](/assets/blog/tradecraft/phantom-beacon-gate2.png)

The mask can call back into the agent for stack-spoofed execution and can still reach the built-in Timer, Ekko, Zilean and Foliage techniques when it needs them.

![BeaconGate showing gate state and routed API calls on a live Eclipse agent](/assets/blog/tradecraft/phantom-beacon-gate.png)

The result is the same tradecraft continuity as the other surfaces: a technique the team already trusts stays in use, under Phantom's tasking and logging, without waiting for a framework release.

> Beyond sleep masking: The gate is a general call router. A route can target any API the agent reaches. 


---

## Linux

### 4. Seccomp-Notify Injection on Linux

Spectre, Phantom's Linux agent, supports shellcode injection through seccomp user notifications. The agent starts a target under a filter, then returns a shared object to the target's dynamic linker through `SECCOMP_IOCTL_NOTIF_ADDFD`.

The path avoids `ptrace`, `/proc/<pid>/mem` and `process_vm_writev`. The shellcode arrives through an inherited file descriptor. The loader runs the payload inside the target before its main function.

Linux playbook gain a modern injection primitive that leaves no file on disk and no suspended thread behind. It works on dynamically linked targets running a supported kernel, which covers most Linux services in production.

As we can see from the demonstration below, we got a callback by injecting a Linux implant shellcode into a target `/usr/bin/id`

![Seccomp-notify injection from the Spectre agent](/assets/blog/tradecraft/phantom-seccomp-inject.png)

> The technique is based on Outflank's [seccomp-notify-injection](https://github.com/outflanknl/seccomp-notify-injection).

### 5. Linux Sleep Masking

An agent that sleeps in the clear leaves its code and strings open to memory scanners for the entire sleep window. Our Windows agent offers multiple sleepmasking algorithms. In order to improve Linux evasion tradecraft, our Linux agent - Spectre masks itself also on every sleep.

With Spectre's `mask_beacon` enabled, the agent encrypts its executable image and any resident UDC2 module. Signature scans over the live image see ciphertext, and cross-process reads through `process_vm_readv` fail on protected pages.

![Spectre image and UDC2 module protected while sleeping](/assets/blog/tradecraft/phantom-spectre-sleepmasking2.png)

---

## Why This Matters

For a team evaluating a move, that continuity lowers the cost of switching. Existing injection BOFs, BOF pipelines, custom sleepmasks and Linux tradecraft remain in use.

Phantom is built for teams that want a capable framework without leaving their tradecraft behind.

---

## Request Access / Demo

Phantom was still under pre-release at this article's published date. 

> [UPDATE] Phantom has since left its pre-release phase and is now shipping as **v0.1 release** to vetted security professionals and teams. Access is subject to application, review and approval. Contact `phantom@herculessuite.io`

**Phantom by Hercules Suite**  
*Purpose-Built for Modern Tradecraft*
