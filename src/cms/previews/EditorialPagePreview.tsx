import About from "@/pages/About";
import FAQ from "@/pages/FAQ";
import Partners from "@/pages/Partners";
import Team from "@/pages/Team";
import about from "@/content/about.json";
import faq from "@/content/faqPage.json";
import partners from "@/content/partners.json";
import { PreviewProviders } from "./PreviewLayout";
import { readPreviewData, type PreviewEntry } from "./previewData";

export function AboutPreview({ entry }: { entry: PreviewEntry }) {
  const content = { ...about, ...readPreviewData<Partial<typeof about>>(entry) };
  return <PreviewProviders route="/about"><About content={content} /></PreviewProviders>;
}

export function TeamPreview({ entry }: { entry: PreviewEntry }) {
  return <PreviewProviders route="/about"><Team directory={readPreviewData<unknown>(entry)} /></PreviewProviders>;
}

export function PartnersPreview({ entry }: { entry: PreviewEntry }) {
  const content = { ...partners, ...readPreviewData<Partial<typeof partners>>(entry) };
  return <PreviewProviders route="/partners"><Partners content={content} /></PreviewProviders>;
}

export function FaqPreview({ entry }: { entry: PreviewEntry }) {
  const content = { ...faq, ...readPreviewData<Partial<typeof faq>>(entry) };
  return <PreviewProviders route="/faq"><FAQ content={content} /></PreviewProviders>;
}
