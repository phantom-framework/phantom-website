# Inside Phantom: Serverless Architecture and Extensible Execution

## Introduction 

Access to advanced offensive security tooling, commercial frameworks and the resources needed to develop independent capabilities can be constrained by pricing, regional availability and most especially - licensing restrictions to the global south due to dual-use export controls. Phantom is part of our effort to address this gap by developing and maintaining a capable framework that can serve legitimate security professionals across emerging markets as well as established security industries worldwide.

> At the time of this publication, Phantom was still in its pre-release phase. Following months of closed alpha testing and continued development, Phantom has since progressed to v0.1. The capabilities and implementation details described in this article reflect the state of the framework at that time and should not be taken as a representation of the current release. Phantom has since evolved considerably, with expanded capabilities and significant engineering improvements beyond what is covered here.

---

## Phantom Kit Library

Phantom's extensibility is built around a collection of specialised development kits. Each kit provides the components, interfaces and tooling needed to customise execution, develop extensions, integrate infrastructure and expand the framework's capabilities.

| Kit | Description |
|---|---|
| **PostEx Kit** | A collection of post-exploitation extensions for Windows and Linux implants. Includes BOFs, DLLs, COFF modules and .NET components, alongside an **injection kit** and other reusable execution capabilities. |
| **Loader Kit** | A customisable loader development environment built around Phantom's User-Defined Reflective Loader (UDRL). Provides greater control over loader implementation, configuration and build workflows through developer-defined profiles and customisation. |
| **Resource Kit** | Provides tools for Stage 0 customisation and initial access workflows, allowing teams to tailor the framework's initial execution components to their deployment requirements. |
| **IaC Deploy Kit** | Infrastructure-as-Code tooling for configuring and deploying Phantom's serverless infrastructure and cloud-based communication relays. |
| **Plugin SDK** | Development SDK for building and integrating custom agents, protocols and framework extensions through Phantom's plugin interfaces. |
| **Channel Kit** | Development kit for creating custom User-Defined Communication Channel (UDC2) modules and their corresponding controllers, enabling teams to implement transport mechanisms tailored to their operational requirements. |


---

## Serverless Architecture and IaC Deploy Kit

One of the unique qualities of Phantom and the inspiration behind its name is its native serverless deployment architecture that separates agent communication from the teamserver through stateless relays. Agents check in through relay endpoints deployed as cloud functions or embedded local relay listeners.

The framwork ships with an **Infrastructure-as-Code (IaC) Deploy Kit** for building and deploying serverless communication channels across AWS, Azure, and GCP cloud environments.

![Phantom serverless network topology](/assets/blog/topology.svg)

### Architecture overview

| Component                   | Where it runs                                                   | What it does                                                                 |
| --------------------------- | --------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| **Relay**                   | Embedded in the teamserver or deployed as a cloud function      | Receives agent check-ins, stores incoming records and returns queued tasks   |
| **Database**                | Cloud-managed service, such as DynamoDB, Cosmos DB or Firestore | Stores agent data, inbound and outbound records, and task logs               |
| **Teamserver**              | Operator-controlled infrastructure                              | Polls the database, processes agent data and serves the web interface        |
| **Web UI**                  | Operator's browser                                              | Real-time and instantaneous push updates for all events. For managing agents and interacting with teamserver |
| **Agent (Eclipse/Spectre)** | Target environment                                              | Checks in through the configured relay endpoint                             |

>Embedded HTTP and DNS-over-HTTPS (DoH) listeners can run within the teamserver, while cloud-based deployments use the serverless relay architecture. In both configurations, the web interface remains within the operator environment, keeping the management plane separate from the agent-facing communication layer.

| Channel | Description |
|---|---|
| **HTTP** | HTTP-based agent communication. |
| **DNS over HTTPS** | DNS-related communication over HTTPS. |
| **TCP** | P2P TCP-based communication for internal network operations. |
| **SMB** | P2P SMB-based communication for internal network operations. |
| **UDC2 Modules** | Custom communication channels developed through Phantom's User-Defined Communication Channel interface. |
| **Cloud Relays** | Serverless communication infrastructure deployable across AWS, Google Cloud Platform and Microsoft Azure. |



