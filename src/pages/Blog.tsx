import { usePublishedInsights } from "@/lib/publishedInsights";
import { getArticles } from "@/lib/articles";
import Seo from "@/components/shared/Seo";
// src/pages/Blog.tsx

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageHero from "@/components/shared/PageHero";

import BlogPageRenderer from "@/components/sections/BlogPageRenderer";
import blogPage from "@/content/blogPage.json";


const Blog = ({ content = blogPage }: { content?: typeof blogPage } = {}) => {
  const { hero, sections } = content;
  const posts = [...usePublishedInsights().articles, ...getArticles()];

  return (
    <div className="min-h-screen bg-background">
      <Seo title={`${hero.title} — The Media Collective`} description={hero.description} url="/insights" />
      <Header />

      {/* Match header clearance with other pages */}
      <main id="main-content" tabIndex={-1} className="site-header-clearance">
        <PageHero
          presentation="business"
          editorialCoherence
          eyebrow={hero?.eyebrow}
          title={hero?.title}
          description={hero?.description}
          // Unified hero image & controls from CMS
          image={hero?.image}
        />

        <BlogPageRenderer sections={sections} posts={posts} />
      </main>

      <Footer />
    </div>
  );
};

export default Blog;
