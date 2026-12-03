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

export default function OffAirBeyondTheRoom({ onViewMaterials }: { onViewMaterials: () => void }) {
  return (
    <section aria-labelledby="off-air-beyond-the-room" className="mt-12 rounded-2xl border border-primary/25 bg-[#102630] p-6 sm:p-8">
      <h2 id="off-air-beyond-the-room" className="font-display text-2xl font-semibold">Beyond the Room</h2>
      <p className="mt-2 text-sm text-white/75">How OFF AIR, co-organised by The Media Collective, continued on LinkedIn and in the industry press.</p>

      <dl className="mt-5 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-white/15 p-4">
          <dt className="text-sm text-white/75">LinkedIn impressions</dt>
          <dd className="mt-1 text-3xl font-semibold">4,580</dd>
        </div>
        <div className="rounded-xl border border-white/15 p-4">
          <dt className="text-sm text-white/75">Social engagements</dt>
          <dd className="mt-1 text-3xl font-semibold">184</dd>
        </div>
      </dl>
      <p className="mt-3 text-sm text-white/75">
        Figures as of 3 December 2026 cover seven LinkedIn posts promoting The Media Collective’s OFF AIR event.
        Engagements include 31 reposts. Impressions can include repeat views. Campaign-wide unique reach was unavailable.
      </p>

      <div className="mt-6 grid gap-6 border-t border-white/15 pt-6 md:grid-cols-2">
        <div>
          <h3 className="font-semibold">Digital audience seniority</h3>
          <p className="mt-2 text-sm text-white/75">Director 22% · VP 9% · CXO 8%</p>
          <p className="mt-2 text-sm text-white/70">
            LinkedIn profile-level content demographics, 5 September to 3 December 2026.
          </p>
        </div>
        <div>
          <h3 className="font-semibold">Editorial coverage</h3>
          <ul className="mt-2 space-y-2 text-sm">
            <li>
              <a className="text-primary underline underline-offset-4" href="https://www.decodetv.com/2026/11/25/off-air-three-predictions-about-the-future-of-tv/">Three predictions about the future of TV</a>
              <span className="text-white/70"> · decodeTV original · </span>
              <a className="text-primary underline underline-offset-4" href="https://rethinkresearch.biz/articles/off-air-three-predictions-about-the-future-of-tv/">Faultline/Rethink republication</a>
            </li>
            <li>
              <a className="text-primary underline underline-offset-4" href="https://www.decodetv.com/2026/12/01/the-off-air-debrief-2026-in-review/">The OFF AIR Debrief: 2026 in review</a>
              <span className="text-white/70"> · decodeTV</span>
            </li>
            <li>
              <a className="text-primary underline underline-offset-4" href="https://www.decodetv.com/2026/11/26/off-air-the-effective-uses-of-ai/">OFF AIR: the effective uses of AI</a>
              <span className="text-white/70"> · decodeTV</span>
            </li>
            <li>
              <a className="text-primary underline underline-offset-4" href="https://iannock.substack.com/p/off-air-talking-about-television">Off-air – talking about Television</a>
              <span className="text-white/70"> · Ian Nock, panellist perspective</span>
            </li>
          </ul>
          <h3 className="mt-4 font-semibold">Industry amplification</h3>
          <ul className="mt-2 space-y-2 text-sm">
            <li><a className="text-primary underline underline-offset-4" href="https://www.linkedin.com/posts/chris-parry-media-collective_offair-mediacollective-decodetv-share-7520520473869312000-UgoT">OFF AIR with decodeTV on LinkedIn</a></li>
            <li>
              <a className="text-primary underline underline-offset-4" href="https://www.4rfv.co.uk/industrynews/337554/itv_fincons_and_sdvi_win_video_tech_award">ITV, Fincons and SDVI win Video Tech Award</a>
              <span className="text-white/70"> · 4RFV · </span>
              <a className="text-primary underline underline-offset-4" href="https://www.finconsgroup.com/newsroom/news/fincons-wins-video-tech-collaboration-award-with-itv-and-sdvi.kl">Fincons announcement</a>
            </li>
          </ul>
        </div>
      </div>
      <section aria-labelledby="off-air-industry-feedback" className="mt-6 border-t border-white/15 pt-6">
        <h2 id="off-air-industry-feedback" className="font-display text-xl font-semibold">OFF AIR 2026 – What the industry said</h2>
        <p className="mt-4 font-semibold">An overwhelmingly positive response from across the media industry.</p>
        <p className="mt-2 text-sm text-white/75">
          The supplied feedback includes 23 positive post-event entries and endorsements from three sponsors.
          Sponsors, speakers and attendees praised the panel discussions, networking, relaxed atmosphere and industry community.
          Feedback also expressed enthusiasm for future Media Collective events.
        </p>
        {feedbackGroups.map(({ title, quotes }) => (
          <section key={title} className="mt-6">
            <h3 className="font-semibold">{title}</h3>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {quotes.map(([quote, attribution]) => (
                <figure key={attribution} className="rounded-xl border border-white/15 p-4">
                  <blockquote>“{quote}”</blockquote>
                  <figcaption className="mt-2 text-sm text-white/75">{attribution}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        ))}
      </section>
      <Button className="mt-5" variant="outline" onClick={onViewMaterials}>View marketing and gallery</Button>
    </section>
  );
}
