import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { PhantomBrand } from "@/components/PhantomBrand";

const footerLinks = [
  { label: "Overview", href: "/#overview" },
  { label: "Responsible Use", href: "/about#security" },
  { label: "Contact", href: "/#request-access" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="site-container py-10">
        <div className="flex flex-col md:flex-row justify-between gap-8">
          <Link to="/" aria-label="Phantom C2 home">
            <PhantomBrand />
          </Link>

          <nav
            aria-label="Footer navigation"
            className="flex flex-wrap gap-x-6 gap-y-3 text-[12px] text-muted-foreground"
          >
            {footerLinks.map((item) => (
              <Button
                key={item.label}
                asChild
                variant="link"
                className="p-0 h-auto text-[12px] font-normal text-muted-foreground"
              >
                <a href={item.href}>{item.label}</a>
              </Button>
            ))}
          </nav>
        </div>

        <div className="mt-8 pt-6 border-t border-border flex flex-col sm:flex-row justify-between gap-4 text-[11px] text-muted-foreground">
          <span>
            © {new Date().getFullYear()} Hercules Suite. All rights reserved.
          </span>

          <div className="flex gap-5">
            <Button
              asChild
              variant="link"
              className="p-0 h-auto text-[11px] font-normal text-muted-foreground"
            >
              <Link to="/legal">Privacy Policy</Link>
            </Button>

            <Button
              asChild
              variant="link"
              className="p-0 h-auto text-[11px] font-normal text-muted-foreground"
            >
              <Link to="/legal">Acceptable Use Policy</Link>
            </Button>
          </div>
        </div>
      </div>
    </footer>
  );
}
