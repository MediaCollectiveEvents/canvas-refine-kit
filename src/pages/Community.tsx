import { communitySeo } from "@/lib/pageSeo";
import { useState } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { ContactForm } from "@/components/shared/LazyEnquiryForms";
import PageHero from "@/components/shared/PageHero";
import PageSection from "@/components/shared/PageSection";
import OrganisationsRepresentedSection from "@/components/shared/OrganisationsRepresentedSection";
import Seo from "@/components/shared/Seo";
import { Button } from "@/components/ui/button";
import homepageContent from "@/content/homepage.json";
import communityContent from "@/content/community.json";
import { AUDIENCE_SNAPSHOT_ID, parseAudienceSnapshot } from "@/lib/audienceSnapshot";

import { communityTestimonialNames } from "@/lib/communityTestimonials";

const attendeeTestimonials = homepageContent.sections.find(section => section.type === "testimonials")?.items
  ?.filter(item => "quote" in item && !!item.name && communityTestimonialNames.includes(item.name)) ?? [];

type CommunityContent = Omit<typeof communityContent, "sections"> & {
  sections: ((typeof communityContent.sections)[number] & { buttonLabel?: string })[];
};

export default function Community({ content = communityContent }: { content?: CommunityContent }) {
  const [contactOpen, setContactOpen] = useState(false);
  return <div className="min-h-screen bg-background">
    <Seo {...communitySeo(content)} />
    <Header />
    <ContactForm open={contactOpen} onOpenChange={setContactOpen} />
    <main id="main-content" tabIndex={-1} className="site-header-clearance">
      <PageHero {...content.hero} presentation="public" mobileArtworkPath="/community" descriptionClassName="sm:!max-w-[min(340px,32vw)]" image="/uploads/website-hero-community.png" />
      {content.sections.map(section => {
        if (section.type === "editorial" && section.id === AUDIENCE_SNAPSHOT_ID) {
          const parsed = parseAudienceSnapshot(section.heading);
          const stats = parsed.issues.length
            ? parseAudienceSnapshot(communityContent.sections.find(item => item.id === AUDIENCE_SNAPSHOT_ID)?.heading).stats
            : parsed.stats;
          return <PageSection key={section.id} id={section.id} className="border-b border-white/10">
          <h2 className="site-heading">Our community in numbers</h2>
          <p className="site-eyebrow mt-3 mb-8 text-[#8FC7C1]">{section.eyebrow}</p>
          <dl className="grid md:grid-cols-3 md:gap-x-8">
            {stats.map(({ value, label }) => {
              return <div key={label} className="grid min-w-0 grid-cols-[112px_minmax(0,1fr)] items-center gap-x-5 border-t border-white/10 py-5 first:border-t-0 md:flex md:flex-col md:items-start md:gap-3 md:border-0 md:py-0">
                <dt className="order-2 font-body text-base font-medium leading-[1.4] text-[#f7f3eb] md:text-xl">{label}</dt>
                <dd className="order-1 flex items-end font-display text-[48px] font-medium leading-none text-[#35C5BB] md:text-[64px]">{value}</dd>
              </div>;
            })}
          </dl>
          <p className="mt-6 max-w-3xl font-body text-sm leading-[1.6] text-white/65">{section.body}</p>
        </PageSection>; }
        if (section.type === "editorial" && section.id === "community-participation") return <PageSection key={section.id} id={section.id} className="site-section-compact border-b border-white/10">
          {section.eyebrow && <p className="site-eyebrow mb-4 text-[#8FC7C1]">{section.eyebrow}</p>}
          <h2 className="site-heading">{section.heading}</h2>
          <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-white/80">{section.body}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button variant="brand" size="lg" asChild><Link to="/events">Explore our events</Link></Button>
            <Button variant="outline" size="lg" className="rounded-full" onClick={() => setContactOpen(true)}>Share your ideas</Button>
          </div>
          <Link to="/events#attending" className="site-secondary-action mt-5">How invitations and attendance work</Link>
        </PageSection>;
        if (section.type === "editorial") return <OrganisationsRepresentedSection key={section.id} section={section} compact={section.id === "curated-attendance"} />;
        if (section.type === "organisations") return <PageSection key={section.id} id={section.id} className="border-b border-white/10">
          <h2 className="site-heading mb-4">{section.heading || section.eyebrow}</h2>
          <p className="mb-6 font-body text-base leading-relaxed text-white/75">{section.body}</p>
          <ul className="w-full font-body text-base leading-8 text-[#f7f3eb]">
            {[...(section.organisations ?? [])].sort((a, b) => a.localeCompare(b, "en-GB", { sensitivity: "base" })).map((name, index, names) => <li key={name} className="inline-block">{name}{index < names.length - 1 && <span aria-hidden="true" className="mx-2 text-[#8FC7C1]/60">·</span>}</li>)}
          </ul>
        </PageSection>;
        if (section.type === "faq") return <div key={section.id}>
          {attendeeTestimonials.length > 0 && <PageSection id="attendee-perspectives" className="site-section-compact border-b border-white/10">
            <h2 className="site-heading">In their own words</h2>
            <div className="mt-8 grid gap-8 md:grid-cols-2">
              {attendeeTestimonials.map(item => "quote" in item && <figure key={item.name} className="min-w-0 border-t border-white/10 pt-4">
                <blockquote className="text-base leading-relaxed text-foreground/85">{item.quote}</blockquote>
                <figcaption className="mt-3 text-sm text-muted-foreground">{[item.name, item.role, item.company].filter(Boolean).join(" · ")}</figcaption>
              </figure>)}
            </div>
          </PageSection>}
        </div>;
        if (section.type === "cta") return <PageSection key={section.id} id={section.id}>
          <h2 className="site-heading text-[#f7f3eb]">{section.heading}</h2>
          <p className="mt-5 max-w-[65ch] font-body text-base leading-relaxed text-white/75 md:text-lg">{section.body}</p>
          <Button variant="brand" size="lg" className="mt-6" onClick={() => setContactOpen(true)}>{section.buttonLabel}</Button>
        </PageSection>;
        return null;
      })}
    </main>
    <Footer hideAttendanceCTA />
  </div>;
}
