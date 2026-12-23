import postMetadata from "@/content/blog/post-metadata.json";

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  date: string;
  readingTime: string;
  coverImage: string;
  published: boolean;
  preRelease: boolean;
  content: string;
}

interface BlogPostMetadata {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  author: string;
  date: string;
  readingTime: string;
  coverImage: string;
  published: boolean;
  preRelease?: boolean;
}

const markdownFiles = import.meta.glob("../content/blog/*.md", {
  eager: true,
  query: "?raw",
  import: "default",
}) as Record<string, string>;

// Add new article metadata here. The corresponding Markdown file
// must use the same slug as its filename.


export const blogPosts: BlogPost[] = postMetadata
  .map((post) => ({
    ...post,
    preRelease: post.preRelease ?? false,
    content: markdownFiles[`../content/blog/${post.slug}.md`] ?? "",
  }))
  .filter((post) => post.published && post.content.trim().length > 0)
  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

export function isPreReleasePost(post: BlogPost) {
  return post.preRelease;
}

export const latestBlogPosts: BlogPost[] = blogPosts.filter(
  (post) => !isPreReleasePost(post)
);

export const preReleaseBlogPosts: BlogPost[] = blogPosts.filter(
  isPreReleasePost
);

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
