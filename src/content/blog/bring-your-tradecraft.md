# Bring Your Tradecraft: Extending Phantom With Your Own Techniques

## Introduction

Security teams rarely start from zero. A team moving to Phantom brings years of BOFs, injection routines, loaders and Linux tradecraft. The question is whether that work still applies.

Phantom is built so it does. Its extension surfaces accept the techniques teams already trust, then place them under the framework's tasking, logging and cleanup. This post covers four of those surfaces.

---

## 1. Custom Injection Providers

Injection is a collection of techniques. Phantom's Eclipse agent already ships with several: CreateRemoteThread, EarlyBird, ThreadHijack, SectionMap and TimerCallback.

Each technique is built from two decisions. The first is how memory is allocated:

| Allocation techniques |
|---|
| VirtualAllocEx |
| NtAllocateVirtualMemory |
| SectionMap |
| RWX allocation |

The second is how execution begins:

| Thread execution techniques |
|---|
| CreateRemoteThread |
| NtCreateThreadEx |
| Early Bird APC |
| ThreadHijack |
| TimerCallback |
| RtlCreateUserThread |

That covers most engagements. When a team has its own technique, a custom provider gives complete freedom to integrate it. The provider can replace the allocation step, the execution step, or the entire technique with a BOF built in house.

Providers are registered from a `.pfs` script. The agent is not rebuilt, and there is no separate manifest format.

| Stage | What the provider owns |
|---|---|
| `full` | allocation, write, protection and execution |
| `alloc` | allocation only, then Phantom runs its built-in execution |
| `exec` | execution only, with Phantom handling allocation |

Phantom still creates or opens the target, so `spawnto`, PPID spoofing and cleanup behave the same whichever provider runs. Selection can be set per task or left to a hook with a two second budget.

When a provider is chosen and cannot run, the task fails with a clear error. The operator sees that the requested technique did not execute.

![Custom injection provider registered and selected in Phantom](/assets/blog/tradecraft/phantom-custom-injection.png)

---

## 2. Inline Execute Hooks

Many teams maintain a BOF pipeline: a packer, a signer or a Crystal Palace style spec runner. Phantom's inline execute hook intercepts the raw bytes of an operator BOF before the task is queued and can return replacement bytes.

The hook is installed from a script. It receives the object file as supplied, plus the packed arguments. It may pass a BOF through, rewrite it inline, or send it to an external transformer over JSON on stdin and stdout.

| Path | Use |
|---|---|
| Inline function | Small rewrites and per-agent routing |
| External transformer | Existing build tooling and spec runners |

Every transformed task records an input hash and an output hash, and the hook label appears in the task log. The pipeline stays visible in task history.

Cobalt Strike hook names are accepted here and on the injection hooks. `BEACON_INLINE_EXECUTE` maps to the inline hook, while `PROCESS_INJECT_SPAWN` and `PROCESS_INJECT_EXPLICIT` map to the injection hooks. Existing scripts keep their logic and change the registration call.

![BOF before the inline execute transform](/assets/blog/tradecraft/phantom-beacon-inline-exec-transform0.png)

![BOF after the inline execute transform](/assets/blog/tradecraft/phantom-beacon-inline-exec-transform1.png)

---

## 3. Seccomp-Notify Injection on Linux

Spectre, Phantom's Linux agent, supports shellcode injection through seccomp user notifications. The agent starts a target under a filter, then returns a shared object to the target's dynamic linker through `SECCOMP_IOCTL_NOTIF_ADDFD`.

The path avoids `ptrace`, `/proc/<pid>/mem` and `process_vm_writev`. The only artifact in the target is an anonymous `memfd`, and the shellcode arrives through an inherited file descriptor.

Linux teams gain a modern injection primitive that leaves no file on disk and no suspended thread behind.

![Seccomp-notify injection from the Spectre agent](/assets/blog/tradecraft/phantom-seccomp-inject.png)

---

## 4. Linux Sleep Masking

An agent that sleeps in the clear leaves its code and strings open to memory scanners for the entire sleep window. Spectre masks itself on every sleep.

With `mask_beacon` enabled, the agent encrypts its executable image and any resident UDC2 module using RC4 and a fresh key. Pages become `PROT_NONE` while the agent sleeps and return to their original protections on wake. The masking code lives in a dedicated stub that is never encrypted.

Masking is on by default for Spectre. Signature scans over the live image see ciphertext, and cross-process reads through `process_vm_readv` fail on protected pages.

![Spectre sleep masking during a masked sleep window](/assets/blog/tradecraft/phantom-spectre-sleepmasking.png)

![Spectre image and UDC2 module protected while sleeping](/assets/blog/tradecraft/phantom-spectre-sleepmasking2.png)

---

## 5. Why This Matters

Every framework asks a team to change something. Phantom is designed to ask for as little as possible.

The four capabilities above share a pattern: the team keeps its own tooling, and Phantom supplies the tasking, delivery, logging and lifecycle around it. Existing injection BOFs, BOF pipelines and Linux tradecraft stay in use, and the framework records what ran and where.

That continuity matters when a team evaluates a move. Adopting Phantom keeps the work that made the team effective.

---

## Request Access / Demo

Phantom is available under pre-release to vetted security professionals and teams. Access is subject to application, review and approval.

**Phantom by Hercules Suite**  
*Purpose-Built for Modern Tradecraft*
