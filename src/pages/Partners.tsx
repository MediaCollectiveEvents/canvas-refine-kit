import { partnersSeo } from "@/lib/pageSeo";
import Seo from "@/components/shared/Seo";
// src/pages/Partners.tsx
import { useState } from "react";
import { partnershipEnquiriesEnabled } from "@/lib/enquiryTransport";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { ContactForm, EventRegistrationForm } from "@/components/shared/LazyEnquiryForms";
import PageHero from "@/components/shared/PageHero";
import PartnersPageRenderer from "@/components/sections/PartnersPageRenderer";

import partnersContent from "@/content/partners.json";

const Partners = ({ content = partnersContent }: { content?: typeof partnersContent } = {}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { hero, sections } = content;
  const opportunities = ["Sponsor an event", "Contribute to the programme", "Develop an event with us"] as const;
  const [activeOpportunity, setActiveOpportunity] = useState<string | null>(null);

  const openRegister = () => setIsFormOpen(true);

  return (
    <div className="min-h-screen bg-background">
      <Seo {...partnersSeo(content)} />
      <Header />

      <EventRegistrationForm partnershipOnly={partnershipEnquiriesEnabled} open={isFormOpen} onOpenChange={setIsFormOpen} />
      {opportunities.map(label => <ContactForm key={label} open={activeOpportunity === label} onOpenChange={open => setActiveOpportunity(open ? label : null)} context={label + " — tell us what you have in mind."} enquirySubject={label} />)}

      {/* Match header clearance with other pages */}
      <main id="main-content" tabIndex={-1} className="site-header-clearance">
        <PageHero
          /* TEXT CONTENT */
          eyebrow={hero?.eyebrow}
          title={hero?.title}
          description={hero?.description}
          presentation="public" mobileArtworkPath="/partners"
          showCtas
          primaryCtaText="Explore opportunities"
          primaryCtaHref="#partner-opportunities"
          image={hero?.image}
        />

        <PartnersPageRenderer sections={sections} onRegister={openRegister} onOpportunity={setActiveOpportunity} />
      </main>

      <Footer />
    </div>
  );
};

export default Partners;
