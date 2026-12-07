import { useState, useEffect, useRef } from "react";
import { Menu, X } from "lucide-react";
import { Link, useLocation } from "react-router-dom";

import { Button } from "../ui/button";
import { focusMainContent } from "@/lib/navigationFocus";
import { headerLogoImage } from "@/lib/imageDelivery";
import { ContactForm } from "@/components/shared/LazyEnquiryForms";
import settings from "../../content/settings.json";

type RawNavItem = {
  label: string;
  type?: string;
  href?: string;
  url?: string;
};

interface SettingsFile {
  nav?: RawNavItem[];
}

const typedSettings = settings as SettingsFile;

/* Resolve nav link destinations */

export function resolveHref(item: RawNavItem): string {
  if (item.url) return item.url;
  if (item.href) return item.href;

  const map: Record<string, string> = {
    home: "/",
    about: "/about",
    events: "/events",
    partners: "/partners",
    community: "/community",
    blog: "/blog",
    faq: "/faq",
    sponsors: "/sponsors",
  };

  return map[item.type ?? "home"] ?? "/";
}

/* Fallback nav */

const fallbackNavItems = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Events", href: "/events" },
  { label: "Partners", href: "/partners" },
  { label: "Blog", href: "/blog" },
  { label: "FAQ", href: "/faq" },
];

