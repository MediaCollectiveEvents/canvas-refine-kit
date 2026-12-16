import { homeSeo } from "@/lib/pageSeo";
import { Link } from "react-router-dom";
import { getArticles, articleReadingMinutes, articleSummaryMinutes } from "@/lib/articles";
import { Button } from "@/components/ui/button";
import { contentImage } from "@/lib/contentImages";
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
          <h2 id="home-insights" className="site-heading">Industry perspectives</h2>
          <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-white/80">Hear from industry experts, explore different viewpoints and discover ideas shaping the future of media.</p>
          <article className="mt-8 grid items-start gap-6 border-t border-white/15 pt-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-10">
            {featuredInsight.image && <Link to={`/insights/${featuredInsight.slug}`} aria-label={featuredInsight.title} className="block max-w-[340px]"><img src={contentImage(featuredInsight.image)} alt="" loading="lazy" className="aspect-square w-full rounded-xl object-contain bg-[#08111f]" /></Link>}
            <div className="min-w-0">
              <p className="site-eyebrow mb-3 text-[#8FC7C1]">FEATURED INSIGHT</p>
              <h3 className="font-display text-2xl font-medium leading-snug"><Link to={`/insights/${featuredInsight.slug}`} className="hover:text-primary">{featuredInsight.title}</Link></h3>
              <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-white/80">{featuredInsight.excerpt}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                {summaryMinutes && <Button asChild variant="brand" className="min-h-11 rounded-full"><Link to={`/insights/${featuredInsight.slug}?view=summary`}>{summaryMinutes}-minute summary</Link></Button>}
                <Button asChild variant={summaryMinutes ? "outline" : "brand"} className="min-h-11 rounded-full"><Link to={`/insights/${featuredInsight.slug}`}>Full article{fullMinutes ? ` · ${fullMinutes} min` : ""}</Link></Button>
              </div>
            </div>
          </article>
          <div className="mt-6"><Link to="/insights" className="site-secondary-action">Explore all insights</Link></div>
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
