import { isEventHubStaging } from "@/lib/event-hub-backend";
import { partnersSeo } from "@/lib/pageSeo";
import Seo from "@/components/shared/Seo";
// src/pages/Partners.tsx
import { useState } from "react";

import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { EventRegistrationForm } from "@/components/shared/LazyEnquiryForms";
import PageHero from "@/components/shared/PageHero";
import PartnersPageRenderer from "@/components/sections/PartnersPageRenderer";

import partnersContent from "@/content/partners.json";

const Partners = ({ content = partnersContent }: { content?: typeof partnersContent } = {}) => {
  const [isFormOpen, setIsFormOpen] = useState(false);

  const { hero, sections } = content;

  const openRegister = () => setIsFormOpen(true);

  return (
    <div className="min-h-screen bg-background">
      <Seo {...partnersSeo(content)} />
      <Header />

      <EventRegistrationForm open={isFormOpen} onOpenChange={setIsFormOpen} />

      {/* Match header clearance with other pages */}
      <main id="main-content" tabIndex={-1} className="site-header-clearance">
        <PageHero
          /* TEXT CONTENT */
          eyebrow={hero?.eyebrow}
          title={hero?.title}
          description={hero?.description}
          descriptionClassName="!text-[#9bd3c8]"
          presentation="public" mobileArtworkPath="/partners" showCtas
          primaryCtaText={hero?.primaryCta?.label ?? hero?.cta?.label}
          primaryCtaHref={(hero?.primaryCta ?? hero?.cta)?.url === "/register" ? undefined : (hero?.primaryCta ?? hero?.cta)?.url}
          onPrimaryClick={(hero?.primaryCta ?? hero?.cta)?.url === "/register" ? openRegister : undefined}
          secondaryCtaText={(isEventHubStaging || import.meta.env.DEV) ? "Register partnership interest" : undefined}
          onSecondaryClick={openRegister}
          image={hero?.image}
        />

        <PartnersPageRenderer sections={sections} onRegister={openRegister} />
      </main>

      <Footer />
    </div>
  );
};

export default Partners;