---

## 1. User-Defined C2 Channels (UDC2): Introducing an ICMP Communication Channel

Different engagements may have different network requirements. A framework that supports only one fixed communication method can limit the flexibility available to an operator. Phantom addresses this through **User-Defined C2 Channels (UDC2)**.

UDC2 moves the communication transport into a resident channel module that can be integrated with an agent. The module defines the transport, while Phantom retains its existing teamserver, listener and relay infrastructure.

### Configuring the ICMP channel

Operators can write their own custom UDC2 module as BOFs. Our **UDC2 Kit** ships with a ICMP UDC2 Implementation that can be used as an example of how UDC2 works and how to write custom UDC2s. 

![UDC2 ICMP](/assets/blog/icmp-002.png)

The first step is to make the ICMP channel available to Phantom through its channel configuration interface. Create a new channel definition and select the ICMP module.

The channel definition associates the selected module with an existing listener and specifies the target platform and required channel configuration. 

![ICMP channel created](/assets/blog/icmp-003.png)

**Prepare the channel controller**

UDC2 uses a controller to coordinate communication between the agent and the existing listener infrastructure. We export controller configuration from the created ICMP channel and run it with the Phantom Channel Controller from the **Channel Kit**.  

![Phantom channel controller started with ICMP production controller configuration](/assets/blog/icmp-004.png)

**Load and activate the ICMP channel**

Phantom supports two ways to use UDC2: Embedded channel and Runtime hot-swap. 

Runtime hot-swapping is particularly useful when an existing agent is already active and the operator wants to introduce a different supported communication channel without rebuilding or redeploying that agent.

The operator instructs the teamserver to deliver the ICMP channel module to the selected agent. Once the module has been successfully loaded, it is activated. The controller handles the communication traffic.

![ICMP channel loaded and started with Phantom channel controller terminal](/assets/blog/icmp-007.png)

The final verification is to issue a normal, harmless agent task and confirm that the result is returned successfully. It verifies that the communication path remains functional after the transition.

---

## 2. RISC-V Bytecode VM Execution

BOF execution is useful, but not every task needs to be implemented and delivered as a BOF.  BOFs load COFF objects into private RX memory that memory scanners are purpose-built to find. VM scripts execute the same tasks through PAGE_READWRITE heap buffers where the bytecode never becomes executable code.

Phantom includes a **RISC-V bytecode virtual machine** that provides an alternative execution model for supported tasks.

Rather than requiring the operator to deliver a compiled object file for every operation, the VM allows tasks to be expressed as scripts using Phantom's VM instruction set. The teamserver handles assembly of the source into bytecode, while the agent's built-in VM runtime interprets the resulting instructions.

```
    Operator               Teamserver              Target
  .c/.vms source    ──>   bytecode (code+data)  ──>  execution
```

The VM gives operators an execution layer that EDR cannot signature. The VM execution model is designed around a single principle: bytecode is data, not code. The interpreter never allocates executable memory for VM scripts. Instead, a loop reads opcode bytes from a data buffer and dispatches operations inline. This has evasion benefits at every layer of the detection stack.

### Executing a system information script

Phantom ships with a collection of situational-awareness-based VM scripts discoverable in the RISC-V tab. 

![List of existing VM scripts for enumeration in the RISC-V tab](/assets/blog/risc-001.png)

Phantom's VM execution workflow is tied to the agent's tasking interface. The operator selects the agent that will receive the VM task and chooses the script to execute.

When the operator submits the script, Phantom's teamserver handles the assembly process.

The VM `.c` scripts is translated to small purpose-built assembly language (Operators can also write directly in the `.vms` assembly language if they chose) and then compiled into the bytecode and associated data required by the VM runtime. The resulting task is delivered to the selected agent, where the built-in interpreter processes the instruction stream.

![Execute bytecode](/assets/blog/risc-002.png)

Some tasks are suitable for BOF or Shellcode operations, while others can be expressed through the VM's instruction set. Having both options gives developers and operators more flexibility when deciding how a task should be implemented and executed.

The VM also provides a defined execution environment, including instruction handling, execution state and resource tracking. Its automatic cleanup of tracked allocations helps keep repeated script execution manageable.

