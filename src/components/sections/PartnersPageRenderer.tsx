import { partnershipEnquiriesEnabled } from "@/lib/enquiryTransport";
import communityContent from "@/content/community.json";
import ContextualText from "@/components/shared/ContextualText";
import { COMMUNITY_CONTEXT_LINKS } from "@/lib/contextualLinks";
import ClosingCTA from "@/components/shared/ClosingCTA";
import { getOrganisations, getOrganisationById } from "@/lib/organisations";
import { contentImage } from "@/lib/contentImages";
// src/components/sections/PartnersPageRenderer.tsx
import { useReducedMotion } from "framer-motion";
import { Megaphone, MessagesSquare, ChartNoAxesCombined, CalendarDays, TrendingUp, UsersRound, FolderOpen, ClipboardList, PlayCircle, LockKeyhole } from "lucide-react";
import React, { useState } from "react";
import OurEventsSection from "./OurEventsSection";
import TestimonialsSection from "./TestimonialsSection";
import { partnerTestimonialNames } from "@/lib/communityTestimonials";
import homepageContent from "@/content/homepage.json";

import PageSection from "@/components/shared/PageSection";
import OrganisationsRepresentedSection from "@/components/shared/OrganisationsRepresentedSection";
import { Button } from "@/components/ui/button";


interface BaseSection {
  id?: string;
  type: string;
  hidden?: boolean;
  eyebrow?: string;
  heading?: string;
  body?: string;
  metrics?: { value: string; label: string }[];
  blocks?: { title: string; description?: string; opportunity?: string }[];
  cta?: { label: string; url: string };
}

interface PartnersPageRendererProps {
  sections?: BaseSection[];
  onRegister: () => void;
  onOpportunity?: (subject: string) => void;
}

const opportunityActions: Record<string, { label: string; subject: string }> = {
  sponsor: { label: "Sponsor an event", subject: "Sponsor an event" },
  programme: { label: "Contribute", subject: "Contribute to the programme" },
  develop: { label: "Develop an event", subject: "Develop an event with us" },
};

const partnershipStageIcons = [Megaphone, MessagesSquare, ChartNoAxesCombined];
const hubFeatureIcons = [CalendarDays, TrendingUp, UsersRound, FolderOpen, ClipboardList, PlayCircle];

function EventHubIllustration() {
  // A static, deliberately data-free illustration of the partner interface.
  // Never fetch private registration data or mount the authenticated dashboard here.
  return <figure className="min-w-0">
    <div className="overflow-hidden rounded-2xl border border-[#8FC7C1]/25 bg-[#08111f] shadow-xl">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 sm:px-5">
        <span className="font-display text-base font-medium text-[#f7f3eb]">Event Hub</span>
        <span className="inline-flex items-center gap-1.5 text-xs text-[#9bd3c8]"><LockKeyhole size={13} aria-hidden="true" /> Partner access</span>
      </div>
      <div className="space-y-4 p-4 sm:p-5">
        <div className="font-display text-xl text-[#f7f3eb]">Your event</div>
        <div aria-hidden="true" className="grid grid-cols-3 gap-1 rounded-lg border border-white/10 bg-[#122630] p-1 text-center text-[10px] leading-snug sm:text-xs">
          <span className="rounded-md bg-[#35C5BB] p-2 font-semibold text-[#08111f]">Registrants</span>
          <span className="rounded-md border border-white/10 p-2 text-white/75">Event information</span>
          <span className="rounded-md border border-white/10 p-2 text-white/75">Marketing &amp; gallery</span>
        </div>
        <div aria-hidden="true" className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2 sm:gap-3">
          <div className="rounded-xl border border-white/10 bg-[#122630] p-3 sm:p-4">
            <p className="text-xs font-medium text-white/85 sm:text-sm">Registrations</p>
            <p className="mt-2 font-display text-3xl leading-none text-[#35C5BB]">—</p>
            <div className="mt-4 h-2 rounded-full border border-[#35C5BB]/30 bg-[#19333f]" />
          </div>
          <div className="rounded-xl border border-white/10 bg-[#122630] p-3 sm:p-4">
            <p className="text-xs font-medium text-white/85 sm:text-sm">New in the last 3 days</p>
            <p className="mt-2 font-display text-3xl leading-none text-[#35C5BB]">—</p>
          </div>
        </div>
        <div aria-hidden="true" className="overflow-hidden rounded-xl border border-white/10">
          <div className="bg-[#122630] px-3 py-3 font-display text-sm font-medium">Registrants</div>
          <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,.8fr)] gap-2 bg-[#19333f] px-3 py-2 text-[10px] text-white/75 sm:text-xs"><span>Name &amp; role</span><span>Organisation</span><span>Registered</span></div>
          {[0,1,2].map(row => <div key={row} className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,.8fr)] items-center gap-3 border-t border-white/10 px-3 py-4"><div className="space-y-2"><span className="block h-2 w-4/5 rounded-full bg-white/20" /><span className="block h-1.5 w-3/5 rounded-full bg-white/10" /></div><span className="h-2 w-4/5 rounded-full bg-white/15" /><span className="h-2 w-3/4 rounded-full bg-white/10" /></div>)}
        </div>
      </div>
    </div>
    <figcaption className="mt-3 text-center text-xs leading-relaxed text-white/65">Illustration of the partner interface · no live guest data shown.</figcaption>
  </figure>;
}

