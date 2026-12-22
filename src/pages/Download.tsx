import { useState, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  Cpu,
  FileKey2,
  Lightbulb,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import { Link } from "react-router-dom";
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

const RELEASE_KEY_ID = "rel-2026-01";
const RELEASE_PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MCowBQYDK2VwAyEAiixw/sUEujFcRrlszXjbiR0JcKuDkaUapMWa6zQ9EBs=
-----END PUBLIC KEY-----`;
const RELEASE_PUBLIC_KEY_RAW =
  "iixw/sUEujFcRrlszXjbiR0JcKuDkaUapMWa6zQ9EBs=";

const manualSections = [
  {
    icon: BookOpen,
    title: "Usage Manual",
    description:
      "A walkthrough of installation, teamserver configuration, operator workflows and day-to-day use of the platform, structured so new operators can get productive quickly.",
  },
  {
    icon: Cpu,
    title: "Technical Specifications",
    description:
      "Detailed coverage of the architecture, agent capabilities, extension points and system requirements, so you can map Phantom to your environment and engagement requirements.",
  },
  {
    icon: Lightbulb,
    title: "Tips & Best Practices",
    description:
      "Practical guidance from our engineers on operating Phantom safely and effectively, helping you get the most out of the framework during authorised assessments.",
  },
];

function CopyField({
  label,
  value,
  mono = true,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="border border-border bg-card">
      <div className="flex items-center justify-between gap-4 border-b border-border px-4 py-2.5">
        <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-muted-foreground">
          {label}
        </span>
        <button
          type="button"
          onClick={copy}
          className="text-[11px] text-muted-foreground transition-colors hover:text-foreground"
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre
        className={`overflow-x-auto px-4 py-4 text-[12px] leading-[1.7] text-foreground ${
          mono ? "font-mono" : ""
        }`}
      >
        {value}
      </pre>
    </div>
  );
}

export default function Download() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="pt-[72px]">
        <section className="relative overflow-hidden border-b border-border">
          <div className="absolute inset-0 abstract-grid pointer-events-none opacity-40" />
          <div className="site-container relative py-16 md:py-24">
            <Eyebrow number="01">Download</Eyebrow>
            <h1 className="max-w-[760px] text-4xl font-medium leading-[1.1] md:text-6xl">
              Private Distribution.
              <br />
              <span className="text-muted-foreground">Verified Releases.</span>
            </h1>
            <p className="mt-7 max-w-[600px] text-[14px] leading-[1.9] text-muted-foreground md:text-[15px]">
              Phantom builds are prepared privately for licensed customers
              and are not offered as public downloads. To request access to the
              distribution package, contact us at{" "}
              <a
                href={`mailto:${siteConfig.contactEmail}`}
                className="text-foreground underline decoration-border underline-offset-4 hover:text-primary"
              >
                {siteConfig.contactEmail}
              </a>
              .
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Button asChild className="h-11 rounded-sm px-5 text-[13px]">
                <a href={accessRequestHref()}>
                  <Mail className="h-4 w-4" />
                  Request Access
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                className="h-11 rounded-sm px-5 text-[13px]"
              >
                <a href="#release-key">
                  <FileKey2 className="h-4 w-4" />
                  Release Public Key
                </a>
              </Button>
            </div>
          </div>
        </section>

        <section className="section-space border-b border-border">
          <div className="site-container">
            <div className="grid gap-10 md:grid-cols-3">
              <article className="border border-border bg-card p-6">
                <Mail className="h-5 w-5 text-primary" />
                <h2 className="mt-5 text-lg font-medium">1. Contact Us</h2>
                <p className="mt-3 text-[13px] leading-[1.8] text-muted-foreground">
                  Email us at{" "}
                  <a
                    href={`mailto:${siteConfig.contactEmail}`}
                    className="text-foreground hover:text-primary"
                  >
                    {siteConfig.contactEmail}
                  </a>{" "}
                  to start the approval process and confirm the licence that
                  fits your team.
                </p>
              </article>

              <article className="border border-border bg-card p-6">
                <LockKeyhole className="h-5 w-5 text-primary" />
                <h2 className="mt-5 text-lg font-medium">
                  2. Receive Your Package
                </h2>
                <p className="mt-3 text-[13px] leading-[1.8] text-muted-foreground">
                  Once approved, we deliver your watermarked release tarball
                  along with its signed manifest, checksums and activation
                  credentials through a private channel.
                </p>
              </article>

              <article className="border border-border bg-card p-6">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <h2 className="mt-5 text-lg font-medium">3. Verify &amp; Install</h2>
                <p className="mt-3 text-[13px] leading-[1.8] text-muted-foreground">
                  Verify the signature and checksum before extracting, then
                  follow the offline field manual to activate your teamserver.
                </p>
              </article>
            </div>
          </div>
        </section>

        <section id="release-key" className="section-space border-b border-border">
          <div className="site-container">
            <div className="grid gap-10 md:grid-cols-[1fr_1.35fr] md:gap-16">
              <div>
                <Eyebrow number="02">Release Integrity</Eyebrow>
                <h2 className="section-title max-w-[420px]">
                  Our Release Signing Key.
                </h2>
                <p className="mt-6 text-[14px] leading-[1.85] text-muted-foreground">
                  Release metadata and checksums are signed with our Ed25519
                  release key. Both the PEM and raw base64 forms below refer to
                  the same public key, identified by the key ID{" "}
                  <span className="font-mono text-[12px] text-foreground">
                    {RELEASE_KEY_ID}
                  </span>
                  .
                </p>
                <p className="mt-4 text-[13px] leading-[1.85] text-muted-foreground">
                  Public keys are safe to share and cannot be used to sign
                  releases. Private signing keys never leave our infrastructure
                  and are never included in any distribution.
                </p>
                <p className="mt-6 flex items-start gap-2 text-[12px] leading-[1.7] text-muted-foreground">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  Use this key to validate the authenticity of a Phantom
                  release delivered to your organisation.
                </p>
              </div>

              <div className="space-y-4">
                <CopyField label="Key ID" value={RELEASE_KEY_ID} />
                <CopyField
                  label="Public key (PEM, Ed25519)"
                  value={RELEASE_PUBLIC_KEY_PEM}
                />
                <CopyField
                  label="Public key (raw base64)"
                  value={RELEASE_PUBLIC_KEY_RAW}
                />

                <div className="border border-border bg-card p-5">
                  <div className="flex items-center gap-2">
                    <Terminal className="h-4 w-4 text-primary" />
                    <h3 className="text-sm font-medium">
                      Verify a release tarball
                    </h3>
                  </div>
                  <p className="mt-3 text-[12px] leading-[1.8] text-muted-foreground">
                    Save the PEM key above as{" "}
                    <span className="font-mono text-foreground">
                      rel-2026-01.pub.pem
                    </span>{" "}
                    and pass it to the verification helper shipped with the
                    release:
                  </p>
                  <pre className="mt-4 overflow-x-auto border border-border bg-background px-4 py-3 font-mono text-[11px] leading-[1.7] text-muted-foreground">
{`scripts/verify-release-tarball.sh \\
  phantom-c2-0.1.0-linux-amd64.tar.gz \\
  --pubkey rel-2026-01.pub.pem`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="documentation" className="section-space">
          <div className="site-container">
            <div className="grid gap-10 md:grid-cols-[1fr_1.35fr] md:gap-16">
              <div>
                <Eyebrow number="03">Offline Documentation</Eyebrow>
                <h2 className="section-title max-w-[400px]">
                  Your Field Manual, Included.
                </h2>
                <p className="mt-6 text-[14px] leading-[1.85] text-muted-foreground">
                  Every distribution ships with an offline documentation bundle.
                  Open{" "}
                  <span className="font-mono text-[12px] text-foreground">
                    Phantom-Field-Manual.pdf
                  </span>{" "}
                  from your downloaded package for the full guide.
                </p>
                <p className="mt-4 text-[13px] leading-[1.85] text-muted-foreground">
                  Questions or need a demo? Reach us at{" "}
                  <a
                    href={`mailto:${siteConfig.contactEmail}`}
                    className="text-foreground hover:text-primary"
                  >
                    {siteConfig.contactEmail}
                  </a>{" "}
                  or our Slack channel. Use of Phantom is governed by our{" "}
                  <Link
                    to="/legal?doc=eula"
                    className="text-foreground underline decoration-border underline-offset-4 hover:text-primary"
                  >
                    EULA
                  </Link>
                  .
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                {manualSections.map((item) => {
                  const Icon = item.icon;
                  return (
                    <article
                      key={item.title}
                      className="flex flex-col border border-border bg-card p-5"
                    >
                      <Icon className="h-5 w-5 text-primary" />
                      <h3 className="mt-4 text-sm font-medium">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-[12px] leading-[1.75] text-muted-foreground">
                        {item.description}
                      </p>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
