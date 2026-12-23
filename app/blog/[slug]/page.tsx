import Link from "next/link";
import { notFound } from "next/navigation";
import { blogPosts } from "@/lib/blog-data";
import { extractHeadings, parseBlocks, readTime } from "@/lib/article";
import { relatedFor, toolsFor, topicFor } from "@/lib/content-topics";
import { ContentNav } from "@/components/ContentNav";
import { Footer } from "@/components/Footer";
import { AppClosing } from "@/components/AppClosing";
import { PageHead } from "@/components/PageHead";
import { ArticleBody } from "@/components/article/ArticleBody";
import {
  InArticleCta,
  RelatedReading,
  TableOfContents,
  ToolLinks,
} from "@/components/article/ArticleExtras";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://arccircadian.com";

export async function generateStaticParams() {
  return blogPosts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);
  if (!post) return {};

  // No explicit images: the post's own opengraph-image.tsx is used for sharing.
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      type: "article",
      publishedTime: new Date(post.date).toISOString(),
      url: `${SITE_URL}/blog/${post.slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.excerpt,
    },
    alternates: {
      canonical: `${SITE_URL}/blog/${post.slug}`,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPosts.find((p) => p.slug === slug);

  if (!post) {
    notFound();
  }

  const url = `${SITE_URL}/blog/${post.slug}`;
  const blocks = parseBlocks(post.content);
  const headings = extractHeadings(blocks);
  const topic = topicFor(post.slug, post.title);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.excerpt,
    datePublished: new Date(post.date).toISOString(),
    dateModified: new Date(post.date).toISOString(),
    author: { "@type": "Organization", name: "ARC Scientific Team", url: SITE_URL },
    publisher: {
      "@type": "Organization",
      name: "ARC",
      url: SITE_URL,
      logo: { "@type": "ImageObject", url: `${SITE_URL}/icon.png` },
    },
    image: `${url}/opengraph-image`,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
  };

  const published = new Date(`${post.date}T12:00:00Z`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <ContentNav />

      <main>
        <PageHead
          crumbs={[{ name: "Blog", href: "/blog" }, { name: post.title }]}
          kicker={post.category}
          title={post.title}
          lede={post.excerpt}
          meta={[`${readTime(post.content)} read`, <time key="d" dateTime={post.date}>{published}</time>, "ARC Scientific Team"]}
        />

        <div className="wrap article-grid">
          <article>
            <ArticleBody
              blocks={blocks}
              insert={<InArticleCta topic={topic} location={`blog_${post.slug}_inline`} />}
            />

            <RelatedReading items={relatedFor(`/blog/${post.slug}`, topic)} />

            <p className="article-foot">
              Written and reviewed by the ARC Scientific Team, published {published}.{" "}
              <Link href="/blog">All {blogPosts.length} articles</Link>
            </p>
          </article>

          <aside className="rail">
            <TableOfContents headings={headings} />
            <ToolLinks tools={toolsFor(topic)} />
          </aside>
        </div>
      </main>

      <AppClosing
        line="ARC tells you why you feel like this right now, and times the rest of your day around it."
        location={`blog_${post.slug}_bottom_banner`}
      />
      <Footer />
    </>
  );
}
