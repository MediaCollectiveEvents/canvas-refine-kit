import { Button } from '@/components/ui/button';

export default function OffAirBeyondTheRoom({ onViewMaterials }: { onViewMaterials: () => void }) {
  return (
    <section aria-labelledby="off-air-beyond-the-room" className="mt-12 rounded-2xl border border-primary/25 bg-[#102630] p-6 sm:p-8">
      <h2 id="off-air-beyond-the-room" className="font-display text-2xl font-semibold">Beyond the Room</h2>
      <p className="mt-2 text-sm text-white/75">How The Media Collective’s OFF AIR event continued on LinkedIn and in the industry press.</p>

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
        Seven OFF AIR posts shared through the event organiser’s LinkedIn profile. Figures as of 3 December 2026.
        Engagements include 31 reposts. Impressions can include repeat views. Campaign-wide unique reach was unavailable.
      </p>

      <div className="mt-6 grid gap-6 border-t border-white/15 pt-6 md:grid-cols-2">
        <div>
          <h3 className="font-semibold">Digital audience seniority</h3>
          <p className="mt-2 text-sm text-white/75">Director 22% · VP 9% · CXO 8%</p>
          <p className="mt-2 text-sm text-white/70">
            LinkedIn content demographics across the organiser’s profile, 5 September to 3 December 2026.
          </p>
        </div>
        <div>
          <h3 className="font-semibold">Industry amplification and coverage</h3>
          <ul className="mt-2 space-y-2 text-sm">
            <li><a className="text-primary underline underline-offset-4" href="https://www.linkedin.com/posts/chris-parry-media-collective_offair-mediacollective-decodetv-share-7520520473869312000-UgoT">OFF AIR with decodeTV on LinkedIn</a></li>
            <li><a className="text-primary underline underline-offset-4" href="https://rethinkresearch.biz/articles/off-air-three-predictions-about-the-future-of-tv/">Three predictions about the future of TV</a></li>
          </ul>
          <p className="mt-2 text-sm text-white/70">The panel write-up was originally published by co-organiser decodeTV and republished by Faultline/Rethink.</p>
        </div>
      </div>
      <Button className="mt-5" variant="outline" onClick={onViewMaterials}>View marketing and gallery</Button>
    </section>
  );
}