It is not intended to replace every native execution mechanism. Complex tasks that require functionality outside the VM's supported instruction set may still be better suited to native extensions.

The value is having an additional execution model available within the same framework.

---

## 3. Post-Exploitation Execution

Beyond its RISC-V virtual machine, Phantom supports **BOF execution** across its Windows and Linux implants. Operators can execute **.NET Execution** via fork-and-run or inline CLR, **Shellcode Execution**, and **PowerShell** tradecraft via PowerPick fork-and-run or inline. With technique customization and AMSI/ETW bypass.

Together, these execution methods give operators flexibility in selecting an appropriate execution model for different post-exploitation requirements, while the framework's extension architecture allows additional capabilities to be developed and integrated.

![.NET execution via fork-and-run](/assets/blog/exec-001.png)

> Injection techniques such as Early Bird APC, Thread Hijacking, Section Mapping, and operator's own custom injection technique. 

---

## 4. Plugin SDK: Custom Agent Development

Phantom ships with a Plugin SDK that allows developers to build and integrate custom agents into the framework. Plugins run as separate processes and communicate with the Phantom Teamserver over JSON-RPC 2.0, using stdin/stdout for message exchange. This process-isolated architecture provides a defined interface for extending Phantom without requiring custom agents to be built directly into the core framework.

The SDK includes an example agent scaffold to help developers get started. It provides a complete, compiling reference implementation containing the protocol, builder, `manifest.json` for defining evasion properties, with `commands.js` for defining suppored comands, and black-box wire tests.

This gives developers a working foundation for implementing their own agents, and integrating custom functionality through Phantom's plugin interface.


---

## 5. User-Defined Reflective Loader (UDRL): Integrating Custom Loader Tooling

Payload generation is another area where security teams may have different requirements.

A team may need to use a particular compiler, support a specific output format or maintain its own loader implementation. Requiring every team to use one fixed loader and build process would limit that flexibility. Phantom addresses this through its **User-Defined Reflective Loader (UDRL)** framework.

This design allows developers to integrate their own build tooling and implementation choices into Phantom's payload generation workflow. e.g **Crystal Palace tooling**.

### Installing and using an example UDRL

The first part of the process is making the example UDRL profile and its corresponding builder available to the teamserver.

The **Loader Kit** provides the structure for defining a custom loader. The profile describes what the loader supports, while the builder provides the implementation responsible for producing the requested artifact.

An example UDRL ships with **Phantom-Loader-Kit**, installed into the directories configured for Phantom's loader kit and external builders. Once the installation is complete, Phantom can discover the loader definition and associate it with the external build implementation.

![Install UDRL using the Loader Kit v3 profile](/assets/blog/udrl-001.png)

After installation; The payload generator displays the available loader profiles that match the selected agent, architecture and supported output format.

The newly installed UDRL appears as an available loader option. 

![Installed UDRL available in loader selection](/assets/blog/udrl-003.png)

The operator does not need to manually invoke the external tooling. Phantom coordinates the request and passes the required build information to the associated builder.

The external builder processes the request using its configured tooling and returns the build result to Phantom. This provides a consistent integration point, while the developer retains control over the implementation and build tooling behind the loader.

**Validate the generated payload**

A successful build is an important, but it is not the same as validating the resulting artifact. Confirm that the agent establishes communication with Phantom. Once the agent checks in, the operator can verify that it is manageable through the existing interface and that normal tasking works as expected.

![Launched UDRL-executed implant](/assets/blog/udrl-005.png)


---

## 6. Runtime Comms Hot-Swap

Move a live HTTP agent to a different listener or comms profile without re-injection. The command is staged by the agent and applied at the top of the next task cycle, after the result that reports the change has already been sent with the old generation.

![Replace relay pool](/assets/blog/switch-001.jpeg)

Beacon traffic moved from local relay listener to a cloud relay listener:

![Live traffic change over-the-wire](/assets/blog/switch-002.jpeg)


---


## 7. Resource Kit & Scripted Web Delivery

