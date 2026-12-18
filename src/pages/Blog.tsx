import AttendeeReplay from "@/components/insights/AttendeeReplay";
import {OffAirEventOverview} from "@/components/insights/OffAirQuestionnaireContext";
import {useLocation} from "react-router-dom";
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
  const {search}=useLocation();
  if(new URLSearchParams(search).get('offair-survey')==='1')return <div className="min-h-screen bg-background">
    <Seo title="OFF AIR questionnaire — The Media Collective" description="Share your feedback and unlock the OFF AIR recordings." noindex/>
    <Header/><main id="main-content" tabIndex={-1} className="site-header-clearance"><OffAirEventOverview/><AttendeeReplay/></main><Footer/>
  </div>;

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
          primaryCtaText="Explore insights"
          primaryCtaHref="#browse-insights"
          secondaryCtaText="Share your expertise"
          secondaryCtaHref="#contribute-to-insights"
        />

        <BlogPageRenderer sections={sections} posts={posts} beforeClosing={<><PageSection id="off-air-replay" className="border-t border-white/10 site-section-compact">
          <p className="site-eyebrow text-[#8FC7C1]">ATTENDEE EXCLUSIVE</p><h2 className="site-heading">OFF AIR — listen again</h2>
          <p className="mt-3 max-w-[65ch] text-white/80">Verified attendees can complete the questionnaire to access the audio recordings and transcripts.</p>
          <Button asChild variant="brand" className="mt-4"><a href="/insights?offair-survey=1">Open OFF AIR questionnaire</a></Button>
        </PageSection><PageSection id="contribute-to-insights" className="scroll-mt-28 lg:scroll-mt-48 border-t border-white/10 site-section-compact">
          <p className="site-eyebrow mb-4 text-[#8FC7C1]">SHARE YOUR PERSPECTIVE</p>
          <h2 className="site-heading">Contribute to the conversation</h2>
          <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-white/80">Share your expertise, challenge thinking and exchange ideas with industry peers.</p>
          <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-white/80">Propose a topic to discuss with our editorial team. Articles are reviewed before publication.</p>
          <Button variant="brand" size="lg" className="mt-6 rounded-full" onClick={() => setEnquiryOpen(true)}>Propose an article</Button>
        </PageSection></>} />
        <ContactForm open={enquiryOpen} onOpenChange={setEnquiryOpen} context="Insights contributor enquiry" enquirySubject="Insights article proposal" />
      </main>

      <Footer />
    </div>
  );
};

export default Blog;
