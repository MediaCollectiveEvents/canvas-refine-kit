import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { MotionConfig } from "framer-motion";
import Home from "../src/pages/Home";
import Events from "../src/pages/Events";
import EventDetails from "../src/pages/EventDetails";
import Community from "../src/pages/Community";
import Partners from "../src/pages/Partners";
import Team from "../src/pages/Team";
import Blog from "../src/pages/Blog";
import BlogPost from "../src/pages/BlogPost";
import FAQ from "../src/pages/FAQ";
import PrivacyPolicy from "../src/pages/PrivacyPolicy";

// Deliberately select only publicly indexed pages. Never import App, portal
// components, questionnaire, editor or any authenticated routes.
const publicRoutes = new Set(["/", "/events", "/community", "/partners", "/about", "/insights", "/faq", "/privacy-policy"]);
export function renderPublicPage(path: string): string {
  if (!publicRoutes.has(path) && !/^\/events\/[1-9]\d*$/.test(path) && !/^\/insights\/[a-z0-9-]+$/.test(path)) {
    throw new Error(`Not a supported public prerender route: ${path}`);
  }
  const context = {};
  const html = renderToStaticMarkup(
    <HelmetProvider context={context}>
      <MotionConfig reducedMotion="always" isStatic>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/events" element={<Events />} />
            <Route path="/events/:id" element={<EventDetails />} />
            <Route path="/community" element={<Community />} />
            <Route path="/partners" element={<Partners />} />
            <Route path="/about" element={<Team />} />
            <Route path="/insights" element={<Blog />} />
            <Route path="/insights/:slug" element={<BlogPost />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          </Routes>
        </MemoryRouter>
      </MotionConfig>
    </HelmetProvider>,
  );
  // Build fails if a route cannot be rendered with substantive public content.
  if (!/<main\b/.test(html) || !/<h1\b/.test(html) || /\b(?:Event|Article) not found\b/i.test(html.slice(0, 10000)) || html.length < 2000) {
    throw new Error(`Invalid public prerender: ${path}`);
  }
  return html;
}
