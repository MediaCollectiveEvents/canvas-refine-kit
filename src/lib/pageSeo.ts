import homepage from "@/content/homepage.json";
import blogPosts from "@/content/blogPosts.json";
import community from "@/content/community.json";
import partners from "@/content/partners.json";
import faqPage from "@/content/faqPage.json";
import { getEventContent, getEventById, type EventItem } from "./events";
import { getEventImage } from "./eventImages";
import { SITE_ORIGIN } from "./structuredData";
import { articleDate } from "./articles";
import type { Article } from "./contentMetadata";
import type { SeoProps } from "./seoHead";
export { createSeoHead, renderSeoHead } from "./seoHead";

export const homeSeo = (content = homepage): SeoProps => ({
  title: content.seo.title, description: content.seo.description, ogImage: content.seo.ogImage,
});
// Keep approved search summaries separate from visible hero copy. Draft hero
// overrides still appear in CMS previews without changing the public metadata.
function heroSeo(content: { hero: { title: string; description: string } }, canonical: typeof content, title: string, description: string): SeoProps {
  return {
    title: content.hero.title === canonical.hero.title ? title : `${content.hero.title} — The Media Collective`,
    description: content.hero.description === canonical.hero.description ? description : content.hero.description,
  };
}
export const eventsSeo = (content = getEventContent()): SeoProps => heroSeo(content, getEventContent(),
  "Broadcast, Streaming & Media Events — The Media Collective",
  "Browse upcoming industry discussions, networking receptions and breakfasts, and recaps of completed Media Collective events in London and Amsterdam.");
export const communitySeo = (content = community): SeoProps => heroSeo(content, community,
  "Media & Technology Community — The Media Collective",
  "See who attends Media Collective events, from broadcasters and studios to streaming and technology businesses, and how invitations work.");
export const partnersSeo = (content = partners): SeoProps => heroSeo(content, partners,
  "Media Event Partnerships & Sponsorship — The Media Collective",
  "Explore sponsorship, programme contributions and bespoke media events, with registration insights and resources through the Event Hub.");
export const insightsSeo = (): SeoProps => ({
  title: "Broadcast & Streaming Industry Insights — The Media Collective",
  description: "Industry perspectives, expert analysis and event takeaways on broadcasting, streaming and media technology.",
  url: "/insights",
});
export const faqSeo = (content = faqPage): SeoProps => heroSeo(content, faqPage,
  "Event FAQs — The Media Collective",
  "Answers about invitations, attendance, event costs, partnerships and how guest contact details are used at The Media Collective.");
export const privacySeo = (): SeoProps => ({
  title: "Privacy Policy — The Media Collective",
  description: "How The Media Collective collects, uses and protects personal data, and how to contact us about your privacy.",
});
export const errorSeo = (event = false): SeoProps => ({
  title: `${event ? "Event" : "Page"} Not Found — The Media Collective`, noindex: true,
});
export const eventSeo = (event: EventItem): SeoProps => ({
  title: event.seoTitle || `${event.title} — The Media Collective`,
  description: event.seoDescription || event.summary || event.description,
  // All currently published Collective events require an invitation; the
  // partner rail event lacks a verified generally bookable offer. Google Event
  // rich results require public bookability. Keep event facts, URLs and social
  // metadata; enable Event markup only after verified public-booking evidence.
  ogImage: event.socialImage || getEventImage(event), url: `/events/${event.id}`,
});

export function articleSeo(article: Article): SeoProps {
  const path = `/insights/${article.slug}`;
  // Use only a published local image directly referenced by this article.
  const image = /^\/(?:uploads|images)\/[^?#]+$/i.test(article.image ?? "") ? article.image : undefined;
  return {
    title: `${article.title} — The Media Collective`, description: article.excerpt,
    url: path, type: "article", ogImage: image,
    structuredData: {
      "@type": "BlogPosting", "@id": `${SITE_ORIGIN}${path}#article`,
      mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_ORIGIN}${path}` },
      headline: article.title, description: article.excerpt,
      datePublished: articleDate(article.date) ? article.date : undefined,
      image: image ? new URL(image, SITE_ORIGIN).href : undefined,
      author: article.author === "The Media Collective" ? { "@type": "Organization", "@id": `${SITE_ORIGIN}/#organisation`, name: article.author, url: SITE_ORIGIN } : undefined,
      publisher: { "@id": `${SITE_ORIGIN}/#organisation` },
    },
  };
}

export function getPageSeo(path: string): SeoProps {
  switch (path) {
    case "/": return homeSeo();
    case "/events": return eventsSeo();
    case "/community": return communitySeo();
    case "/partners": return partnersSeo();
    case "/about": return {title:"Team — The Media Collective",description:"Meet the Media Collective team, collaborators and media partners.",url:"/about"};
    case "/insights": return insightsSeo();
    case "/faq": return faqSeo();
    case "/privacy-policy": return privacySeo();
    default: {
      const article = blogPosts.posts.find(post => path === `/insights/${post.slug}`);
      if(article) return articleSeo(article);
      const match = path.match(/^\/events\/([^/]+)$/);
      const event = match ? getEventById(match[1]) : undefined;
      return event ? eventSeo(event) : errorSeo(!!match);
    }
  }
}