const Header = () => {
  const location = useLocation();

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuToggle = useRef<HTMLButtonElement>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const configuredNavItems =
    typedSettings.nav?.length
      ? typedSettings.nav.map((i) => ({
          label: i.label,
          href: resolveHref(i),
        }))
      : fallbackNavItems;

  const showTeam = import.meta.env.DEV || window.location.hostname === "staging.mediacollective.events";
  const navItems = [
    ...configuredNavItems.filter(item => !/^\/(?:eventhub|partner-portal)\/?$/.test(item.href)),
    ...(showTeam && !configuredNavItems.some(item => /^\/about\/?$/.test(item.href))
      ? [{ label: "Team", href: "/about" }]
      : []),
    { label: "Event Hub", href: "/eventhub/" },
  ];

  const pathname = location.pathname.replace(/\/+$/, "") || "/";
  // Choose the longest matching route, respecting path segment boundaries.
  const activeHref = navItems
    .filter(item => {
      const href = item.href.replace(/\/+$/, "") || "/";
      return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
    })
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  /* Scroll shrink behaviour */

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 12);
    window.addEventListener("scroll", handler);
    return () => window.removeEventListener("scroll", handler);
  }, []);

  /* Close mobile menu when route changes */

  useEffect(() => {
    setIsMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!isMenuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setIsMenuOpen(false);
      menuToggle.current?.focus();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [isMenuOpen]);

  return (
    <>
      <a href="#main-content" onClick={event => {
        if (focusMainContent(true)) event.preventDefault();
      }} className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-[#35C5BB] focus:px-4 focus:py-3 focus:text-[#101d24]">Skip to main content</a>
      <ContactForm open={isFormOpen} onOpenChange={setIsFormOpen} fallbackFocusRef={menuToggle} />

      <header
        className={`site-gutter fixed top-0 left-0 right-0 z-50 bg-[#08111f] backdrop-blur-md
          ${showTeam ? "lg:max-xl:!px-6" : "lg:max-xl:!px-[clamp(32px,calc(37.5vw-352px),128px)]"}`}
      >
        {/* top glow line */}

        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px pointer-events-none"
          style={{
            background:
              "linear-gradient(to right, rgba(255,255,255,0.03), rgba(255,255,255,0.22), rgba(255,255,255,0.03))",
          }}
        />

        {/* bottom teal divider glow */}

        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-px pointer-events-none"
          style={{
            background: "rgba(53,197,187,0.2)",
          }}
        />

        {/* container */}

        <div
          className={`
            relative site-container
            transition-[height] duration-300 ease-out motion-reduce:transition-none
            ${scrolled ? "h-[88px] lg:h-[164px]" : "h-[96px] lg:h-[170px]"}
          `}
        >
          {/* MOBILE HEADER */}

          <div className="flex h-full items-center lg:hidden">
            <Link to="/" aria-label="The Media Collective home" className="shrink-0">
              <img
                {...headerLogoImage}
                alt="The Media Collective"
                className="h-auto w-[128px] shrink-0 object-contain"
              />
            </Link>

            <button
              ref={menuToggle}
              className="ml-auto flex h-11 w-11 items-center justify-center text-white transition"
              onClick={() => setIsMenuOpen((prev) => !prev)}
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={isMenuOpen}
              aria-controls="mobile-navigation"
            >
              {isMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>

          {/* DESKTOP HEADER */}

          <div className={`hidden h-full grid-cols-[auto_minmax(0,1fr)_auto] items-center lg:grid ${showTeam ? "gap-4 xl:gap-6" : "gap-6 xl:gap-10"}`}>
            <Link to="/" className="relative z-10 shrink-0 justify-self-start">
              <img
                {...headerLogoImage}
                alt="The Media Collective"
                className="h-auto w-[148px] shrink-0 object-contain xl:w-[168px]"
              />
            </Link>

            {/* NAVIGATION */}

            <nav aria-label="Main navigation" className="relative flex min-w-0 items-center justify-center">
              <div className={`flex items-center ${showTeam ? "gap-3 xl:gap-5 2xl:gap-8" : "gap-5 xl:gap-8"}`}>
                {navItems.map((item) => {
                  const isActive =
                    item.href === activeHref;

                  return (
                    <Link
                      key={item.label}
                      to={item.href}
                      reloadDocument={item.href === "/eventhub/"}
                      aria-current={isActive ? "page" : undefined}
                      className={`
                        relative inline-flex min-h-11 items-center whitespace-nowrap pb-1
                        font-display font-medium uppercase
                        ${showTeam ? "text-[13px] tracking-[0.08em] xl:text-sm xl:tracking-[0.1em]" : "text-sm tracking-[0.1em] xl:text-[0.9rem] xl:tracking-[0.14em]"}
                        transition-all duration-200
                        ${
                          isActive
                            ? "text-white"
                            : "text-white/90 hover:text-[#9BF8ED]"
                        }
                      `}
                      style={{
                        textShadow: "0 1px 8px rgba(0,0,0,0.45)",
                      }}
                    >
                      {item.label}

                      <span
                        className={`
                          absolute left-0 right-0 -bottom-[3px]
                          h-[2px] rounded-full transition-all duration-200
                          ${
                            isActive
                              ? "bg-[#27CDBA]"
                              : "bg-[#27CDBA] opacity-0"
                          }
                        `}
                      />
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* DESKTOP CTA */}

            <div className="shrink-0 justify-self-end">
              <Button
                variant="brand"
                onClick={() => setIsFormOpen(true)}
                className="
                  min-h-11 whitespace-nowrap
                  rounded-full
                  px-5 xl:px-6
                  font-display
                  text-sm
                  font-semibold
                  uppercase
                  tracking-[0.1em]
                "
              >
                Contact us
              </Button>
            </div>
          </div>
        </div>

        {/* MOBILE MENU PANEL */}

        {(
          <nav aria-label="Main navigation" id="mobile-navigation" hidden={!isMenuOpen} className="max-h-[calc(100svh-96px)] overflow-y-auto bg-[#08111f] backdrop-blur-md lg:hidden">
            <div className="site-container flex flex-col gap-1 py-5">
              {navItems.map((item) => {
                const isActive =
                  item.href === activeHref;

                return (
                  <Link
                    key={item.label}
                    to={item.href}
                      reloadDocument={item.href === "/eventhub/"}
                      aria-current={isActive ? "page" : undefined}
                    className={`
                      rounded-lg px-3 py-3
                      uppercase tracking-[0.16em]
                      text-[0.92rem]
                      transition
                      ${
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-white/90 hover:bg-white/8 hover:text-[#9BF8ED]"
                      }
                    `}
                  >
                    {item.label}
                  </Link>
                );
              })}

              {/* MOBILE CTA */}

              <Button
                variant="brand"
                onClick={() => {
                  menuToggle.current?.focus();
                  setIsMenuOpen(false);
                  setIsFormOpen(true);
                }}
                className="
                  mt-3
                  rounded-full
                  py-3.5
                  font-display
                  text-sm
                  font-semibold
                  uppercase
                  tracking-[0.1em]
                "
              >
                Contact us
              </Button>
            </div>
          </nav>
        )}
      </header>
    </>
  );
};

export default Header;
