import { Button } from '@/components/ui/button';

const feedbackGroups = [
  {
    title: 'Sponsor endorsements',
    quotes: [
      ['Great event! Proud to be a sponsor!', 'Dom Robinson, Norsk'],
      ["Some of the best panel sessions I've seen for ages – a great event.", 'Matthew Williams-Neale, Appear'],
      ['We really enjoyed the whole thing. Such a great atmosphere and great people too. Exactly as you promised!', 'Barney MacDonald, Waldo'],
    ],
  },
  {
    title: 'Industry feedback',
    quotes: [
      ['Fantastic energy in the room, thought-provoking discussions and some refreshingly open conversations about the challenges and opportunities facing our industry.', 'Tuncay Pervaz, Tunpers'],
      ['Stimulating conversation both on the panels and afterwards.', 'Stephen Stewart, Levira'],
      ['Great event and great connections.', 'Paskell Etesse'],
      ['Great event, you certainly pack out the room!', 'Ben Schofield, GC-SC'],
      ["Can't wait for the next one!", 'Nic Kemp, Adobe'],
    ],
  },
];

const organiserMetrics = { impressions: 4580, engagements: 184, reposts: 31, posts: 7 };
export const offAirImpressionsLabel = `${(Math.floor(organiserMetrics.impressions / 500) * 500).toLocaleString('en-GB')}+`;

const editorialLinks = [
  {
    title: 'Three predictions about the future of TV',
    url: 'https://www.decodetv.com/2026/11/25/off-air-three-predictions-about-the-future-of-tv/',
    credit: 'decodeTV original · Stuart Thomson · 25 Nov 2026',
    republication: 'https://rethinkresearch.biz/articles/off-air-three-predictions-about-the-future-of-tv/',
  },
  {
    title: 'The OFF AIR Debrief: 2026 in review',
    url: 'https://www.decodetv.com/2026/12/01/the-off-air-debrief-2026-in-review/',
    credit: 'decodeTV · Stuart Thomson · 1 Dec 2026',
  },
  {
    title: 'OFF AIR: the effective uses of AI',
    url: 'https://www.decodetv.com/2026/11/26/off-air-the-effective-uses-of-ai/',
    credit: 'decodeTV · Stuart Thomson · 26 Nov 2026',
  },
  {
    title: 'Off-air – talking about Television',
    url: 'https://iannock.substack.com/p/off-air-talking-about-television',
    credit: 'Substack · Ian Nock · 1 Dec 2026',
  },
];

const editorialLinkClass = 'text-primary underline underline-offset-4';
const coverageHeadingClass = 'font-display text-lg font-semibold leading-snug sm:text-xl';
const coverageTitleClass = `text-base font-semibold leading-snug ${editorialLinkClass}`;
const coverageDetailClass = 'text-sm leading-relaxed';

