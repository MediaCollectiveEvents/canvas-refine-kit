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

export function OffAirPressCoverage() {
  return <section className="mt-5">
    <h3 className="font-semibold">Press coverage</h3>
          <ul className="mt-2 space-y-2 text-sm">
            <li>
              <a className="text-primary underline underline-offset-4" href="https://www.decodetv.com/2026/11/25/off-air-three-predictions-about-the-future-of-tv/">Three predictions about the future of TV</a>
              <span className="text-white/70"> · decodeTV original, Stuart Thomson, 25 Nov 2026 · </span>
              <a className="text-primary underline underline-offset-4" href="https://rethinkresearch.biz/articles/off-air-three-predictions-about-the-future-of-tv/">Faultline/Rethink republication</a>
            </li>
            <li>
              <a className="text-primary underline underline-offset-4" href="https://www.decodetv.com/2026/12/01/the-off-air-debrief-2026-in-review/">The OFF AIR Debrief: 2026 in review</a>
              <span className="text-white/70"> · decodeTV, Stuart Thomson, 1 Dec 2026</span>
            </li>
            <li>
              <a className="text-primary underline underline-offset-4" href="https://www.decodetv.com/2026/11/26/off-air-the-effective-uses-of-ai/">OFF AIR: the effective uses of AI</a>
              <span className="text-white/70"> · decodeTV, Stuart Thomson, 26 Nov 2026</span>
            </li>
            <li>
              <a className="text-primary underline underline-offset-4" href="https://iannock.substack.com/p/off-air-talking-about-television">Off-air – talking about Television</a>
              <span className="text-white/70"> · Substack, Ian Nock, 1 Dec 2026</span>
            </li>
          </ul>
  </section>;
}

function FeedbackQuote({ entry, featured = false }: { entry: string[]; featured?: boolean }) {
  const [quote, attribution] = entry;
  return <figure className="border-l-2 border-primary/40 pl-4">
    <blockquote className={featured ? 'font-display text-xl font-semibold sm:text-2xl' : 'text-sm text-white/90'}>“{quote}”</blockquote>
    <figcaption className="mt-2 text-sm text-white/75">{attribution}</figcaption>
  </figure>;
}

export default function OffAirBeyondTheRoom({ onViewMaterials }: { onViewMaterials: () => void }) {
  const sponsors = feedbackGroups[0].quotes;
  return <>
    <section aria-labelledby="off-air-beyond-the-room" className="border-t border-white/15 pt-6">
      <h2 id="off-air-beyond-the-room" className="font-display text-2xl font-semibold">Beyond the Room</h2>
      <p className="mt-2 text-sm text-white/75">The OFF AIR conversation continued beyond the event itself, amplified through organiser activity, press coverage and the wider media industry.</p>
      <section className="mt-5">
        <h3 className="font-semibold">Organiser Activity</h3>
        <p className="text-sm text-white/75">The Media Collective — LinkedIn posts</p>
        <dl className="mt-3 grid grid-cols-2 gap-3 border-y border-white/15 py-3 sm:grid-cols-4">
          {[[offAirImpressionsLabel,'LinkedIn impressions'],[organiserMetrics.engagements,'Social engagements'],[organiserMetrics.reposts,'Reposts'],[organiserMetrics.posts,'LinkedIn posts']].map(([value,label])=>(
            <div key={label}><dt className="text-sm text-white/75">{label}</dt><dd className="mt-1 text-2xl font-semibold text-primary">{value}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-white/75">LinkedIn figures relate exclusively to The Media Collective’s own posts, as of 3 December 2026. Impressions can include repeat views.</p>
        <p className="mt-2 text-sm text-white/75">Profile-level LinkedIn seniority, 5 September to 3 December 2026 · Director 22% · VP 9% · CXO 8%</p>
      </section>
      <OffAirPressCoverage/>
      <section className="mt-5">
        <h3 className="font-semibold">Industry amplification</h3>
        <p className="mt-2 text-sm text-white/75">Co-organisers, sponsors, speakers and the wider media community shared OFF AIR beyond The Media Collective’s own LinkedIn activity.</p>
          <ul className="mt-2 space-y-2 text-sm">
            <li><a className="text-primary underline underline-offset-4" href="https://www.linkedin.com/posts/chris-parry-media-collective_offair-mediacollective-decodetv-share-7520520473869312000-UgoT">The Media Collective and decodeTV on LinkedIn</a></li>
            <li>
              <a className="text-primary underline underline-offset-4" href="https://www.4rfv.co.uk/industrynews/337554/itv_fincons_and_sdvi_win_video_tech_award">ITV, Fincons and SDVI win Video Tech Award</a>
              <span className="text-white/70"> · 4RFV · </span>
              <a className="text-primary underline underline-offset-4" href="https://www.finconsgroup.com/newsroom/news/fincons-wins-video-tech-collaboration-award-with-itv-and-sdvi.kl">Fincons announcement</a>
            </li>
          </ul>
        <p className="mt-2 text-sm"><a className="text-primary underline underline-offset-4" href="https://www.linkedin.com/posts/paulmarkham1_offair-pervasiveconnectivity-futureofmedia-share-7531335418068537344-eP55/">Paul Markham’s OFF AIR recap</a></p>
      </section>
      <Button className="mt-5" variant="outline" onClick={onViewMaterials}>View Media &amp; Assets</Button>
    </section>
    <section aria-labelledby="off-air-industry-feedback" className="border-t border-white/15 pt-6">
      <h2 id="off-air-industry-feedback" className="font-display text-2xl font-semibold">What the Industry Said</h2>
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
