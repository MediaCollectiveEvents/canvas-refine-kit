import { useRef, useState } from "react";
import { Linkedin } from "lucide-react";
import { Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { ContactForm } from "@/components/shared/LazyEnquiryForms";
import PageSection from "@/components/shared/PageSection";
import Seo from "@/components/shared/Seo";
import { Button } from "@/components/ui/button";
import { contentImage } from "@/lib/contentImages";
import { getPublicMediaPartners } from "@/lib/organisations";
import { getContributors } from "@/lib/contributors";
import type { Contributor } from "@/lib/contentMetadata";

const tagline = "Inspire. Connect. Thrive.";

function Profile({ person, compact = false, showBiography = true }: { person: Contributor; compact?: boolean; showBiography?: boolean }) {
  const kazPortrait = person.id === "kaz-pearman";
  const circularPortrait = person.id === "chris-parry" || kazPortrait;
  const role = [person.role, person.organisation].filter(Boolean).join(" · ");

  return (
    <article className="min-w-0">
      {person.image && (
        <div className={`mb-5 w-full overflow-hidden ${circularPortrait ? "aspect-square rounded-full" : "aspect-[4/5] rounded-lg"} ${compact ? "max-w-40" : "max-w-56"}`}>
          <img
            src={person.image}
            alt={person.displayName}
            loading="lazy"
            className={`h-full w-full object-cover ${kazPortrait ? "scale-[1.39] object-[50%_45%]" : ""}`}
          />
        </div>
      )}
      <h3 className="font-display text-2xl font-light leading-tight">{person.displayName}</h3>
      {role && <p className="mt-2 text-base text-[#9bd3c8]">{role}</p>}
      {showBiography && person.biography && (
        <p className="mt-4 max-w-[58ch] whitespace-pre-line text-base leading-relaxed text-white/80">
          {person.biography}
        </p>
      )}
      {person.linkedinUrl && (
        <a
          href={person.linkedinUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${person.displayName} on LinkedIn (opens in a new tab)`}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm text-primary underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
        >
          <Linkedin size={17} aria-hidden="true" /> LinkedIn
        </a>
      )}
    </article>
  );
}

function MediaPartners({ contributors }: { contributors: Contributor[] }) {
  const partners = getPublicMediaPartners();
  if (!partners.length) return null;

  return (
    <PageSection aria-labelledby="media-partners" className="site-section-compact">
      <h2 id="media-partners" className="site-heading">Our Media Partners</h2>
      <ul className="mt-7 grid gap-8 sm:grid-cols-2 lg:grid-cols-3 lg:gap-12">
        {partners.map(partner => {
          const representatives = (partner.representativeIds ?? []).flatMap(id => {
            const matches = contributors.filter(person => person.id === id);
            return matches.length === 1 ? matches : [];
          });
          return (
            <li key={partner.id} className="min-w-0">
              <div className="mb-5 flex h-20 max-w-56 items-center justify-center rounded-lg bg-white p-4">
                <img src={contentImage(partner.src)} alt="" loading="lazy" className="max-h-full max-w-full object-contain" />
              </div>
              <h3 className="font-display text-2xl font-light leading-tight">{partner.name}</h3>
              {partner.description && <div className="mt-3 space-y-3 text-base leading-relaxed text-white/80">{partner.description.split(/\n\s*\n/).map((paragraph,index)=><p key={index}>{paragraph}</p>)}</div>}
              {partner.contribution && <p className="mt-3 text-sm leading-relaxed text-white/75"><span className="font-medium text-primary">Focus: </span>{partner.contribution}</p>}
              {(partner.website || partner.linkedinUrl) && (
                <div className="mt-2 flex flex-wrap gap-x-5">
                  {partner.website && <a href={partner.website} aria-label={`${partner.name} website`} className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4">Website</a>}
                  {partner.linkedinUrl && <a href={partner.linkedinUrl} aria-label={`${partner.name} on LinkedIn`} className="inline-flex min-h-11 items-center text-sm text-primary underline underline-offset-4">LinkedIn</a>}
                </div>
              )}
              {representatives.length > 0 && (
                <div className="mt-5 space-y-5 border-t border-white/10 pt-5">
                  {representatives.map(person => <Profile key={person.id} person={person} compact showBiography={false} />)}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </PageSection>
  );
}

export default function Team() {
  const [contactOpen, setContactOpen] = useState(false);
  const contactButton = useRef<HTMLButtonElement>(null);
  const contributors = getContributors();
  const people = contributors
    .filter(person => person.teamGroup)
    .sort((a, b) => (a.teamOrder ?? 999) - (b.teamOrder ?? 999) || a.displayName.localeCompare(b.displayName, "en-GB"));
  const team = people.filter(person => person.teamGroup === "founder" || person.teamGroup === "core");
  const collaborators = people.filter(person => person.teamGroup === "collaborator");

  return (
    <div className="min-h-screen bg-[#101d24] text-[#f7f3eb]">
      <Seo title="The People Behind The Media Collective — Staging" noindex />
      <Header />
      <ContactForm open={contactOpen} onOpenChange={setContactOpen} fallbackFocusRef={contactButton} />
      <main id="main-content" tabIndex={-1} className="site-header-clearance">
        <PageSection aria-labelledby="team-intro" className="site-section-compact">
          <div className="grid items-end gap-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
            <div>
              <p className="site-eyebrow mb-4 text-[#8FC7C1]">THE PEOPLE BEHIND THE COLLECTIVE</p>
              <h1 id="team-intro" className="font-display text-[clamp(2rem,4.2vw,3.5rem)] font-light leading-[1.12] tracking-tight">
                Different perspectives.<br />Shared purpose.
              </h1>
            </div>
            <div className="max-w-[49ch]">
              <p className="text-lg leading-relaxed text-white/80">
                Our team brings different skills, perspectives and ideas to The Media Collective, with a shared passion for creating experiences that connect and inspire people.
              </p>
              <p className="mt-4 font-display text-base font-medium text-primary">{tagline}</p>
            </div>
          </div>
          <img
            src="/uploads/team/off-air-team.jpeg"
            alt="Four people on stage at OFF AIR beside the event’s title screen"
            width={2048}
            height={512}
            className="mt-7 h-auto w-full rounded-lg sm:mt-9"
          />
        </PageSection>

        <PageSection aria-labelledby="our-team" className="site-section-compact !bg-[#13232b]">
          <h2 id="our-team" className="site-heading">Our Team</h2>
          <div className="mt-7 grid gap-8 md:grid-cols-2 lg:gap-14">
            {team.map(person => <Profile key={person.id} person={person} />)}
          </div>
        </PageSection>

        <MediaPartners contributors={contributors} />

        <PageSection aria-labelledby="collaborators" className="site-section-compact">
          <div className="grid gap-5 md:grid-cols-[1fr_1.4fr] lg:gap-14">
            <div>
              <p className="site-eyebrow mb-3 text-[#8FC7C1]">OUR WIDER NETWORK</p>
              <h2 id="collaborators" className="site-heading">Better together.</h2>
            </div>
            <p className="max-w-[62ch] text-base leading-relaxed text-white/80 md:self-end">
              The Media Collective extends beyond our core team. We work with a wider network of industry professionals, creative thinkers and organisations who contribute their time, expertise and perspectives to help shape what we do.
            </p>
          </div>
          {collaborators.length > 0 && (
            <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {collaborators.map(person => <Profile key={person.id} person={person} compact />)}
            </div>
          )}
        </PageSection>

        <PageSection aria-labelledby="team-community" className="site-section-compact !bg-[#172b31]">
          <h2 id="team-community" className="site-heading">Be part of what comes next.</h2>
          <p className="mt-4 max-w-[65ch] text-base leading-relaxed text-white/80">
            Whether you're looking to connect, contribute, collaborate or simply meet new people, there's a place for you in The Media Collective.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild variant="brand"><Link to="/community">Explore our community</Link></Button>
            <Button ref={contactButton} variant="outline" onClick={() => setContactOpen(true)}>Get involved</Button>
          </div>
          <p className="mt-6 font-display text-base font-medium text-primary">{tagline}</p>
        </PageSection>
      </main>
      <Footer hideAttendanceCTA />
    </div>
  );
}
