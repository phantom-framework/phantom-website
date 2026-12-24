
import fs from "node:fs";
import path from "node:path";
import postMetadata from "../src/content/blog/post-metadata.json" with { type: "json" };

const SITE_URL = "https://phantom.herculessuite.io";
const DIST_DIR = path.resolve("dist");
const TEMPLATE_PATH = path.join(DIST_DIR, "index.html");

if (!fs.existsSync(TEMPLATE_PATH)) {
  throw new Error("Vite build output not found. Run vite build first.");
}

const template = fs.readFileSync(TEMPLATE_PATH, "utf8");

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function getImageType(imagePath) {
  const extension = path.extname(imagePath).toLowerCase();

  const types = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
  };

  return types[extension] || "image/png";
}

function generateArticleHtml(post) {
  const articleUrl = `${SITE_URL}/blog/${post.slug}`;
  const imageUrl = new URL(post.coverImage, SITE_URL).href;

  const title = escapeHtml(post.title);
  const description = escapeHtml(post.excerpt);
  const author = escapeHtml(post.author);
  const image = escapeHtml(imageUrl);
  const url = escapeHtml(articleUrl);
  const imageType = getImageType(post.coverImage);

  // Remove the homepage's metadata before inserting article metadata.
  let html = template
    .replace(/<title\b[^>]*>[\s\S]*?<\/title>/i, "")
    .replace(
      /<meta\b(?=[^>]*(?:name|property)=["'](?:description|og:[^"']+|twitter:[^"']+)["'])[^>]*>\s*/gi,
      ""
    )
    .replace(
      /<link\b(?=[^>]*rel=["']canonical["'])[^>]*>\s*/gi,
      ""
    );

  const articleMetadata = `
    <title>${title} | Hercules Suite</title>
    <meta name="description" content="${description}" />
    <meta name="author" content="${author}" />
    <link rel="canonical" href="${url}" />

    <meta property="og:type" content="article" />
    <meta property="article:author" content="${author}" />
    <meta property="og:site_name" content="Hercules Suite" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:secure_url" content="${image}" />
    <meta property="og:image:type" content="${imageType}" />
    <meta property="og:image:alt" content="${title}" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${title}" />
  `;

  return html.replace("</head>", `${articleMetadata}\n  </head>`);
}

for (const post of postMetadata) {
  if (!post.published) continue;

  if (!post.slug || !post.title || !post.excerpt || !post.coverImage) {
    throw new Error(`Incomplete metadata for article: ${post.slug || "unknown"}`);
  }

  const imagePath = path.join(
    DIST_DIR,
    post.coverImage.replace(/^\/+/, "")
  );

  if (!fs.existsSync(imagePath)) {
    throw new Error(
      `Cover image missing for ${post.slug}: ${imagePath}`
    );
  }

  const outputDir = path.join(DIST_DIR, "blog", post.slug);

  fs.mkdirSync(outputDir, { recursive: true });

  const outputPath = path.join(outputDir, "index.html");

  fs.writeFileSync(outputPath, generateArticleHtml(post));

  console.log(`Generated social metadata: /blog/${post.slug}/`);
}
