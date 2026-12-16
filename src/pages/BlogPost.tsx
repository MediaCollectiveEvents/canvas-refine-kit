import { usePublishedInsights } from "@/lib/publishedInsights";
import InsightArticleBody from "@/components/insights/InsightArticleBody";
import ContributorBiography from "@/components/shared/ContributorBiography";
import ArticleContent from "@/components/shared/ArticleContent";
import ArticleAttribution from "@/components/shared/ArticleAttribution";
import { contentImage } from "@/lib/contentImages";
import { articleReadingMinutes, articleSummaryMinutes, formatArticleDate, getArticleBySlug, getArticles } from "@/lib/articles";
import ArticleRelatedEvents from "@/components/shared/ArticleRelatedEvents";
import Seo from "@/components/shared/Seo";
// src/pages/BlogPost.tsx
import React from "react";
import { useParams, useSearchParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";



const BlogPostPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [params] = useSearchParams();

  const published = usePublishedInsights(slug);
  const feed = usePublishedInsights();
  const post = getArticleBySlug(slug, [...published.articles, ...getArticles()]);

  if (published.loading && !post) return <p role="status">Loading article…</p>;

  // -----------------------------
  // ❌ Not Found Case
  // -----------------------------
  if (!post) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main id="main-content" tabIndex={-1} className="pt-20 sm:pt-24 lg:pt-28">
          <div className="container mx-auto max-w-3xl px-6 py-16">
            <h1 className="font-display text-2xl md:text-3xl text-foreground mb-4">
              Article not found
            </h1>
            <p className="text-muted-foreground mb-6">
              We couldn’t find the article you were looking for.
            </p>
            <Link
              to="/insights"
              className="font-display text-sm font-medium text-primary hover:underline"
            >
              ← Back to Insights
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const minutes = articleReadingMinutes(post);
  const short = articleSummaryMinutes(post);
  const summaryMode = !!short && params.get("view") === "summary";
  const currentMinutes = summaryMode ? short : minutes;
  const related = [...feed.articles, ...getArticles()].filter(a => a.slug !== post.slug && ((post.series && a.series === post.series) || a.category === post.category || a.topics?.some(t => post.topics?.includes(t)) || a.relatedEventIds?.some(id => post.relatedEventIds?.includes(id)))).slice(0, 3);

  // -----------------------------------
  // 🎨 Build Hero Image (imageKey first)
  // -----------------------------------
  const hero = {
    image: post.profile ? undefined : post.imageKey
      ? `/images/blog/${post.imageKey}.jpg`
      : contentImage(post.image),
  };

  // -----------------------------------
  // ✔ MAIN RENDER
  // -----------------------------------
  return (
    <div className="min-h-screen bg-background">
      <Seo title={`${post.title} — The Media Collective`} description={post.excerpt} url={`/insights/${post.slug}`} type="article" />
      <Header />

      <main id="main-content" tabIndex={-1} className="bg-[#101d24] site-header-clearance">
        <header className="px-6 pt-12 md:pt-16"
          style={hero.image ? {
            backgroundImage: `linear-gradient(90deg, rgba(16,29,36,0.95), rgba(16,29,36,0.85)), url(${hero.image})`,
            backgroundSize: "cover",
            backgroundPosition: "center bottom",
          } : undefined}>
          <div className="container mx-auto max-w-3xl">
            {post.category && <p className="font-display mb-5 text-xs font-medium uppercase tracking-[0.18em] text-[#9bd3c8]">{[post.series, post.category].filter(Boolean).join(" · ")}</p>}
            <h1 className="font-display text-[40px] font-light leading-[1.1] tracking-tight text-[#f7f3eb] [overflow-wrap:anywhere] md:text-[56px]">{post.title}</h1>
            {post.excerpt && <p className="mt-6 text-base leading-[1.8] text-slate-200 md:text-lg">{post.excerpt}</p>}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 text-sm text-slate-300">
              <span>
                {formatArticleDate(post.date)}{currentMinutes && <> · <span className="font-medium text-[#9bd3c8]">{currentMinutes} min read</span></>}
              </span>
              <Link to="/insights" className="font-display text-sm font-medium text-primary hover:underline">← Back to Insights</Link>
            </div>
            <div className="mt-4 [&>div]:text-slate-300"><ArticleAttribution article={post} /></div>
          </div>
        </header>

        <section className="px-6 pb-16 pt-8 md:pb-20 md:pt-10">
          <div className="container mx-auto max-w-3xl [&_.prose]:text-slate-200">
            {short && <nav aria-label="Reading options" className="mb-8 flex flex-wrap gap-3">
              <Button asChild variant={summaryMode ? "brand" : "outline"} className="min-h-11 rounded-full"><Link aria-current={summaryMode ? "page" : undefined} to={`/insights/${post.slug}?view=summary`}>{short}-minute summary</Link></Button>
              <Button asChild variant={summaryMode ? "outline" : "brand"} className="min-h-11 rounded-full"><Link aria-current={!summaryMode ? "page" : undefined} to={`/insights/${post.slug}`}>Full article · {minutes} min</Link></Button>
            </nav>}
            {summaryMode && <h2 className="mb-6 font-display text-2xl text-[#9bd3c8]">{short}-minute summary</h2>}
            {post.profile ? <InsightArticleBody article={post} summaryMode={summaryMode}/> : summaryMode ? <ArticleContent body={post.summary}/> : post.body ? (
              <ArticleContent body={post.body} />
            ) : (
              <p className="text-muted-foreground">
                Full content for this post is coming soon.
              </p>
            )}
            {!post.profile && <ContributorBiography article={post} />}
            <ArticleRelatedEvents article={post} />
            {related.length > 0 && <section aria-label="Related articles" className="mt-12 border-t border-white/15 pt-8"><h2 className="mb-5 font-display text-2xl font-light">Related insights</h2><ul className="space-y-5">{related.map(a => <li key={a.slug}><Link className="font-display text-lg text-primary hover:underline" to={`/insights/${a.slug}`}>{a.title}</Link><p className="mt-2 text-sm text-slate-300">{a.excerpt}</p></li>)}</ul></section>}
            <Link to="/insights" className="font-display mt-10 inline-block text-sm font-medium text-primary hover:underline">← Back to Insights</Link>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
};

export default BlogPostPage;
