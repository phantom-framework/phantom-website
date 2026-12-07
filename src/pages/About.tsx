import { useState, type ReactNode } from "react";
import { ArrowUpRight, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { siteConfig } from "@/lib/site-config";

function Eyebrow({ number, children }: { number: string; children: ReactNode }) {
  return (
    <p className="mb-6 flex items-center gap-3 text-[11px] uppercase font-mono text-muted-foreground">
      <span className="text-primary">{number}</span>
      <span className="h-px w-6 bg-border" />
      {children}
    </p>
  );
}

const reasons = [
  {
    title: "Access, not geography.",
    desc: "Addressing the barriers faced by legitimate security teams in underserved markets.",
  },
  {
    title: "Independently developed.",
    desc: "Built by Hercules Suite, rather than depending on access to restricted commercial products.",
  },
  {
    title: "A regional perspective.",
    desc: "Developed with the needs of practitioners across Africa and the wider Global South in mind.",
  },
  {
    title: "Professional by purpose.",
    desc: "Intended for authorised security assessments, adversary emulation and red team engagements.",
  },
];

export default function About() {
  const [herculesFailed, setHerculesFailed] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a className="skip-link" href="#why-phantom">
        Skip to content
      </a>
      <SiteHeader />

      <main className="pt-[72px]">
        <section className="relative overflow-hidden border-b border-border">
          <div className="absolute inset-0 abstract-grid opacity-40 pointer-events-none" />
          <div className="site-container relative py-16 md:py-24">
            <p className="mb-6 flex items-center gap-3 text-[11px] uppercase font-mono text-muted-foreground">
              <span className="h-1.5 w-1.5 bg-primary" />
              PHANTOM / ABOUT
            </p>
            <h1 className="hero-title max-w-[760px]">
              Why Phantom.
              <br />
              <span className="text-muted-foreground">
                Built responsibly for authorised operations.
              </span>
            </h1>
            <p className="mt-7 max-w-[560px] text-[15px] leading-[1.8] text-muted-foreground">
              The thinking behind Phantom C2, the standards we hold operators to,
              and the company that builds it.
            </p>
          </div>
        </section>

        <section id="why-phantom" className="section-space border-b border-border hatch-band">
          <div className="site-container">
            <Eyebrow number="01">Why Phantom</Eyebrow>
            <h2 className="section-title max-w-[600px]">
              Closing the Access Gap.
              <br />
              <span className="text-muted-foreground">Expanding Offensive Security.</span>
            </h2>
            <div className="mt-12 grid md:grid-cols-2 gap-x-16 gap-y-8">
              {reasons.map((reason, i) => (
                <div key={reason.title} className="border-t border-border pt-6 flex gap-5">
                  <span className="text-[11px] font-mono text-primary mt-1">0{i + 1}</span>
                  <div>
                    <h3 className="text-[16px] mb-3">{reason.title}</h3>
                    <p className="text-[13px] text-muted-foreground leading-[1.8] max-w-[400px]">
                      {reason.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="security" className="section-space border-b border-border">
          <div className="site-container">
            <Eyebrow number="02">Security &amp; responsible use</Eyebrow>
            <div className="grid md:grid-cols-2 gap-10 md:gap-20">
              <div>
                <ShieldCheck className="h-8 w-8 text-primary mb-6" strokeWidth={1.25} />
                <h2 className="section-title">Built for Authorised Security Operations.</h2>
                <p className="mt-6 text-[14px] text-muted-foreground leading-[1.85]">
                  Phantom C2 is intended and sold for legitimate security testing and
                  authorised red team engagements.{" "}
                  {siteConfig.access.authorisedUseOnly &&
                    "Use only on systems you own or have explicit permission to assess."}
                </p>
                {siteConfig.access.approvalRequired && (
                  <p className="mt-5 border-l-2 border-primary pl-5 text-[13px] leading-[1.8]">
                    Access is subject to appropriate vetting and approval. Unauthorised
                    use is not permitted.
                  </p>
                )}
              </div>
              <div>
                <p className="text-[11px] font-mono uppercase text-muted-foreground mb-5">
                  Policy &amp; documentation / forthcoming
                </p>
                {[
                  "Access restrictions",
                  "Customer verification",
                  "Acceptable use",
                  "Operator accountability",
                  "Security documentation",
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-center justify-between gap-3 border-t border-border py-4"
                  >
                    <span className="text-[13px]">{item}</span>
                    <span className="text-[10px] text-muted-foreground">Published</span>
                  </div>
                ))}
                <p className="mt-4 text-[11px] text-muted-foreground leading-relaxed">
                  Policy &amp; Documentations.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="hercules" className="section-space border-b border-border">
          <div className="site-container">
            <Eyebrow number="03">The company behind Phantom</Eyebrow>
            <div className="grid md:grid-cols-2 gap-10 md:gap-20">
              <div>
                {siteConfig.assets.herculesLogo && !herculesFailed ? (
                  <img
                    src={siteConfig.assets.herculesLogo}
                    alt="Hercules Suite"
                    loading="lazy"
                    className="mb-8 h-12 max-w-[220px] object-contain"
                    onError={() => setHerculesFailed(true)}
                  />
                ) : (
                  <p className="mb-6 text-[12px] font-semibold uppercase text-muted-foreground">
                    Hercules Suite
                  </p>
                )}
                <h2 className="section-title">Built by Hercules Suite.</h2>
              </div>

              <div>
                <p className="text-[14px] text-muted-foreground leading-[1.85]">
                  Hercules Suite is the cybersecurity technology company behind Phantom
                  C2. Phantom is a distinct product within its portfolio, developed and
                  maintained by Hercules Suite.
                </p>
                <p className="mt-5 text-[14px] text-muted-foreground leading-[1.85]">
                  Its mission: make advanced offensive and defensive security capabilities
                  more accessible to legitimate practitioners, particularly across Africa
                  and other underserved markets.
                </p>
                <a
                  href="https://app.herculessuite.io"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex items-center gap-2 text-[13px] font-medium text-foreground transition-colors hover:text-primary"
                >
                  About Hercules Suite
                  <ArrowUpRight size={14} />
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