const currentSponsors = getOrganisations().filter(organisation =>
  !organisation.partnershipTypes?.includes("media-partner")
);


// Keep each complete source logo inside its padded tile; transforms can clip wordmarks.

function JourneyHeading({ step, title, description, className = "mb-10" }: { step?: string; title?: string; description?: string; className?: string }) {
  return (
    <div className={`${className} max-w-2xl`}>
      {step && (title ? <p className="mb-3 site-eyebrow text-[#9bd3c8]">{step}</p> : <h2 className="mb-3 site-eyebrow text-[#9bd3c8]">{step}</h2>)}
      {title && <h2 className="site-heading text-[#f7f3eb]">{title}</h2>}
      {description && <p className="font-body mt-4 text-base leading-[1.6] text-slate-300">{description}</p>}
    </div>
  );
}

export default function PartnersPageRenderer({ sections, onRegister, onOpportunity }: PartnersPageRendererProps) {
  const reducedMotion = useReducedMotion();
  const [logosPaused, setLogosPaused] = useState(false);
  if (!Array.isArray(sections)) return null;
  const visible = sections.filter(section => !section.hidden);
  const visibleSections = visible;
  return (
    <>
      {visibleSections.map(section => {
        switch (section.type) {
          case "testimonials": {
            const items = homepageContent.sections.find(item => item.type === "testimonials")?.items?.filter(item => "quote" in item && !!item.name && partnerTestimonialNames.includes(item.name)) ?? [];
            if (!items.length) return null;
            return <div key={section.id ?? section.type} id="partner-perspectives">
              <TestimonialsSection section={{ heading: "Partner perspectives", styleTitle: { eyebrow: "WHAT OUR PARTNERS SAY" }, items }} />
            </div>;
          }
          case "authorityStrip":
            return <PageSection key={section.id ?? section.type} id={section.id} className="site-section-compact border-b border-white/10">
              <JourneyHeading title="Connect with the right people" description="Our invitation-only events bring together industry peers across broadcasting, streaming, studios, sports and media technology." className="mb-4" />
              {section.metrics?.length ? <div className="mb-6">
                <p className="site-eyebrow mb-6 text-[#8FC7C1]">2026 AUDIENCE SNAPSHOT</p>
                <dl className="grid md:grid-cols-3 md:gap-x-8">
                  {section.metrics.map(({ value, label }) => <div key={label} className="grid min-w-0 grid-cols-[128px_minmax(0,1fr)] items-center gap-x-5 border-t border-white/10 py-5 first:border-t-0 md:flex md:flex-col md:items-start md:gap-3 md:border-0 md:py-0">
                    <dt className="order-2 font-body text-base font-medium leading-[1.4] text-[#f7f3eb] md:text-xl">{label}</dt>
                    <dd className="order-1 font-display text-[48px] font-medium leading-none text-[#35C5BB] md:text-[64px]">{value}</dd>
                  </div>)}
                </dl>
                <p className="mt-5 max-w-3xl font-body text-sm leading-[1.6] text-white/65">Seniority is based on recorded job titles. C-suite guests are included in the senior leader count.</p>
              </div> : null}
              <a href="/community" className="site-secondary-action min-h-11">Explore the community</a>
            </PageSection>;
          case "partnerProcess":
            return <PageSection key={section.id ?? section.type} id={section.id} className="site-section-compact border-b border-white/10 bg-background">
              <JourneyHeading step={section.eyebrow} title={section.heading} />
              <ol className="max-w-4xl divide-y divide-white/10 text-[#f7f3eb]">
                {section.blocks?.map((step, index) => <li key={step.title} className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 py-5 first:pt-0 last:pb-0 md:grid-cols-[2rem_minmax(0,18rem)_minmax(0,1fr)] md:gap-x-6">
                  <p aria-hidden="true" className="font-display text-xl font-semibold text-[#8FC7C1]">{index + 1}</p>
                  <h3 className="font-display text-xl font-medium"><span className="sr-only">Step {index + 1}: </span>{step.title}</h3>
                  <p className="max-w-[65ch] font-body text-base leading-relaxed text-slate-300 col-start-2 md:col-start-auto">{step.description}</p>
                </li>)}
              </ol>
            </PageSection>;
          case "ourEvents":
            return <OurEventsSection presentation="editorial" key={section.id ?? section.type} section={section as React.ComponentProps<typeof OurEventsSection>["section"]} />;
          case "organisationsRepresented":
            return <OrganisationsRepresentedSection key={section.id ?? section.type} section={{ ...section, organisations: communityContent.sections.find(item => item.type === "organisations")?.organisations ?? [] }} />;
          case "partnersLogos":
            return (
              <PageSection key={section.id ?? section.type} id="partner-community" className="site-section-compact scroll-mt-28 border-b border-white/10 bg-background">
                <JourneyHeading step="THE PARTNER COMMUNITY" title="Our event partners" description={section.body} />
                {!reducedMotion && <Button type="button" size="sm" variant="outline" className="mb-4 min-h-11" aria-controls="partner-logo-carousel" onClick={()=>setLogosPaused(value=>!value)}>
                  {logosPaused ? "Resume partner logos" : "Pause partner logos"}
                </Button>}
                <div id="partner-logo-carousel" tabIndex={0} role="region" aria-label="Partner logos" aria-keyshortcuts="Space" aria-description={reducedMotion ? undefined : logosPaused ? "Logo movement paused. Press Space to resume." : "Press Space to pause logo movement."}
                  onKeyDown={event => { if (!reducedMotion && event.target === event.currentTarget && event.key === " ") { event.preventDefault(); setLogosPaused(value => !value); } }} className="group overflow-hidden rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35C5BB]">
                  {/* Equal-width sequences keep the existing half-track animation seamless. */}
                  <div style={{ animationDuration: "53.333333s", animationPlayState: logosPaused ? "paused" : undefined }} className="flex w-max motion-safe:animate-scroll group-hover:[animation-play-state:paused] group-focus-within:[animation-play-state:paused] motion-reduce:w-full motion-reduce:animate-none">
                    {[false, true].map(duplicate => (
                      <ul key={String(duplicate)} aria-hidden={duplicate || undefined}
                        className={`flex shrink-0 gap-3 pr-3 ${duplicate ? "motion-reduce:hidden" : "motion-reduce:grid motion-reduce:w-full motion-reduce:grid-cols-2 motion-reduce:pr-0 sm:motion-reduce:grid-cols-3 lg:motion-reduce:grid-cols-7"}`}>
                        {currentSponsors.map(sponsor => (
                          <li key={sponsor.src} id={!duplicate && sponsor.id && getOrganisationById(sponsor.id) ? `organisation-${sponsor.id}` : undefined} className="flex h-24 w-44 sm:h-28 sm:w-52 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-4 motion-reduce:w-auto">
                            <img src={contentImage(sponsor.src)} alt={duplicate ? "" : sponsor.alt || sponsor.name || "Organisation logo"} loading="eager" className="h-full w-full max-w-full object-contain" />
                          </li>
                        ))}
                      </ul>
                    ))}
                  </div>
                </div>


              </PageSection>
            );
          case "partnersBenefits":
            return (
              <PageSection key={section.id ?? section.type} id="partner-objectives" className="site-section-compact scroll-mt-28 border-b border-white/10 bg-background">
                <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-14">
                  <div className="min-w-0">
                    <JourneyHeading step={section.eyebrow || "THE EVENT HUB"} title={section.heading} className="mb-5" />
                    <div className="mb-6 space-y-4 text-base leading-relaxed text-slate-300">{section.body?.split(/\n\s*\n/).filter(Boolean).map((paragraph,index) => <p key={index}>{paragraph}</p>)}</div>
                    <h3 className="mb-3 font-display text-base font-medium text-[#f7f3eb]">Available to your team</h3>
                    <ul className="grid gap-x-4 gap-y-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                      {(section.blocks ?? []).map((benefit, index) => {
                        const Icon = hubFeatureIcons[index] ?? CalendarDays;
                        return <li key={benefit.title} className="flex items-start gap-3 text-base leading-relaxed text-white/85">
                          <Icon size={20} strokeWidth={1.6} className="mt-1 shrink-0 text-primary" aria-hidden="true" />
                          <span>{benefit.title}</span>
                        </li>;
                      })}
                    </ul>
                    <p className="mt-4 max-w-[55ch] text-sm leading-relaxed text-white/65">Guest information is subject to event access permissions. Reports and published resources are available as released.</p>
                  </div>
                  <EventHubIllustration />
                </div>
              </PageSection>
            );
          case "partnersTiers":
            return (
              <PageSection key={section.id ?? section.type} id="partner-formats" className="site-section-compact scroll-mt-28 border-b border-white/10 bg-background">
                <JourneyHeading title={section.heading} description={section.body} className="mb-8 !max-w-[70ch]" />
                <ol className="grid gap-4 md:grid-cols-3 lg:gap-6">
                  {(section.blocks ?? []).map((block,index) => {
                    const Icon = partnershipStageIcons[index] ?? MessagesSquare;
                    return <li key={block.title} className="flex min-w-0 flex-col rounded-2xl border border-[#8FC7C1]/20 bg-[#172b31] p-5 sm:p-6 lg:p-7">
                      <div className="mb-5 flex items-center justify-between gap-3 border-b border-[#8FC7C1]/20 pb-5">
                        <span aria-hidden="true" className="font-display text-[44px] font-light leading-none tracking-tight text-[#35C5BB] lg:text-[54px]">{String(index+1).padStart(2,"0")}</span>
                        <Icon size={32} strokeWidth={1.4} className="shrink-0 text-[#9bd3c8]" aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-2xl font-light leading-tight text-[#f7f3eb]">{block.title}</h3>
                      <ul className="mt-4 space-y-3 text-base leading-relaxed text-white/80">
                        {(block.description ?? "").split("\n").filter(Boolean).map(item => <li key={item} className="flex items-baseline gap-2"><span aria-hidden="true" className="text-[#35C5BB]">·</span><span><ContextualText text={item} links={COMMUNITY_CONTEXT_LINKS} /></span></li>)}
                      </ul>
                    </li>;
                  })}
                </ol>
                <p className="mt-5 text-sm leading-relaxed text-white/65">Opportunities vary according to the event format and agreed partnership.</p>
              </PageSection>
            );
          case "partnerOpportunities":
            return (
              <PageSection key={section.id ?? section.type} id="partner-opportunities" className="site-section-compact scroll-mt-28 lg:scroll-mt-48 border-b border-white/10 bg-background">
                <JourneyHeading step={section.eyebrow} title={section.heading} description={section.body} className="mb-10 !max-w-[70ch]" />
                <div className="grid gap-8 md:grid-cols-3">
                  {(section.blocks ?? []).map(block => {
                    const action = section.type === "partnerOpportunities" && block.opportunity ? opportunityActions[block.opportunity] : undefined;
                    return (
                    <article key={block.title} className="flex h-full min-w-0 flex-col border-t border-white/10 pt-6">
                      <h3 className="font-display text-2xl font-light text-[#f7f3eb]">{block.title}</h3>
                      {block.description?.includes("\n") ? <ul className="mt-3 list-disc space-y-2 pl-4 text-base leading-relaxed text-slate-300 md:mt-4">
                        {block.description.split("\n").filter(Boolean).map(item => <li key={item}><ContextualText text={item} links={COMMUNITY_CONTEXT_LINKS} /></li>)}
                      </ul> : <p className="mt-3 text-base md:mt-4 leading-relaxed text-slate-300"><ContextualText text={block.description ?? ""} links={COMMUNITY_CONTEXT_LINKS} /></p>}
                      {action && onOpportunity && <div className="mt-auto pt-6"><Button type="button" variant="outline" size="lg" className="h-12 w-full whitespace-normal rounded-full border-[#35C5BB]/40 bg-[#101d24] px-3 text-center text-[#9bd3c8] hover:bg-[#35C5BB]/15 hover:text-[#f7f3eb]" onClick={() => onOpportunity(action.subject)}>{action.label}</Button></div>}
                    </article>
                  );})}
                </div>

              </PageSection>
            );
          case "joinUs":
            return (
              <ClosingCTA key={section.id ?? section.type} id="partner-conversation" eyebrow={section.eyebrow} heading={section.heading}
                support={section.body && <p>{section.body}</p>}
                action={
                  partnershipEnquiriesEnabled || import.meta.env.DEV
                    ? <div className="flex flex-wrap gap-3">
                        {section.cta && <Button variant="brand" size="lg" asChild><a href={section.cta.url}>{section.cta.label}</a></Button>}
                        <Button variant="outline" size="lg" className="rounded-full" onClick={onRegister}>Register partnership interest</Button>
                      </div>
                    : section.cta && <Button variant="brand" size="lg" asChild><a href={section.cta.url}>{section.cta.label}</a></Button>
                } />
            );
          default:
            return null;
        }
      })}
    </>
  );
}
