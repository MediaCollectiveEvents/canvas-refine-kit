import { useState } from 'react';
import { articleParagraphs, type Article, type InsightPicture } from '@/lib/contentMetadata';
import { articleReadingMinutes, articleSummaryMinutes } from '@/lib/articles';
import ArticleContent from '@/components/shared/ArticleContent';
import SpeakerBioCard from '@/components/speakers/SpeakerBioCard';
import { Button } from '@/components/ui/button';

function Figure({ picture }: { picture: InsightPicture }) {
  return <figure className="my-6">
    <img src={picture.src} alt={picture.alt} className="w-full max-h-[600px] object-contain" />
    {(picture.caption || picture.credit) && <figcaption className="mt-2 text-sm text-slate-400">{[picture.caption, picture.credit].filter(Boolean).join(' · ')}</figcaption>}
  </figure>;
}

export default function InsightArticleBody({ article, summaryMode }: { article: Article; summaryMode?: boolean }) {
  const [localQuick, setQuick] = useState(false);
  const short = articleSummaryMinutes(article);
  const quick = !!short && (summaryMode ?? localQuick);
  const cover = article.images?.find(image => image.placement === 'cover');
  const paragraphs = articleParagraphs(article.body);
  const split = Math.ceil(paragraphs.length / 2);
  const inline = article.images?.filter(image => image.placement === 'inline') ?? [];
  const end = article.images?.filter(image => image.placement === 'end') ?? [];

  return <div className="space-y-6">
    {cover && <Figure picture={cover}/>}
    {short && summaryMode === undefined && <div className="flex flex-wrap gap-3">
      <Button type="button" className="rounded-full" aria-pressed={quick} variant={quick ? 'brand' : 'outline'} onClick={() => setQuick(true)}>{short}-minute summary</Button>
      <Button type="button" className="rounded-full" aria-pressed={!quick} variant={quick ? 'outline' : 'brand'} onClick={() => setQuick(false)}>Full article · {articleReadingMinutes(article)} min</Button>
    </div>}
    {quick && article.summary ? <ArticleContent body={article.summary}/> : <>
      <ArticleContent body={inline.length ? paragraphs.slice(0, split).join('\n\n') : article.body}/>
      {inline.map((picture, index) => <Figure key={index} picture={picture}/>)}
      {inline.length > 0 && split < paragraphs.length && <ArticleContent body={paragraphs.slice(split).join('\n\n')}/>}
      {end.map((picture, index) => <Figure key={index} picture={picture}/>)}
    </>}
    {article.profile && <SpeakerBioCard profile={article.profile}/>}
    {article.logo && <img src={article.logo} alt={`${article.profile?.company ?? 'Company'} logo`} className="max-h-24 max-w-48 object-contain"/>}
  </div>;
}
