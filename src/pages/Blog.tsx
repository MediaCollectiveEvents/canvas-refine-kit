import { usePublishedInsights } from "@/lib/publishedInsights";
import { getArticles } from "@/lib/articles";
import { useState } from "react";
import { ContactForm } from "@/components/shared/LazyEnquiryForms";
import PageSection from "@/components/shared/PageSection";
import Seo from "@/components/shared/Seo";
// src/pages/Blog.tsx

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PageHero from "@/components/shared/PageHero";

import BlogPageRenderer from "@/components/sections/BlogPageRenderer";
import blogPage from "@/content/blogPage.json";


const Blog = ({ content = blogPage }: { content?: typeof blogPage } = {}) => {
  const { hero, sections } = content;
  const [enquiryOpen, setEnquiryOpen] = useState(false);
  const posts = [...usePublishedInsights().articles, ...getArticles()];

  return (
    <div className="min-h-screen bg-background">
      <Seo title={`${hero.title} — The Media Collective`} description={hero.description} url="/insights" />
      <Header />

      {/* Match header clearance with other pages */}
      <main id="main-content" tabIndex={-1} className="site-header-clearance">
        <PageHero
          presentation="public"
          mobileArtworkPath="/insights"
          eyebrow={hero?.eyebrow}
          title={hero?.title}
          description={hero?.description}
          // Unified hero image & controls from CMS
          image={hero?.image}
        />

        <BlogPageRenderer sections={sections} posts={posts} />
        <PageSection className="border-t border-white/10 site-section-compact">
          <h2 className="site-heading">Contribute to Insights</h2>
          <button type="button" className="site-secondary-action mt-3 min-h-11" onClick={() => setEnquiryOpen(true)}>Ask about contributing</button>
        </PageSection>
        <ContactForm open={enquiryOpen} onOpenChange={setEnquiryOpen} context="Insights contributor enquiry" />
      </main>

      <Footer />
    </div>
  );
};

export default Blog;
