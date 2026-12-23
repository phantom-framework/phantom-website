import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import type { BlogPost } from "@/lib/blog";
import {
  formatBlogDate,
  latestBlogPosts,
  preReleaseBlogPosts,
} from "@/lib/blog";

function BlogPostCard({ post }: { post: BlogPost }) {
  return (
    <article className="group min-w-0">
      <Link
        to={`/blog/${post.slug}`}
        className="block"
        aria-label={`Read ${post.title}`}
      >
        <div className="aspect-[16/10] overflow-hidden border border-border bg-card">
          <img
            src={post.coverImage}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>

        <div className="mt-5 flex items-center gap-3 text-[10px] uppercase font-mono text-muted-foreground">
          <span className="text-primary">{post.category}</span>
          <span className="text-border">/</span>
          <span>{formatBlogDate(post.date)}</span>
          <span className="text-border">/</span>
          <span>{post.author}</span>
        </div>

        <h3 className="mt-4 text-xl leading-snug font-medium group-hover:text-primary transition-colors">
          {post.title}
        </h3>

        <p className="mt-3 text-[13px] leading-[1.8] text-muted-foreground">
          {post.excerpt}
        </p>

        <div className="mt-5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>{post.readingTime}</span>
          <span className="flex items-center gap-2 text-foreground">
            Read article
            <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </span>
        </div>
      </Link>
    </article>
  );
}

export default function Blog() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader />

      <main className="pt-[72px]">
        <section className="relative overflow-hidden border-b border-border">
          <div className="absolute inset-0 abstract-grid opacity-40 pointer-events-none" />

          <div className="site-container relative py-24 md:py-32">
            <p className="mb-6 flex items-center gap-3 text-[11px] uppercase font-mono text-muted-foreground">
              <span className="h-1.5 w-1.5 bg-primary" />
              PHANTOM / INSIGHTS
            </p>

            <h1 className="max-w-[760px] text-4xl md:text-6xl font-medium leading-[1.1]">
              Research, Engineering
              <br />
              <span className="text-muted-foreground">
                & Perspectives.
              </span>
            </h1>

            <p className="mt-7 max-w-[560px] text-[14px] md:text-[15px] leading-[1.9] text-muted-foreground">
              Technical articles, engineering insights and perspectives on
              offensive security infrastructure, adversary emulation and
              security research.
            </p>
          </div>
        </section>

        <section className="section-space">
          <div className="site-container">
            <div className="flex items-end justify-between gap-4 border-b border-border pb-6 mb-10">
              <div>
                <p className="text-[11px] font-mono uppercase text-primary mb-3">
                  The journal
                </p>
                <h2 className="text-2xl font-medium">Latest articles</h2>
              </div>

              <span className="text-[11px] text-muted-foreground font-mono">
                {String(latestBlogPosts.length).padStart(2, "0")} ARTICLES
              </span>
            </div>

            {latestBlogPosts.length > 0 ? (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12">
                {latestBlogPosts.map((post) => (
                  <BlogPostCard key={post.slug} post={post} />
                ))}
              </div>
            ) : (
              <div className="border border-border bg-card/40 px-6 py-20 text-center">
                <p className="text-[11px] font-mono uppercase text-primary mb-4">
                  PHANTOM / JOURNAL
                </p>
                <h3 className="text-2xl font-medium">
                  No articles published yet.
                </h3>
                <p className="mt-4 max-w-[440px] mx-auto text-[13px] leading-[1.8] text-muted-foreground">
                  Engineering notes, technical research and perspectives
                  from Hercules Suite will appear here.
                </p>
              </div>
            )}
          </div>
        </section>

        {preReleaseBlogPosts.length > 0 && (
          <section className="section-space border-t border-border">
            <div className="site-container">
              <div className="flex items-end justify-between gap-4 border-b border-border pb-6 mb-10">
                <div>
                  <p className="text-[11px] font-mono uppercase text-primary mb-3">
                    The journal
                  </p>
                  <h2 className="text-2xl font-medium">Pre Release articles</h2>
                </div>

                <span className="text-[11px] text-muted-foreground font-mono">
                  {String(preReleaseBlogPosts.length).padStart(2, "0")} ARTICLES
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12">
                {preReleaseBlogPosts.map((post) => (
                  <BlogPostCard key={post.slug} post={post} />
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-border">
        <div className="site-container py-8 flex flex-col sm:flex-row justify-between gap-4 text-[11px] text-muted-foreground">
          <span>© {new Date().getFullYear()} Hercules Suite. All rights reserved.</span>
          <Link
            to="/"
            className="inline-flex items-center gap-2 hover:text-foreground transition-colors"
          >
            Back to Phantom
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </footer>
    </div>
  );
}
