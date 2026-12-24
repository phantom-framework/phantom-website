import { type ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, Fingerprint, Globe2, Headphones, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductVisual } from "@/components/ProductVisual";
import { accessRequestHref, siteConfig } from "@/lib/site-config";
import { CapabilityComparison } from "@/components/CapabilityComparison";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

function AccessButton({ outline = false, children = "Request Access" }: { outline?: boolean; children?: ReactNode }) {
  return <Button asChild variant={outline ? "outline" : "default"} className="rounded-sm h-11 px-5 text-[13px] group"><a href={accessRequestHref()}>{children}<ArrowUpRight className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></a></Button>;
}
function Eyebrow({ number, children }: { number: string; children: ReactNode }) {
  return <p className="mb-6 flex items-center gap-3 text-[11px] uppercase font-mono text-muted-foreground"><span className="text-primary">{number}</span><span className="h-px w-6 bg-border" />{children}</p>;
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a className="skip-link" href="#overview">Skip to content</a>
      <SiteHeader />

      <main>
        <section id="overview" className="hero-section relative overflow-hidden pt-[72px]">
          <div className="hero-scene absolute inset-0" aria-hidden="true">
            <div className="scene-grid absolute inset-0" />
            <div className="hero-geometry absolute">
            <video
             className="w-full h-full object-contain"
             autoPlay
             muted
             loop
             playsInline
             preload="metadata"
             >
             <source src="/assets/product/phantom-demo.mp4" type="video/mp4" />
            </video>
            </div>
          </div>
          <div className="site-container relative pointer-events-none py-16 md:py-24">
            <div className="relative max-w-[650px]">
              <p className="flex items-center gap-2 text-[11px] font-mono text-muted-foreground mb-7"><span className="h-1.5 w-1.5 bg-primary" /> EVASION-CAPABLE. RELAY-FIRST.</p>
              <div className="mb-5 flex flex-wrap items-center gap-3"><p className="text-[15px] font-semibold uppercase">Phantom <span className="text-primary">C2</span></p><span className="inline-flex items-center gap-1.5 rounded-sm border border-primary/40 bg-primary/10 px-2 py-1 font-mono text-[10px] uppercase tracking-[0.08em] text-primary"><span className="h-1.5 w-1.5 bg-primary" aria-hidden="true" />v0.1 [ATHENA] Release</span></div>
              <h1 className="hero-title">Adversarial Emulation Framework.<br /><span className="text-muted-foreground">Built for the Teams<br className="hidden sm:block" /> That Need It.</span></h1>
              <p className="mt-7 text-[15px] leading-[1.8] max-w-[490px] text-muted-foreground">Two native deployment modes. Relay mode keeps the teamserver unexposed: relays run as stateless functions on AWS, Azure, or GCP, or as an embedded local relay. Direct mode runs traditional agent-facing listeners straight from the teamserver, for operators who prefer the familiar model. Every layer, from transport to loader to agent, is operator-extensible through drop-in kits and plugins, with no server changes required.</p>
              <div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-4"><AccessButton /><Button asChild variant="ghost" className="h-11 px-2 text-[13px] group"><a href="#introducing">Explore Phantom<ArrowRight className="group-hover:translate-x-1 transition-transform" /></a></Button></div>
              <p className="mt-6 text-[11px] text-muted-foreground">A Hercules Suite product. <span className="mx-2 text-border">/</span> For authorised security operations.</p>
            </div>
          </div>
          <div className="site-container relative pb-8">
            <ul className="grid grid-cols-2 gap-3 border-t border-border pt-5 font-mono text-[11px] uppercase tracking-[0.08em] text-muted-foreground sm:grid-cols-5">
              <li>Windows + Linux agents</li>
              <li>EDR evasion stack</li>
              <li>Three clouds, one lifecycle</li>
              <li>UDC2 custom channels</li>
              <li>Plugin SDK</li>
            </ul>
          </div>
        </section>

        <section className="border-y border-border">
          <div className="site-container py-6 flex flex-wrap items-center justify-between gap-5 text-[12px] text-muted-foreground"><span className="text-foreground font-medium">Built for legitimate security practitioners at fair pricing</span><span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" />Authorised operations</span><span className="flex items-center gap-2"><Globe2 className="h-4 w-4 text-info" />Global South perspective</span><span className="flex items-center gap-2"><Fingerprint className="h-4 w-4" />Evasion focused</span><span className="flex items-center gap-2"><Headphones className="h-4 w-4 text-primary" />24/7 support</span></div>
        </section>

        <section id="access-gap" className="section-space border-b border-border">
          <div className="site-container"><Eyebrow number="01">The access gap</Eyebrow><div className="grid md:grid-cols-2 gap-10 md:gap-20"><h2 className="section-title max-w-[440px]">The Offensive Security Gap Is Real.</h2><div className="space-y-5 text-[14px] text-muted-foreground leading-[1.85]"><p>Commercial red team and post-exploitation frameworks are not equally accessible worldwide. Export controls and restrictions on dual-use technologies can create additional barriers for legitimate security teams in the Global South.</p><p>The result is an uneven landscape: practitioners may struggle to access the same calibre of tooling as their counterparts in more established markets.</p><p className="text-foreground border-l-2 border-primary pl-5">Phantom C2 was created in response to this gap. A purpose-built alternative, built for legitimate security work.</p><p className="text-[11px]">All access and use remain subject to applicable laws and regulatory requirements.</p></div></div></div>
        </section>

        <section id="introducing" className="section-space border-b border-border">
          <div className="site-container"><Eyebrow number="02">Introducing Phantom</Eyebrow><div className="grid md:grid-cols-2 gap-8 md:gap-20 items-start"><h2 className="section-title max-w-[480px]">Purpose-Built for Modern Tradecraft.</h2><p className="text-[14px] text-muted-foreground leading-[1.85]">Phantom is a highly customizable and extensible adversarial emulation framework designed from an OPSEC-first perspective. It natively supports two deployment modes. In relay mode the teamserver has no agent-facing port: relays are stateless cloud functions on AWS, Azure, or GCP, or an embedded local relay, so there are no redirectors to build and no public infrastructure to stand up. In direct mode, traditional agent-facing listeners are hosted directly by the teamserver, the familiar model, whenever an operator chooses it over relays. Both agents ship with an EDR evasion stack built through the call path: BeaconGate call routing and stack frames, direct and indirect syscalls, AMSI/ETW bypass, module stomping, heap masking, and sleep obfuscation on Windows and Linux.</p></div><ProductVisual /><div className="mt-6 flex flex-wrap gap-x-6 gap-y-3 text-[11px] text-muted-foreground">{["Professional red teams", "Penetration testing companies", "Enterprise security teams", "Managed security providers", "Authorised security researchers"].map(audience => <span key={audience} className="flex items-center gap-2"><Check className="h-3 w-3 text-primary" />{audience}</span>)}</div></div>
        </section>

        <CapabilityComparison />

        <section id="request-access" className="section-space relative overflow-hidden hatch-band">
          <div className="site-container text-center relative"><p className="mb-6 text-[11px] font-mono text-primary uppercase">Independent technology. Legitimate purpose.</p><h2 className="section-title">Ready to Explore Phantom C2?</h2><p className="mx-auto mt-6 max-w-[520px] text-[14px] leading-[1.85] text-muted-foreground">Phantom C2 has left pre-release and is now shipping as v0.1, available and sold exclusively to vetted organisations and security professionals conducting authorised security operations.</p><div className="mt-8"><AccessButton /></div><a href={`mailto:${siteConfig.contactEmail}`} className="mt-5 inline-block text-[12px] text-muted-foreground hover:text-foreground transition-colors">{siteConfig.contactEmail}</a></div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
