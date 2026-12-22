import { type ReactNode } from "react";
import { ArrowUpRight, Check, Mail } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { accessRequestHref, siteConfig } from "@/lib/site-config";

function Eyebrow({ number, children }: { number: string; children: ReactNode }) {
  return (
    <p className="mb-6 flex items-center gap-3 text-[11px] font-mono uppercase text-muted-foreground">
      <span className="text-primary">{number}</span>
      <span className="h-px w-6 bg-border" />
      {children}
    </p>
  );
}

const licenses = [
  {
    name: "Single User License",
    price: "1000",
    audience: "One named operator",
    description:
      "For individual security practitioners and independent researchers running authorised assessments from a single operator workstation.",
    features: [
      "One named operator seat",
      "Full Phantom C2 platform, including all agents and extensions",
      "Offline field manual and technical documentation",
      "Release updates and email support",
    ],
  },
  {
    name: "Multi User License",
    price: "1000",
    audience: "Small teams and collaborative engagements",
    description:
      "For security teams that need several operators working from the same teamserver across shared engagements and infrastructure.",
    features: [
      "Multiple operator seats under one license",
      "Full Phantom C2 platform, including all agents and extensions",
      "Offline field manual and technical documentation",
      "Release updates and priority email support",
    ],
  },
];

export default function Pricing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="pt-[72px]">
        <section className="relative overflow-hidden border-b border-border">
          <div className="absolute inset-0 abstract-grid pointer-events-none opacity-40" />
          <div className="site-container relative py-16 md:py-24">
            <Eyebrow number="01">Licensing</Eyebrow>
            <h1 className="max-w-[760px] text-4xl font-medium leading-[1.1] md:text-6xl">
              Simple Pricing.
              <br />
              <span className="text-muted-foreground">Built for Real Teams.</span>
            </h1>
            <p className="mt-7 max-w-[560px] text-[14px] leading-[1.9] text-muted-foreground md:text-[15px]">
              Phantom C2 is licensed to vetted organisations and security
              professionals for authorised security operations. Choose the
              licence that fits how your team works.
            </p>
          </div>
        </section>

        <section className="section-space border-b border-border">
          <div className="site-container">
            <div className="grid gap-8 md:grid-cols-2">
              {licenses.map((license) => (
                <article
                  key={license.name}
                  className="flex flex-col border border-border bg-card p-8 md:p-10"
                >
                  <p className="text-[11px] font-mono uppercase tracking-[0.08em] text-primary">
                    {license.audience}
                  </p>
                  <h2 className="mt-4 text-2xl font-medium">{license.name}</h2>
                  <p className="mt-4 text-[13px] leading-[1.85] text-muted-foreground">
                    {license.description}
                  </p>

                  <div className="mt-8 flex items-baseline gap-2 border-t border-border pt-8">
                    <span className="text-4xl font-medium tracking-tight">
                      ${license.price}
                    </span>
                    <span className="text-[12px] font-mono uppercase text-muted-foreground">
                      USD
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    One-time licence fee
                  </p>

                  <ul className="mt-8 flex-1 space-y-3">
                    {license.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-3 text-[13px] leading-[1.6] text-muted-foreground"
                      >
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        {feature}
                      </li>
                    ))}
                  </ul>

                  <Button
                    asChild
                    className="mt-10 h-11 w-full rounded-sm text-[13px]"
                  >
                    <a href={accessRequestHref()}>
                      Request License
                      <ArrowUpRight />
                    </a>
                  </Button>
                </article>
              ))}
            </div>

            <div className="mt-12 flex flex-col gap-4 border border-border bg-card/40 p-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <p className="text-[13px] leading-[1.7] text-muted-foreground">
                  All licences are subject to review and the Phantom C2 End
                  User Licence Agreement. Contact us at{" "}
                  <a
                    href={`mailto:${siteConfig.contactEmail}`}
                    className="text-foreground underline decoration-border underline-offset-4 hover:text-primary"
                  >
                    {siteConfig.contactEmail}
                  </a>{" "}
                  to begin the approval process.
                </p>
              </div>
              <Button
                asChild
                variant="outline"
                className="h-11 shrink-0 rounded-sm px-5 text-[13px]"
              >
                <a href="/legal?doc=eula">Read the EULA</a>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
