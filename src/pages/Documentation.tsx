import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  Cpu,
  FileText,
  HelpCircle,
  Lightbulb,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { Link } from "react-router-dom";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/lib/site-config";

function Eyebrow({ number, children }: { number: string; children: ReactNode }) {
  return (
    <p className="mb-6 flex items-center gap-3 text-[11px] font-mono uppercase text-muted-foreground">
      <span className="text-primary">{number}</span>
      <span className="h-px w-6 bg-border" />
      {children}
    </p>
  );
}

const sections = [
  {
    icon: BookOpen,
    title: "User Manual",
    description:
      "A walkthrough of installation, teamserver configuration, operator workflows and day-to-day use of the platform, structured so new operators can get productive quickly.",
  },
  {
    icon: Cpu,
    title: "Technical Specifications",
    description:
      "Detailed coverage of the architecture, agent capabilities, extension points and system requirements, so you can map Phantom C2 to your environment and engagement requirements.",
  },
  {
    icon: HelpCircle,
    title: "Frequently Asked Questions",
    description:
      "Short answers to the questions we hear most often around deployment, licensing, networking and troubleshooting — designed as a quick reference when you need an answer now.",
  },
  {
    icon: Lightbulb,
    title: "Tips & Best Practices",
    description:
      "Practical guidance from our engineers on operating Phantom C2 safely and effectively, helping you get the most out of the framework during authorised assessments.",
  },
];

export default function Documentation() {
  const [copied, setCopied] = useState(false);

  async function copyEmail() {
    try {
      await navigator.clipboard.writeText(siteConfig.contactEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="pt-[72px]">
        <section className="relative overflow-hidden border-b border-border">
          <div className="absolute inset-0 abstract-grid pointer-events-none opacity-40" />
          <div className="site-container relative py-16 md:py-24">
            <Eyebrow number="01">Documentation</Eyebrow>
            <h1 className="max-w-[760px] text-4xl font-medium leading-[1.1] md:text-6xl">
              Everything You Need.
              <br />
              <span className="text-muted-foreground">Available Offline.</span>
            </h1>
            <p className="mt-7 max-w-[600px] text-[14px] leading-[1.9] text-muted-foreground md:text-[15px]">
              A complete offline documentation bundle ships with every Phantom
              C2 distribution. It is written to help you understand the
              platform in depth — from first setup through advanced tradecraft
              — without depending on an internet connection.
            </p>
          </div>
        </section>

        <section className="section-space border-b border-border">
          <div className="site-container">
            <div className="grid gap-10 md:grid-cols-[1fr_1.4fr] md:gap-20">
              <div>
                <Eyebrow number="02">What&apos;s Inside</Eyebrow>
                <h2 className="section-title max-w-[420px]">
                  A Field Manual Built for Operators.
                </h2>
                <p className="mt-6 text-[14px] leading-[1.85] text-muted-foreground">
                  The offline package is organised into four core parts so you
                  can move from onboarding to advanced usage at your own pace.
                </p>
                <p className="mt-4 text-[13px] leading-[1.85] text-muted-foreground">
                  Open{" "}
                  <span className="font-mono text-[12px] text-foreground">
                    Phantom-Field-Manual.pdf
                  </span>{" "}
                  from your downloaded distribution to access the full manual
                  and its supporting chapters.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {sections.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.title}
                      className="flex flex-col border border-border bg-card p-6"
                    >
                      <Icon className="h-5 w-5 text-primary" />
                      <h3 className="mt-5 text-base font-medium">
                        {item.title}
                      </h3>
                      <p className="mt-3 text-[13px] leading-[1.8] text-muted-foreground">
                        {item.description}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <section className="section-space border-b border-border">
          <div className="site-container">
            <div className="grid gap-8 border border-border bg-card/40 p-8 md:grid-cols-2 md:p-12">
              <div>
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-medium">Licence Agreement</h2>
                </div>
                <p className="mt-4 text-[13px] leading-[1.85] text-muted-foreground">
                  Use of Phantom C2 is governed by our End User Licence
                  Agreement. Please review it before deploying the platform in
                  your environment.
                </p>
                <Button
                  asChild
                  variant="outline"
                  className="mt-6 h-11 rounded-sm px-5 text-[13px]"
                >
                  <Link to="/legal?doc=eula">View the EULA</Link>
                </Button>
              </div>

              <div>
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-primary" />
                  <h2 className="text-xl font-medium">Support &amp; Demo</h2>
                </div>
                <p className="mt-4 text-[13px] leading-[1.85] text-muted-foreground">
                  Questions about the documentation, a product demo, or your
                  licence? Reach us by email or through our Slack channel and
                  we&apos;ll be glad to help.
                </p>
                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <Button asChild className="h-11 rounded-sm px-5 text-[13px]">
                    <a href={`mailto:${siteConfig.contactEmail}`}>
                      <Mail className="h-4 w-4" />
                      {siteConfig.contactEmail}
                    </a>
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 rounded-sm px-4 text-[12px]"
                    onClick={copyEmail}
                  >
                    {copied ? (
                      <>
                        <Check className="h-4 w-4 text-primary" />
                        Copied
                      </>
                    ) : (
                      "Copy email"
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
