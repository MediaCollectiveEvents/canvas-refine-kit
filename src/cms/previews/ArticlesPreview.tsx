import ContributorBiography from "@/components/shared/ContributorBiography";
import { MemoryRouter } from "react-router-dom";
import { articleReadingMinutes, formatArticleDate, sortArticles } from "@/lib/articles";
import ArticleRelatedEvents from "@/components/shared/ArticleRelatedEvents";
import type { PreviewEntry } from "./HomepagePreview";
import type { Article } from "@/lib/contentMetadata";
import InsightArticleBody from "@/components/insights/InsightArticleBody";
import ArticleAttribution from "@/components/shared/ArticleAttribution";
import { contentImage } from "@/lib/contentImages";
export default function ArticlesPreview({ entry }: { entry: PreviewEntry }) {
  const value = entry.getIn(["data"]);
  const data = value && typeof value === "object" && "toJS" in value && typeof value.toJS === "function" ? value.toJS() : value;
  const posts = data && typeof data === "object" && "posts" in data && Array.isArray(data.posts) ? data.posts as Article[] : [];
  return <MemoryRouter>
    <main className="mx-auto max-w-3xl space-y-12 p-6">
      {sortArticles(posts).map(post => {
        const minutes = articleReadingMinutes(post);
        const image = contentImage(post.image);
        return <article key={post.slug}>
          <p>{[post.category, formatArticleDate(post.date), minutes && `${minutes} min read`].filter(Boolean).join(" · ")}</p>
          <h1 className="font-display text-3xl">{post.title}</h1>
          {image && <img src={image} alt={post.title} className="my-4 max-h-64 object-contain" />}
          <p className="my-4">{post.excerpt}</p>
          <ArticleAttribution article={post} />
          <InsightArticleBody article={post} />
          <ContributorBiography article={post} />
          <ArticleRelatedEvents article={post} />
        </article>;
      })}
    </main>
  </MemoryRouter>;
}
