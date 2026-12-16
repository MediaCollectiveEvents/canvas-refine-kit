import { usePublishedInsights } from "@/lib/publishedInsights";
import { getArticles } from "@/lib/articles";
import { useState } from "react";
import { ContactForm } from "@/components/shared/LazyEnquiryForms";
import PageSection from "@/components/shared/PageSection";
import { Button } from "@/components/ui/button";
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
          showCtas
          primaryCtaText="Browse insights"
          primaryCtaHref="#browse-insights"
          secondaryCtaText="Contribute to Insights"
          secondaryCtaHref="#contribute-to-insights"
        />

        <BlogPageRenderer sections={sections} posts={posts} beforeClosing={<PageSection id="contribute-to-insights" className="scroll-mt-28 lg:scroll-mt-48 border-t border-white/10 site-section-compact">
          <p className="site-eyebrow mb-4 text-[#8FC7C1]">SHARE YOUR PERSPECTIVE</p>
          <h2 className="site-heading">Contribute to Insights</h2>
          <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-white/80">Have an industry perspective, practical experience or an idea worth exploring? We welcome original analysis, informed opinions and lessons from across broadcasting, streaming and media technology.</p>
          <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-white/80">Tell us about yourself and your proposed topic. If it fits our editorial programme, we can discuss the next steps and arrange contributor access. Articles are reviewed before publication.</p>
          <Button variant="brand" size="lg" className="mt-6 rounded-full" onClick={() => setEnquiryOpen(true)}>Propose an article</Button>
        </PageSection>} />
        <ContactForm open={enquiryOpen} onOpenChange={setEnquiryOpen} context="Insights contributor enquiry" enquirySubject="Insights article proposal" />
      </main>

      <Footer />
    </div>
  );
};

export default Blog;
