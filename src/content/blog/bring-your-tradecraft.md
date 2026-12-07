# Bring Your Tradecraft: Injection, Execution Hooks and Memory Tradecraft.

## Introduction

Red teams earn their edge over time. Custom BOFs, injection chains, BOF pipelines, loaders and Linux playbooks become part of how a team operates. Moving to a new framework puts that investment at risk.

Teams arriving from Cobalt Strike or another framework ask the same question first: can we keep what we already built?

With Phantom, the answer is yes. The framework ships with a complete toolset, then opens the same surfaces so teams can add their own techniques and keep Phantom's tasking, logging and cleanup around them. Four of those surfaces follow.

---

## Windows 

### 1. Custom Injection Providers

Phantom's Eclipse agent ships with a working injection library. It covers the common full chains and the pieces used to build them. Teams can use it as it is, or extend it with techniques they have built themselves.

Every injection is a chain of two decisions: how memory is allocated in the target, and how execution starts. The library exposes both layers, so operators can assemble combinations for each engagement.

| Layer | Technique | What it does |
|---|---|---|
| Full chain | CreateRemoteThread | Allocates memory, writes the payload and starts a new thread in the target. |
| Full chain | EarlyBird | Starts a suspended process, places the payload, queues an APC and resumes it. |
| Full chain | ThreadHijack | Redirects an existing thread to the payload. |
| Full chain | SectionMap | Maps a section into the target and executes from that view. |
| Full chain | TimerCallback | Runs the payload through a Windows timer queue callback. |
| Allocation | VirtualAllocEx | Standard Win32 remote allocation. |
| Allocation | NtAllocateVirtualMemory | Native allocation call for lower-level execution chains. |
| Allocation | SectionMap | Allocates through a shared section instead of a private region. |
| Allocation | RWX allocation | Allocates one region with read, write and execute rights. |
| Execution | CreateRemoteThread | Starts a new thread through the Win32 API. |
| Execution | NtCreateThreadEx | Native thread creation with more control over flags. |
| Execution | Early Bird APC | Queues an APC to a thread before the process entry point runs. |
| Execution | ThreadHijack | Reuses an existing thread instead of creating one. |
| Execution | TimerCallback | Runs the payload through a timer queue callback. |
| Execution | RtlCreateUserThread | Creates a thread through an ntdll helper. |

Some names appear in more than one layer because the same primitive can serve as a complete technique or as one step inside another.

When a team has a technique outside this set, a custom provider gives complete freedom to integrate it. The provider can replace the allocation step, the execution step, or the entire chain with a BOF built in house. Providers are registered using the Phantom Scripting Engine. 

This keeps proven techniques in use. A team does not have to wait for a vendor release to run a technique it already trusts. 

A demonstrated example here, used an example `test-simple` BOF provider to perform custom injection with a Windows Eclipse shellcode. 

![A test-simple Custom injection provider registered and selected in Phantom](/assets/blog/tradecraft/phantom-custom-injection.png)

The `test-simple` BOF is a deliberately simple injection provider to showcase the provider plumbing works end to end 

![A test-simple Custom injection provider registered and selected in Phantom](/assets/blog/tradecraft/phantom-custom-injection2.png)


### 2. Inline Execute Hooks

Many teams maintain a BOF pipeline: a packer, a signer or a Crystal Palace style spec runner. Phantom's inline execute hook intercepts the raw bytes of an operator BOF before the task is queued and can return replacement bytes.

The hook is installed from a script. It receives the object file as supplied, plus the packed arguments. It may pass a BOF through, rewrite it inline, or send it to an external transformer over JSON on stdin and stdout.

| Path | Use |
|---|---|
| Inline function | Small rewrites and per-agent routing |
| External transformer | Existing build tooling and spec runners |

Every transformed task records an input hash and an output hash, and the hook label appears in the task log. The pipeline stays visible in task history.

This is likened and adapted from Cobalt Strike hooks like `BEACON_INLINE_EXECUTE` which maps to Phantom's inline hook, while `PROCESS_INJECT_SPAWN` and `PROCESS_INJECT_EXPLICIT` map to Phantom's injection hooks. 

This lets a team keep its BOF pipeline instead of rebuilding it around a new framework.

![BOF before the inline execute transform](/assets/blog/tradecraft/phantom-beacon-inline-exec-transform0.png)

![BOF after the inline execute transform](/assets/blog/tradecraft/phantom-beacon-inline-exec-transform1.png)

---

## Linux

### 3. Seccomp-Notify Injection on Linux

Spectre, Phantom's Linux agent, supports shellcode injection through seccomp user notifications. The agent starts a target under a filter, then returns a shared object to the target's dynamic linker through `SECCOMP_IOCTL_NOTIF_ADDFD`.

The path avoids `ptrace`, `/proc/<pid>/mem` and `process_vm_writev`. The only artifact in the target is an anonymous `memfd`, and the shellcode arrives through an inherited file descriptor. The loader runs the payload inside the target before its main function.

Linux teams gain a modern injection primitive that leaves no file on disk and no suspended thread behind. It works on dynamically linked targets running a supported kernel, which covers most Linux services in production.

As we can see from the demonstration below, we got a callback by injecting a Linux implant shellcode into a target `/usr/bin/id`

![Seccomp-notify injection from the Spectre agent](/assets/blog/tradecraft/phantom-seccomp-inject.png)

> The technique is based on Outflank's [seccomp-notify-injection](https://github.com/outflanknl/seccomp-notify-injection).

### 4. Linux Sleep Masking

An agent that sleeps in the clear leaves its code and strings open to memory scanners for the entire sleep window. Our Windows agent offers multiple sleepmasking algorithms. In order to improve Linux evasion tradecraft, our Linux agent - Spectre masks itself also on every sleep.

With Spectre's `mask_beacon` enabled, the agent encrypts its executable image and any resident UDC2 module. Signature scans over the live image see ciphertext, and cross-process reads through `process_vm_readv` fail on protected pages.

![Spectre image and UDC2 module protected while sleeping](/assets/blog/tradecraft/phantom-spectre-sleepmasking2.png)

---

## Why This Matters

For a team evaluating a move, that continuity lowers the cost of switching. Existing injection BOFs, BOF pipelines and Linux tradecraft remain in use, and every action stays visible in task history.

Phantom is built for teams that want a capable framework without leaving their tradecraft behind.

---

## Request Access / Demo

Phantom is available under pre-release to vetted security professionals and teams. Access is subject to application, review and approval. Contact `phantom@herculessuite.io`

**Phantom by Hercules Suite**  
*Purpose-Built for Modern Tradecraft*
