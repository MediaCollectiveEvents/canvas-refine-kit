import type { ReactNode } from "react";
import type { EventItem } from "@/lib/events";
import type { Contributor, SponsorLogo } from "@/lib/contentMetadata";
import { getEventParticipants, type EventParticipantSources } from "@/lib/eventParticipants";
import { contentImage } from "@/lib/contentImages";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return <section aria-label={title} className="border-t border-white/10 py-8 md:py-10">
    <h2 className="mb-5 font-display text-2xl font-light md:text-3xl">{title}</h2>
    {children}
  </section>;
}

function safeImage(src?: string) {
  return src && !/[\\\r\n]/.test(src) && /^(https?:\/\/|\/(?!\/))/.test(src) ? contentImage(src) : undefined;
}

function Speaker({ person }: { person: Contributor }) {
  const image = safeImage(person.image);
  return <div className="flex min-w-0 items-start gap-3">
    {image && <img src={image} alt="" loading="lazy" width={80} height={80} className="size-16 shrink-0 rounded-full object-cover sm:size-20" />}
    <div className="min-w-0">
    <p className="break-words text-lg font-medium">{person.displayName}</p>
    {(person.role || person.organisation) && <p className="mt-1 text-sm text-muted-foreground">{[person.role, person.organisation].filter(Boolean).join(" · ")}</p>}
    {person.biography && <p className="mt-3 whitespace-pre-line text-base leading-relaxed text-foreground/80">{person.biography}</p>}
    </div>
  </div>;
}

function Organisations({ title, organisations }: { title: string; organisations: SponsorLogo[] }) {
  if (!organisations.length) return null;
  return <Section title={title}><ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
      {organisations.map(sponsor => <li key={sponsor.id} className="min-w-0">
        {safeImage(sponsor.src) && <img src={safeImage(sponsor.src)} alt="" loading="lazy" className="mb-2 h-16 w-full max-w-44 rounded-lg bg-white p-3 object-contain sm:h-20" />}
        {sponsor.website && /^https?:\/\//i.test(sponsor.website) ? <a href={sponsor.website} target="_blank" rel="noopener noreferrer" className="break-words text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">{sponsor.name}<span className="sr-only"> (opens in a new tab)</span></a> : <p className="break-words font-medium">{sponsor.name}</p>}
      </li>)}
    </ul></Section>;
}

export default function EventParticipants({ event, sources }: { event: EventItem; sources?: EventParticipantSources }) {
  const { sponsors, mediaPartners, speakers, panels } = getEventParticipants(event, sources);
  return <>
    <Organisations title="Sponsors" organisations={sponsors} />
    <Organisations title="Media partners" organisations={mediaPartners} />
    {speakers.length > 0 && <Section title="Speakers"><ul className="grid gap-8 sm:grid-cols-2">
      {speakers.map(person => <li key={person.id}><Speaker person={person} /></li>)}
    </ul></Section>}
    {panels.length > 0 && <Section title="Panels"><ol className="divide-y divide-white/10">
      {panels.map((panel, index) => <li key={index} className="grid min-w-0 gap-2 py-5 first:pt-0 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-5">
        {panel.time && <p className="text-sm font-medium text-primary sm:pt-1">{panel.time}</p>}
        <div className="min-w-0 sm:col-start-2">
          <h3 className="break-words font-display text-xl">{panel.title}</h3>
          {panel.description && <p className="mt-2 max-w-[65ch] whitespace-pre-line text-base leading-relaxed text-foreground/80">{panel.description}</p>}
          {panel.moderator && <div className="mt-4"><p className="mb-2 text-sm font-medium text-muted-foreground">Moderator</p><Speaker person={panel.moderator} /></div>}
          {panel.speakers.length > 0 && <ul aria-label="Panellists" className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {panel.speakers.map(person => <li key={person.id}><Speaker person={person} /></li>)}
          </ul>}
        </div>
      </li>)}
    </ol></Section>}
  </>;
}