Operators need control over how initial-access stage0 payloads are delivered. The **Resource Kit** allows modification of script templates so it can be customized, and extended. Its Scripted Web Delivery turns a stager into a short one-liner. This mirrors Cobalt Strike's Scripted Web Delivery workflow: the operator only pastes the cradle into a target shell. The teamserver hosts the deliverable on the listener and renders the stager's cradle against it.

---


## 8. OPSEC Features and Extension System

Beyond its communication and execution architecture, Phantom incorporates a range of OPSEC-focused capabilities designed to give operators greater control over execution behaviour, API interactions and operational workflows.

### OPSEC and Execution Features

- **Environmental guardrails:** Domain, username, hostname, working hours, working days, kill date. A failure triggers self-deletion. The agent only runs on intended targets.
- **Sandbox Evasion:** Safe self-deletes in Sandboxed environment.
- **Spoofed and Indirect Syscalls:** Applies call stack spoofing to selected API executions, alongside indirect syscall support.
- **BOF API Proxy:** Proxies BOF API calls to support spoofed call stacks and indirect syscall execution.
- **Sleep Obfuscation:** Multiple sleep obfuscation modes supported by Windows and Linux implants.
- **Call stack spoofing:** Supports clean, image-backed call stacks by architecture.
- **Heap Masking:** Masks heap contents during beacon sleep.
- **BOF Module Stomping:** Image-backed BOF execution mode.
- **HTTPS SNI Spoofing:** Supports customisation of the Server Name Indication used in HTTPS communications via Malleable profiles.
- **CDN Domain Fronting:** Supports CDN-based domain fronting configurations via Malleable profiles.

![SNI Spoofing for SNI filtered environment](/assets/blog/sni-001.png)

### Extensible Operator Scripting

Phantom includes a JavaScript-based extension scripting system inspired by the workflow flexibility of established red team scripting environments. It provides a sandboxed execution environment, an import system and typed command definitions, allowing developers to extend operator workflows without modifying the core framework. 

![Powerful Automation Scripting Engine with sandboxed execution](/assets/blog/ext-001.png)

The extension system supports:

- **Command Lifecycle Hooks:** Pre-hook argument parsing and post-hook operations for custom command behaviour.
- **Agent Automation:** Automating agent interactions and operational workflows.
- **BOF and VM Parameter Packing:** Preparing and passing parameters to BOF and bytecode VM operations.
- **Event Handling:** Responding to framework and agent events through custom scripts.
- **Teamserver Control:** Interacting with teamserver functionality through extensions.
- **Scheduled Jobs:** Defining and executing scheduled extension tasks.
- **Bulk Agent Operations:** Dispatching commands to multiple agents simultaneously.
- **Hot-Loadable Extension Packs:** Loading extension packs without rebuilding the framework, with platform and agent-type filtering.

> With Aggressor translation in development, that allows operators used to the Cobalt ecosystem to integrate their Aggressor scripts seamlessly without manually re-writing them.

---

### Why Phantom C2?

Different engagements introduce different constraints: endpoint controls, network segmentation, restricted egress, monitoring capabilities and infrastructure limitations. A workflow that works in one environment may be unsuitable in another.

This is why flexibility matters.

Communication methods, execution models, payload construction and operational infrastructure should not be rigid dependencies. They should be adaptable components that allow operators to make informed decisions based on the engagement.

At Hercules Suite, this is one of the principles guiding our development of Phantom.

We're building an **evasive adversary emulation framework** around configurable execution, extensible communication and developer-defined components, with the aim of giving authorised security teams greater control over how they approach engagements.

Modern tradecraft requires the flexibility to put them into practice.


---

## Request Access / Demo

These are a tiny subset of the capabilities of the framework. Additional features are being developed and tested. These capabilities provide operators with additional control. 

> At the time of this publication, Phantom was still in its pre-release phase. Following months of closed alpha testing and continued development, Phantom has since progressed to v0.1. The capabilities and implementation details described in this article reflect the state of the framework at that time and should not be taken as a representation of the current release. Phantom has since evolved considerably, with expanded capabilities and significant engineering improvements beyond what is covered here.

Access is controlled and sold exclusively to vetted security professionals and teams, subject to application, review and approval. Contact `phantom@herculessuite.io`

**Phantom by Hercules Suite**  
*Purpose-Built for Modern Tradecraft*