export function OffAirPressCoverage() {
  return (
    <section className="rounded-xl bg-[#122630] p-5 sm:p-6">
      <h3 className={coverageHeadingClass}>Press coverage</h3>
      <ul className="mt-2 divide-y divide-white/10">
        {editorialLinks.map(({ title, url, credit, republication }) => (
          <li key={url} className="py-3">
            <a className={coverageTitleClass} href={url}>{title}</a>
            <p className={`mt-1 text-white/70 ${coverageDetailClass}`}>{credit}</p>
            {republication && <a className={`mt-1 inline-block ${coverageDetailClass} ${editorialLinkClass}`} href={republication}>Faultline/Rethink republication</a>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function FeedbackQuote({ entry, featured = false }: { entry: string[]; featured?: boolean }) {
  const [quote, attribution] = entry;
  return <figure className={featured ? "rounded-xl bg-[#18333e] p-6 sm:p-8" : "rounded-xl bg-[#122630] p-5"}>
    <blockquote className={featured ? 'text-lg font-semibold leading-relaxed sm:text-xl' : 'text-base leading-relaxed text-white/90 sm:text-lg'}>“{quote}”</blockquote>
    <figcaption className="mt-2 text-sm text-white/75">{attribution}</figcaption>
  </figure>;
}

export default function OffAirBeyondTheRoom({ onViewMaterials }: { onViewMaterials: () => void }) {
  const sponsors = feedbackGroups[0].quotes;
  return <>
    <section aria-labelledby="off-air-beyond-the-room" className="border-t border-white/15 pt-6">
      <h2 id="off-air-beyond-the-room" className="font-display text-[26px] font-semibold sm:text-3xl">Media Coverage &amp; Digital Impact</h2>
      <p className="mt-2 text-sm text-white/75">The OFF AIR conversation continued beyond the event itself, amplified through organiser activity, press coverage and the wider media industry.</p>
      <section className="mt-5 rounded-xl bg-[#122630] p-5 sm:p-6">
        <h3 className="font-display text-xl font-semibold">Organiser Activity</h3>
        <p className="text-sm text-white/75">The Media Collective — LinkedIn posts</p>
        <dl className="mt-4 grid grid-cols-3 gap-4 sm:grid-cols-5 sm:items-end">
          <div className="col-span-3 flex flex-col-reverse sm:col-span-2">
            <dt className="mt-1 text-sm text-white/80">LinkedIn impressions</dt>
            <dd className="font-display text-4xl font-semibold text-primary">{offAirImpressionsLabel}</dd>
          </div>
          {[[organiserMetrics.engagements,'Social engagements'],[organiserMetrics.reposts,'Reposts'],[organiserMetrics.posts,'LinkedIn posts']].map(([value,label])=>(
            <div className="flex flex-col-reverse justify-end" key={label}><dt className="text-sm text-white/75">{label}</dt><dd className="text-2xl font-semibold text-white">{value}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-white/75">LinkedIn figures relate exclusively to The Media Collective’s own posts, as of 3 December 2026. Impressions can include repeat views.</p>
        <p className="mt-2 text-sm text-white/75">Profile-level LinkedIn seniority, 5 September to 3 December 2026 · Director 22% · VP 9% · CXO 8%</p>
      </section>
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <OffAirPressCoverage/>
      <section className="rounded-xl bg-[#122630] p-5 sm:p-6">
        <h3 className={coverageHeadingClass}>Industry amplification</h3>
        <p className={`mt-2 text-white/75 ${coverageDetailClass}`}>Co-organisers, sponsors, speakers and the wider media community shared OFF AIR beyond The Media Collective’s own LinkedIn activity.</p>
          <ul className="mt-2 divide-y divide-white/10">
            <li className="py-3"><a className={coverageTitleClass} href="https://www.linkedin.com/posts/chris-parry-media-collective_offair-mediacollective-decodetv-share-7520520473869312000-UgoT">The Media Collective and decodeTV on LinkedIn</a></li>
            <li className="py-3">
              <a className={coverageTitleClass} href="https://www.4rfv.co.uk/industrynews/337554/itv_fincons_and_sdvi_win_video_tech_award">ITV, Fincons and SDVI win Video Tech Award</a>
              <p className={`mt-1 text-white/70 ${coverageDetailClass}`}>4RFV</p>
              <a className={`mt-1 inline-block ${coverageDetailClass} ${editorialLinkClass}`} href="https://www.finconsgroup.com/newsroom/news/fincons-wins-video-tech-collaboration-award-with-itv-and-sdvi.kl">Fincons announcement</a>
            </li>
          </ul>
        <p className="border-t border-white/10 py-3"><a className={coverageTitleClass} href="https://www.linkedin.com/posts/paulmarkham1_offair-pervasiveconnectivity-futureofmedia-share-7531335418068537344-eP55/">Paul Markham’s OFF AIR recap</a></p>
      </section>
      </div>
      <Button className="mt-5" variant="outline" onClick={onViewMaterials}>View Media &amp; Assets</Button>
    </section>
    <section aria-labelledby="off-air-industry-feedback" className="border-t border-white/15 pt-6">
      <h2 id="off-air-industry-feedback" className="font-display text-[26px] font-semibold sm:text-3xl">What the Industry Said</h2>
      <p className="mb-5 mt-2 text-sm text-white/75">Sponsors, speakers and attendees praised the panel discussions, networking and relaxed atmosphere.</p>
      <FeedbackQuote entry={sponsors[1]} featured/>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <FeedbackQuote entry={sponsors[0]}/><FeedbackQuote entry={sponsors[2]}/>
      </div>
      <details className="mt-5">
        <summary className="cursor-pointer py-2 font-semibold text-primary">View all feedback</summary>
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          {feedbackGroups[1].quotes.map(entry=><FeedbackQuote key={entry[1]} entry={entry}/>)}
        </div>
      </details>
    </section>
  </>;
}
