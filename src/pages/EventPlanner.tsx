import { useState } from "react";
import { Link } from "react-router-dom";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import Seo from "@/components/shared/Seo";
import PageSection from "@/components/shared/PageSection";
import { formatEventDate, getAllEvents, getPartnerOrganiser, EVENT_EXPERIENCE_FILTERS, type EventExperienceFilter } from "@/lib/events";
import { getIndustryPlannerMonths, getIndustryPlannerYears, getIndustryEvents, getPlannerLocations, filterPlannerEntriesByTime, filterPlannerEntriesByQuery, PLANNER_SOURCES, showsPlannerExperiences, type PlannerSource, type PlannerEntry } from "@/lib/industryEvents";

const industryEvents = getIndustryEvents().filter(event => event.status === "confirmed");
const mediaEvents = getAllEvents();
const years = getIndustryPlannerYears(mediaEvents, industryEvents);
const description = "Plan your year across broadcast, streaming and media. Explore Media Collective gatherings alongside independently organised industry events.";
const control = "mt-2 block min-h-11 w-full rounded-lg border border-white/25 bg-[#102630] px-3 text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";
const linkClass = "text-primary underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary";

function PlannerCard({entry,year}:{entry:PlannerEntry;year:number}){
  if(entry.kind==="media-collective"){
    const event=entry.event;
    return <article className="border-l-2 border-primary pl-3">
      <p className="text-xs text-primary">{event.partnerEvent?"Partner event":"The Media Collective"}</p>
      <p className="mt-1 text-sm text-white/70"><time dateTime={event.date}>{formatEventDate(event.date).replace(" "+year,"")}</time></p>
      <h3 className="mt-1 break-words font-display text-base font-medium"><Link className={linkClass} to={"/events/"+event.id}>{event.title}</Link></h3>
      <p className="mt-1 text-sm text-white/70">{[event.venue,event.location].filter(Boolean).join(" · ")}</p>
      {event.partnerEvent&&getPartnerOrganiser(event)&&<p className="mt-1 text-xs text-white/65">Organiser: {getPartnerOrganiser(event)}</p>}
    </article>;
  }
  const event=entry.event;
  return <article className="border-l-2 border-white/20 pl-3">
    <p className="text-xs text-white/60">{event.category==="trade-show"?"Industry show":"Industry event"}</p>
    <p className="mt-1 text-sm text-white/70"><time dateTime={event.startDate}>{formatEventDate(event.startDate!).replace(" "+year,"")}</time>{event.endDate&&event.endDate!==event.startDate&&<> – <time dateTime={event.endDate}>{formatEventDate(event.endDate).replace(" "+year,"")}</time></>}</p>
    <h3 className="mt-1 break-words font-display text-base font-medium"><a href={event.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-white/35 underline-offset-4 hover:text-primary">{event.name}</a></h3>
    <p className="mt-1 text-sm text-white/70">{[event.city,event.country].filter(Boolean).join(" · ")}</p>
    <p className="mt-1 text-xs text-white/60">{event.organiser}</p>
  </article>;
}

export default function EventPlanner(){
  const now=new Date();
  const currentYear=Number(new Intl.DateTimeFormat("en-GB",{year:"numeric",timeZone:"Europe/London"}).format(now));
  const defaultYear=years.find(y=>getIndustryPlannerMonths(y,"all",mediaEvents,industryEvents).some(month=>filterPlannerEntriesByTime(month.entries,true,now).length>0))??years.at(-1)??currentYear;
  const [year,setYear]=useState(defaultYear);
  const [source,setSource]=useState<PlannerSource>("all");
  const [city,setCity]=useState("all");
  const [experience,setExperience]=useState<EventExperienceFilter>("all");
  const [query,setQuery]=useState("");
  const [upcomingOnly,setUpcomingOnly]=useState(false);
  const locations=getPlannerLocations(year,mediaEvents,industryEvents);
  const months=getIndustryPlannerMonths(year,source==="external"?"all":experience,mediaEvents,industryEvents,city,source)
    .map(month=>({...month,entries:filterPlannerEntriesByQuery(filterPlannerEntriesByTime(month.entries,upcomingOnly,now),query)}));
  const visibleCount=months.reduce((count,month)=>count+month.entries.length,0);
  function reset(){setSource("all");setCity("all");setExperience("all");setQuery("");setUpcomingOnly(false);}
  return <div className="min-h-screen site-surface-dark text-[#f7f3eb] font-body">
    <Seo title={year+" Year Event Planner — The Media Collective"} description={description} url="/eventhub/planner" noindex/>
    <Header/>
    <main id="main-content" tabIndex={-1} className="site-header-clearance">
      <PageSection className="border-b border-white/10">
        <Link to="/eventhub/" className={linkClass}>Back to the Event Hub</Link>
        <h1 className="site-page-h1 mt-4 font-display font-light leading-[1.12] tracking-[-0.035em]">{year} Year Event Planner</h1>
        <p className="mt-4 max-w-[65ch] text-white/75">{description}</p>
      </PageSection>
      <PageSection variant="accent" className="!py-6 border-b border-white/10">
        <div role="group" aria-label="Planner year" className="flex flex-wrap gap-5">
          {years.map(option=><button type="button" key={option} aria-pressed={year===option} onClick={()=>{setYear(option);setCity("all");}} className={year===option?"border-b-2 border-primary py-2 font-medium text-primary":"py-2 text-white/75"}>{option}</button>)}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className="text-sm text-white/80">Search events<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name, organiser, location…" className={control}/></label>
          <label className="text-sm text-white/80">Event source<select value={source} onChange={e=>setSource(e.target.value as PlannerSource)} className={control}>{PLANNER_SOURCES.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
          <label className="text-sm text-white/80">Location<select value={city} onChange={e=>setCity(e.target.value)} className={control}><option value="all">All locations</option>{locations.map(location=><option key={location} value={location}>{location}</option>)}</select></label>
          {showsPlannerExperiences(source)&&<label className="text-sm text-white/80">Media Collective experience<select value={experience} onChange={e=>setExperience(e.target.value as EventExperienceFilter)} className={control}>{EVENT_EXPERIENCE_FILTERS.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}
        </div>
        {showsPlannerExperiences(source)&&experience!=="all"&&source==="all"&&<p className="mt-2 text-xs text-white/65">Experience filters apply only to Media Collective events.</p>}
        <div className="mt-5 flex flex-wrap items-center gap-5">
          <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={upcomingOnly} onChange={e=>setUpcomingOnly(e.target.checked)}/>Upcoming only</label>
          <button type="button" onClick={reset} className={linkClass}>Reset filters</button>
          <p role="status" className="text-sm text-white/70">{visibleCount} {visibleCount===1?"event":"events"} shown</p>
        </div>
      </PageSection>
      <PageSection>
        <div id="year-planner" className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {months.map(month=>{
            const name=new Intl.DateTimeFormat("en-GB",{month:"long",timeZone:"UTC"}).format(new Date(Date.UTC(year,month.month-1,1)));
            return <section key={month.month} aria-labelledby={"month-"+month.month} className="min-w-0 border-t border-white/20 pt-4">
              <h2 id={"month-"+month.month} className="font-display text-2xl font-light text-primary">{name}</h2>
              {month.entries.length?<div className="mt-5 space-y-5">{month.entries.map(entry=><PlannerCard key={entry.kind+"-"+entry.event.id} entry={entry} year={year}/>)}</div>:<p className="mt-3 text-sm text-white/55">{month.announcedCount?"No matching events":"No dated events announced"}</p>}
            </section>;
          })}
        </div>
        <p className="mt-8 text-sm text-white/65">Dates can change. Check the organiser's official information before making arrangements. Unverified and undated editions are excluded from this preview.</p>
      </PageSection>
    </main>
    <Footer/>
  </div>;
}
