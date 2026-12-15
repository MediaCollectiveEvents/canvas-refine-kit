import Blog from "@/pages/Blog";
import blogPage from "@/content/blogPage.json";
import { PreviewProviders } from "./PreviewLayout";
import { readPreviewData, type PreviewEntry } from "./previewData";

export default function BlogPagePreview({ entry }: { entry: PreviewEntry }) {
  const content = { ...blogPage, ...readPreviewData<Partial<typeof blogPage>>(entry) };
  return <PreviewProviders route="/insights"><Blog content={content} /></PreviewProviders>;
}
