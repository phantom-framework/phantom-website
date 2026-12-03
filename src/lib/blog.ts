export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readingTime: string;
  coverImage: string;
  published: boolean;
  content: string;
}

interface BlogPostMetadata {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readingTime: string;
  coverImage: string;
  published: boolean;
}

const markdownFiles = import.meta.glob("../content/blog/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

// Add new article metadata here. The corresponding Markdown file
// must use the same slug as its filename.
const postMetadata: BlogPostMetadata[] = [
  {
    slug: "inside-phantom",
    title: "Inside Phantom: Serverless Architecture and Extensible Execution",
    excerpt: "An introduction to Phantom's extensible architecture, serverless deployment model, custom communication channels, bytecode execution and user-defined reflective loaders.",
    category: "Engineering",
    date: "2026-12-03",
    readingTime: "10 min read",
    coverImage: "/assets/blog/phantom-cover.png",
    published: true,
  },
];


export const blogPosts: BlogPost[] = postMetadata
  .map((post) => ({
    ...post,
    content: markdownFiles[`../content/blog/${post.slug}.md`] ?? "",
  }))
  .filter((post) => post.published && post.content.trim().length > 0)
  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

export function getBlogPost(slug: string) {
  return blogPosts.find((post) => post.slug === slug);
}

export function formatBlogDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}
