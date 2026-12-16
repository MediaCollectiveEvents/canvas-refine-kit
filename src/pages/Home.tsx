import { homeSeo } from "@/lib/pageSeo";
import { Link } from "react-router-dom";
import { getArticles, articleReadingMinutes, articleSummaryMinutes } from "@/lib/articles";
import { Button } from "@/components/ui/button";
import PageSection from "@/components/shared/PageSection";
import { useState } from "react";
import Seo from "@/components/shared/Seo";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { EventRegistrationForm } from "@/components/shared/LazyEnquiryForms";

import HomepageRenderer, { type HomepageSection } from "@/components/sections/HomepageRenderer";

import homepageContent from "@/content/homepage.json";
import PageHero from "@/components/shared/PageHero";

const Home = ({ content = homepageContent }: { content?: typeof homepageContent }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { sections } = content;
  const hero: typeof homepageContent.hero & { eyebrow?: string } = content.hero;

  const featuredInsight = getArticles().find(article => article.featured);
  const fullMinutes = featuredInsight && articleReadingMinutes(featuredInsight);
  const summaryMinutes = featuredInsight && articleSummaryMinutes(featuredInsight);

  const handleOpenRegister = () => setIsFormOpen(true);

  return (
    <div className="min-h-screen">
      <Seo {...homeSeo(content)} />

      <Header />

      <EventRegistrationForm attendanceOnly
        open={isFormOpen}
        onOpenChange={setIsFormOpen}
      />

      <main id="main-content" tabIndex={-1} className="site-header-clearance">
        <PageHero presentation="public" identity eyebrow={hero.eyebrow ?? hero.subtitle}
          title={hero.title} description={hero.description} image={hero.image} showCtas
          primaryCtaText={hero.primaryCta?.label} primaryCtaHref={hero.primaryCta?.url}
          secondaryCtaText={hero.secondaryCta?.label} secondaryCtaHref={hero.secondaryCta?.url} />

      <div className="w-full">
        <HomepageRenderer
          sections={sections as HomepageSection[]}
          onRegister={handleOpenRegister}
        />
      </div>

        {featuredInsight && <PageSection aria-labelledby="home-insights" className="site-section-compact border-t border-white/10">
          <div className="max-w-3xl">
            <h2 id="home-insights" className="site-heading">From Insights</h2>
            <h3 className="mt-4 font-display text-xl font-medium">
              <Link to={`/insights/${featuredInsight.slug}`} className="text-primary underline underline-offset-4">{featuredInsight.title}</Link>
            </h3>
            <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-white/80">{featuredInsight.excerpt}</p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {summaryMinutes && <Button asChild variant="brand" className="min-h-11 rounded-full"><Link to={`/insights/${featuredInsight.slug}?view=summary`}>{summaryMinutes}-minute summary</Link></Button>}
              <Button asChild variant={summaryMinutes ? "outline" : "brand"} className="min-h-11 rounded-full"><Link to={`/insights/${featuredInsight.slug}`}>Full article{fullMinutes ? ` · ${fullMinutes} min` : ""}</Link></Button>
              <Link to="/insights" className="site-secondary-action">Explore insights</Link>
            </div>
          </div>
        </PageSection>}

        <PageSection id="get-involved" aria-labelledby="home-get-involved" className="site-section-compact !bg-[#172b31] border-t border-white/10">
          <h2 id="home-get-involved" className="site-heading">Get involved</h2>
          <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-white/80">Join the conversation, share your expertise or work with us to bring people together.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="brand" size="lg" className="min-h-11 rounded-full"><Link to="/events">Attend an event</Link></Button>
            <Button asChild variant="outline" size="lg" className="min-h-11 rounded-full"><Link to="/insights#contribute-to-insights">Share your expertise</Link></Button>
            <Button asChild variant="outline" size="lg" className="min-h-11 rounded-full"><Link to="/partners">Collaborate with us</Link></Button>
          </div>
        </PageSection>
      </main>

      <Footer hideAttendanceCTA />
    </div>
  );
};

export default Home;
