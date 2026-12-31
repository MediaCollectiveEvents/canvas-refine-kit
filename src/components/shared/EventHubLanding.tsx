import type { ReactNode } from "react";
import EventHubEventChoice from "./EventHubEventChoice";
import { CalendarDays, ClipboardList, FolderOpen, TrendingUp, UsersRound } from "lucide-react";

const features = [
  [UsersRound, "Registrant information", "View registrant details for your events."],
  [TrendingUp, "Registration progress", "Track registration numbers and monitor progress in the lead-up to each event."],
  [ClipboardList, "Attendance reports", "Access post-event attendance information and reports."],
  [FolderOpen, "Marketing resources", "Access promotional materials and event assets."],
  [CalendarDays, "Your events", "Find information and resources for the events you support."],
] as const;

type Props = {
  passwordMode: boolean;
  busy: boolean;
  onModeChange: (password: boolean) => void;
  children: ReactNode;
};

export default function EventHubLanding({ passwordMode, busy, onModeChange, children }: Props) {
  return (
  <div className="site-gutter py-8 md:py-10">
    <div className="site-container grid max-w-6xl items-start gap-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-x-10 lg:gap-x-16">
      <section aria-labelledby="hub-welcome" className="md:col-start-1 md:row-start-1">
        <p className="site-eyebrow mb-3 text-[#8FC7C1]">EXCLUSIVE PARTNER ACCESS</p>
        <h1 id="hub-welcome" className="font-display text-3xl font-light leading-tight sm:text-4xl">Welcome to the Event Hub</h1>
        <p className="mt-3 max-w-[55ch] text-base leading-relaxed text-white/80 sm:text-lg">
          The Event Hub provides event partners and sponsors with exclusive access to registrant information, registration progress, attendance reports and marketing resources.
        </p>
      </section>

      <section aria-label="Event Hub account access" className="min-w-0 rounded-2xl border border-white/15 bg-[#122630] p-5 sm:p-6 md:col-start-2 md:row-span-2 md:row-start-1">
        <EventHubEventChoice current="off-air" busy={busy} />
        <div role="group" aria-label="Sign-in options" className="mb-5 grid grid-cols-2 border-b border-white/15">
          {[[true, "Returning user"], [false, "First-time access"]].map(([mode, label]) => (
            <button
              key={String(mode)}
              type="button"
              aria-pressed={passwordMode === mode}
              disabled={busy}
              onClick={() => onModeChange(Boolean(mode))}
              className="min-h-11 border-b-2 border-transparent px-2 text-sm font-medium text-white/75 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60 aria-pressed:border-primary aria-pressed:text-primary"
            >
              {label}
            </button>
          ))}
        </div>
        {children}
        <div className="mt-4 border-t border-white/15 pt-3 text-sm text-white/75">
          <p className="flex flex-wrap items-center gap-x-2">
            Need help accessing your account?
            <a href="mailto:chris@mediacollective.events" className="inline-flex min-h-11 items-center text-primary underline underline-offset-4">Contact us</a>
          </p>
          <p className="text-white/65">Private access for authorised event partners and sponsors.</p>
        </div>
      </section>

      <ul aria-label="Information and resources" className="space-y-4 md:col-start-1 md:row-start-2">
        {features.map(([Icon, title, description]) => (
          <li key={title} className="flex items-start gap-3">
            <Icon size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-[#8FC7C1]" aria-hidden="true" />
            <div>
              <h2 className="font-display text-sm font-semibold text-white">{title}</h2>
              <p className="mt-0.5 text-sm leading-relaxed text-white/75">{description}</p>
            </div>
          </li>
        ))}
      </ul>

    </div>
  </div>
  );
}
