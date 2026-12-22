import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PhantomBrand } from "@/components/PhantomBrand";
import { accessRequestHref } from "@/lib/site-config";

const anchors = [
  { label: "Overview", href: "/#overview" },
  { label: "Comparison", href: "/#comparison" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/95 backdrop-blur-md">
      <div className="site-container flex h-[72px] items-center justify-between gap-4">
        <Link to="/" aria-label="Phantom C2 home">
          <PhantomBrand />
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden lg:flex items-center gap-6"
        >
          {anchors.map((item) => (
            <Button
              key={item.label}
              asChild
              variant="link"
              className="p-0 h-auto text-[12px] font-normal text-muted-foreground hover:text-foreground hover:no-underline"
            >
              <a href={item.href}>{item.label}</a>
            </Button>
          ))}

          <Button
            asChild
            variant="link"
            className="p-0 h-auto text-[12px] font-normal text-muted-foreground hover:text-foreground hover:no-underline"
          >
            <Link to="/about">About</Link>
          </Button>

          <Button
            asChild
            variant="link"
            className="p-0 h-auto text-[12px] font-normal text-muted-foreground hover:text-foreground hover:no-underline"
          >
            <Link to="/pricing">Pricing</Link>
          </Button>

          <Button
            asChild
            variant="link"
            className="p-0 h-auto text-[12px] font-normal text-muted-foreground hover:text-foreground hover:no-underline"
          >
            <Link to="/documentation">Documentation</Link>
          </Button>

          <Button
            asChild
            variant="link"
            className="p-0 h-auto text-[12px] font-normal text-muted-foreground hover:text-foreground hover:no-underline"
          >
            <Link to="/download">Download</Link>
          </Button>

          <Button
            asChild
            variant="link"
            className="p-0 h-auto text-[12px] font-medium text-foreground hover:no-underline"
          >
            <Link to="/blog">Blog</Link>
          </Button>
        </nav>

        <div className="flex items-center gap-2">
          <Button
            asChild
            variant="outline"
            className="hidden sm:inline-flex rounded-sm h-11 px-5 text-[13px]"
          >
            <a href={accessRequestHref()}>
              Request Access
              <ArrowUpRight />
            </a>
          </Button>

          <Button
            className="lg:hidden"
            variant="ghost"
            size="icon"
            aria-label={menuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={menuOpen}
            aria-controls="site-mobile-navigation"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            {menuOpen ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="site-mobile-navigation"
          aria-label="Mobile navigation"
          className="lg:hidden border-t border-border site-container py-4 flex flex-col gap-1"
        >
          {anchors.map((item) => (
            <Button
              key={item.label}
              asChild
              variant="ghost"
              className="justify-start"
              onClick={() => setMenuOpen(false)}
            >
              <a href={item.href}>{item.label}</a>
            </Button>
          ))}

          <Button
            asChild
            variant="ghost"
            className="justify-start"
            onClick={() => setMenuOpen(false)}
          >
            <Link to="/about">About</Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            className="justify-start"
            onClick={() => setMenuOpen(false)}
          >
            <Link to="/pricing">Pricing</Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            className="justify-start"
            onClick={() => setMenuOpen(false)}
          >
            <Link to="/documentation">Documentation</Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            className="justify-start"
            onClick={() => setMenuOpen(false)}
          >
            <Link to="/download">Download</Link>
          </Button>

          <Button
            asChild
            variant="ghost"
            className="justify-start text-primary"
            onClick={() => setMenuOpen(false)}
          >
            <Link to="/blog">Blog</Link>
          </Button>

          <div className="mt-3">
            <Button
              asChild
              className="rounded-sm"
              onClick={() => setMenuOpen(false)}
            >
              <a href={accessRequestHref()}>Request Access</a>
            </Button>
          </div>
        </nav>
      )}
    </header>
  );
}
