import { eventsSeo } from "@/lib/pageSeo";
import Seo from "@/components/shared/Seo";
import React, { useEffect } from "react";
import { useLocation } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import EventsListing from "@/components/sections/EventsListing";

import { getEventContent } from "@/lib/events";
import { isEventHubStaging } from "@/lib/event-hub-backend";

const Events: React.FC = () => {
  const eventContent = getEventContent();
  const { hash, key } = useLocation();
  useEffect(() => {
    if (hash !== "#attending") return;
    const section = document.getElementById("attending");
    section?.scrollIntoView({ block: "start" });
    section?.focus({ preventScroll: true });
  }, [hash, key]);
  return (
    <div className="min-h-screen bg-background">
      <Seo {...eventsSeo(eventContent)} />
      <Header />
      <EventsListing showPlanner={isEventHubStaging} />
      <Footer />
    </div>
  );
};

export default Events;
