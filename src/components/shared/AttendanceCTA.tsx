import ClosingCTA from "./ClosingCTA";
import { useState } from "react";
import { useLocation } from "react-router-dom";
import { EventRegistrationForm } from "@/components/shared/LazyEnquiryForms";
import { Button } from "@/components/ui/button";
import { getUpcomingEvents } from "@/lib/events";

export default function AttendanceCTA({ calendarContext = false }: { calendarContext?: boolean }) {
  const [open, setOpen] = useState(false);
  const [nextEvent] = getUpcomingEvents(1);
  const isHomepage = useLocation().pathname === "/";

  return (
    <>
      <EventRegistrationForm attendanceOnly event={nextEvent} preselectedEvent={nextEvent ? undefined : "all-events"} open={open} onOpenChange={setOpen} />
      <ClosingCTA
        heading={isHomepage ? "Come to our next event" : nextEvent ? calendarContext ? "Want to attend a Media Collective event?" : "Want to attend our next event?" : "Interested in a future event?"}
        support={<p>{isHomepage ? "Attendance is curated. Check the individual event page for attendance arrangements." : "Request an invitation to a Media Collective event. Attendance is curated; arrangements vary by event."}</p>}
        action={<Button variant="brand" size="lg" onClick={() => setOpen(true)}>Request an invitation</Button>}
      />
    </>
  );
}
