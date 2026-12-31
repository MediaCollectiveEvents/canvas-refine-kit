import { Link } from "react-router-dom";

const events = [
  { id: "off-air", label: "OFF AIR 2026", path: "/eventhub/" },
  { id: "mpts", label: "MPTS Reception 2027", path: "/eventhub/mpts-reception-2027/" },
] as const;

export default function EventHubEventChoice({ current, busy = false }: { current: typeof events[number]["id"]; busy?: boolean }) {
  const itemClass = "flex min-h-12 items-center justify-center rounded-full border px-4 py-2 text-center text-sm font-medium leading-snug";
  return (
    <nav aria-label="Choose your event" className="mb-5 max-w-lg">
      <p className="mb-2 text-sm text-white/75">Choose your event</p>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {events.map(event => (
          <li key={event.id}>
            {event.id === current ? (
              <span aria-current="page" className={`${itemClass} border-primary bg-primary/10 text-primary`}>{event.label}</span>
            ) : busy ? (
              <span aria-disabled="true" className={`${itemClass} border-white/20 text-white/45`}>{event.label}</span>
            ) : (
              <Link to={event.path} className={`${itemClass} border-white/25 text-white/85 hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary`}>{event.label}</Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
