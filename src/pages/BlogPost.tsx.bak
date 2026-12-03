import { Link, useParams } from "react-router-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { BlogHeader } from "@/components/blog/BlogHeader";
import { formatBlogDate, getBlogPost } from "@/lib/blog";

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>();
  const post = slug ? getBlogPost(slug) : undefined;

  if (!post) {
    return (
      <div className="min-h-screen bg-background text-foreground">
        <BlogHeader />

        <main className="site-container pt-40 pb-24">
          <p className="text-[11px] font-mono uppercase text-primary mb-5">
            PHANTOM / JOURNAL
          </p>
          <h1 className="text-3xl font-medium">Article not found.</h1>
          <p className="mt-4 text-sm text-muted-foreground">
            This article may have been unpublished or the address may be incorrect.
          </p>
          <Link
            to="/blog"
            className="mt-8 inline-flex items-center gap-2 text-sm hover:text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Return to the blog
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground">
      <BlogHeader />

      <main className="pt-[72px]">
        <article>
          <header className="border-b border-border">
            <div className="site-container max-w-[900px] py-16 md:py-24">
              <Link
                to="/blog"
                className="inline-flex items-center gap-2 text-[12px] text-muted-foreground hover:text-foreground transition-colors mb-12"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                All articles
              </Link>

              <div className="flex flex-wrap items-center gap-3 text-[10px] uppercase font-mono text-muted-foreground">
                <span className="text-primary">{post.category}</span>
                <span className="text-border">/</span>
                <span>{formatBlogDate(post.date)}</span>
                <span className="text-border">/</span>
                <span>{post.readingTime}</span>
              </div>

              <h1 className="mt-6 text-3xl md:text-5xl leading-[1.15] font-medium">
                {post.title}
              </h1>

              <p className="mt-7 max-w-[720px] text-[14px] md:text-[16px] leading-[1.9] text-muted-foreground">
                {post.excerpt}
              </p>

              {post.coverImage && (
                <div className="mt-12 aspect-[16/9] overflow-hidden border border-border bg-card">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
            </div>
          </header>

          <div className="site-container max-w-[900px] py-16 md:py-20">
            <div className="mx-auto max-w-[720px]">
              <div className="blog-prose">
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    img: ({ src, alt }) => (
                      <figure>
                        <img src={src ?? ""} alt={alt ?? ""} loading="lazy" />
                        {alt && <figcaption>{alt}</figcaption>}
                      </figure>
                    ),
                    a: ({ href, children }) => (
                      <a
                        href={href}
                        target={href?.startsWith("http") ? "_blank" : undefined}
                        rel={href?.startsWith("http") ? "noreferrer" : undefined}
                      >
                        {children}
                        {href?.startsWith("http") && (
                          <ArrowUpRight className="inline h-3 w-3 ml-1" />
                        )}
                      </a>
                    ),
                  }}
                >
                  {post.content}
                </ReactMarkdown>
              </div>

              <div className="mt-16 border-t border-border pt-8">
                <Link
                  to="/blog"
                  className="inline-flex items-center gap-2 text-[13px] hover:text-primary transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back to all articles
                </Link>
              </div>
            </div>
          </div>
        </article>
      </main>

      <footer className="border-t border-border">
        <div className="site-container py-8 text-[11px] text-muted-foreground">
          © {new Date().getFullYear()} Hercules Suite. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
