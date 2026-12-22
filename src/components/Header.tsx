"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CaretDown, List, X } from "@phosphor-icons/react";
import { useScroll, useMotionValueEvent } from "framer-motion";
import { brand, navLinks, services } from "@/data/site-copy";
import { AnimatedLogo } from "@/components/graphics/AnimatedLogo";

/**
 * Every marketing page (and the marketing 404 for unknown URLs) opens on a
 * white hero: the header starts transparent with ink links and turns solid
 * forest once the visitor scrolls past the hero. List a route here only if
 * its hero is dark, so the header is solid from the first paint.
 */
const DARK_HERO_ROUTES: readonly string[] = [];

function hasLightHero(pathname: string) {
  const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  return !DARK_HERO_ROUTES.some((route) =>
    route.endsWith("/*") ? path.startsWith(route.slice(0, -1)) : path === route,
  );
}

/**
 * Bottom edge of the hero in scroll pixels: an element marked `data-hero`,
 * else the page's first section. The homepage keeps its one-screen rule.
 */
function heroBottom(pathname: string) {
  const hero =
    pathname === "/"
      ? null
      : document.querySelector("[data-hero]") ?? document.querySelector("main section");
  if (!hero) return window.innerHeight;
  return hero.getBoundingClientRect().bottom + window.scrollY;
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  // Moved off the very top while still over a light hero: frosted white
  // backing so hero content never collides with the transparent links.
  const [moved, setMoved] = useState(false);
  const servicesRef = useRef<HTMLDivElement>(null);
  const lightHero = hasLightHero(pathname);
  const lightRef = useRef(lightHero);
  lightRef.current = lightHero;
  const pathRef = useRef(pathname);
  pathRef.current = pathname;
  const { scrollY } = useScroll();

  // Light-hero pages switch to the solid header just before the hero ends;
  // the rest go solid as soon as the page moves.
  const pastHero = (y: number) => {
    if (!lightRef.current) return y > 32;
    return y > Math.max(48, heroBottom(pathRef.current) - 96);
  };

  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(pastHero(y));
    setMoved(y > 24);
  });

  useEffect(() => {
    setScrolled(pastHero(window.scrollY));
    setMoved(window.scrollY > 24);
  }, [pathname]);

  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (
        servicesRef.current &&
        !servicesRef.current.contains(e.target as Node)
      ) {
        setServicesOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setServicesOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const solid = scrolled || open || servicesOpen;
  const light = lightHero && !solid;

  // Phones: iOS Safari tints the status-bar strip from whatever sits at the
  // very top. A transparent header lets the paper page background through,
  // so at the top it takes the hero's own colour instead (white or paper).
  const [heroBg, setHeroBg] = useState("#ffffff");
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>("[data-hero]") ?? document.querySelector<HTMLElement>("main section");
    const bg = hero ? getComputedStyle(hero).backgroundColor : "";
    setHeroBg(!bg || bg === "rgba(0, 0, 0, 0)" || bg === "transparent" ? "#ffffff" : bg);
  }, [pathname]);

  // Keep the browser chrome colour in step with the header.
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (meta) meta.content = !light ? "#122314" : moved ? "#ffffff" : heroBg;
  }, [light, moved, heroBg]);
  const linkTone = light
    ? "text-ink/85 hover:text-forest"
    : "text-white/85 hover:text-neon";
  const homeLink = navLinks.find((l) => l.label === "Home");
  const secondaryLinks = navLinks.filter(
    (l) => l.label !== "Services" && l.label !== "Home",
  );

  function closeAll() {
    setOpen(false);
    setServicesOpen(false);
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] lg:pt-4 ${
        light
          ? moved
            ? "bg-white/[0.96] shadow-[0_1px_0_rgba(39,63,43,0.1)] backdrop-blur-xl backdrop-saturate-150 lg:bg-transparent lg:shadow-none lg:backdrop-filter-none"
            : "bg-[var(--hero-bg)] lg:bg-transparent"
          : "bg-forest lg:bg-transparent"
      }`}
      style={{ "--hero-bg": heroBg } as React.CSSProperties}
    >
      <div
        className={`mx-auto flex h-16 max-w-[1536px] items-center justify-between px-6 py-3 transition-colors duration-300 sm:px-10 lg:h-20 lg:rounded-capsule ${
          solid
            ? "bg-forest"
            : light
              ? moved
                ? "lg:bg-white/[0.94] lg:shadow-[0_8px_30px_rgba(18,35,20,0.1)] lg:ring-1 lg:ring-ink/5 lg:backdrop-blur-xl lg:backdrop-saturate-150"
                : "bg-transparent"
              : "bg-forest lg:bg-transparent"
        }`}
      >
        <Link
          href="/"
          className={`flex items-center gap-2.5 ${light ? "text-forest" : "text-white"}`}
          onClick={closeAll}
        >
          <AnimatedLogo onDark={!light} className="h-10 sm:h-11" />
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          {homeLink && (
            <Link
              href={homeLink.href}
              className={`rounded-action px-4 py-2 text-base font-medium transition-colors duration-200 ${linkTone}`}
            >
              {homeLink.label}
            </Link>
          )}

          <div ref={servicesRef} className="relative">
            <button
              type="button"
              aria-expanded={servicesOpen}
              aria-haspopup="menu"
              onClick={() => setServicesOpen((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-action px-4 py-2 text-base font-medium transition-colors duration-200 ${linkTone}`}
            >
              Services
              <CaretDown
                size={14}
                weight="bold"
                className={`transition-transform duration-200 ${
                  servicesOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {/* Always in the HTML, hidden until opened, so crawlers find these links. */}
            <div
              role="menu"
              hidden={!servicesOpen}
              className="absolute left-0 top-full z-50 mt-3 w-[280px] rounded-shell bg-forest p-2 shadow-form-lift ring-1 ring-white/10"
            >
              <Link
                href="/services"
                role="menuitem"
                onClick={closeAll}
                className="block rounded-panel px-4 py-2.5 text-sm font-medium text-sage transition-colors duration-200 hover:bg-white/10 hover:text-white"
              >
                All services
              </Link>
              <div className="my-1 h-px bg-white/10" />
              {services.map((service) => (
                <Link
                  key={service.slug}
                  href={`/services/${service.slug}`}
                  role="menuitem"
                  onClick={closeAll}
                  className="block rounded-panel px-4 py-2.5 text-base font-medium text-white/90 transition-colors duration-200 hover:bg-white/10 hover:text-neon"
                >
                  {service.shortLabel}
                </Link>
              ))}
            </div>
          </div>

          {secondaryLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-action px-4 py-2 text-base font-medium transition-colors duration-200 ${linkTone}`}
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/contact"
            className="ml-2 inline-flex h-12 items-center justify-center rounded-action bg-neon px-5 text-base font-medium text-ink transition-colors duration-200 hover:bg-neon-active lg:h-14"
          >
            Book a call
          </Link>
        </nav>

        <button
          type="button"
          aria-label={open ? "Close menu" : "Open menu"}
          className={`flex h-11 w-11 items-center justify-center rounded-full lg:hidden ${
            light ? "text-forest" : "text-white"
          }`}
          onClick={() => {
            setOpen((v) => !v);
            setServicesOpen(false);
          }}
        >
          {open ? <X size={22} /> : <List size={22} />}
        </button>
      </div>

      {open && (
        <nav className="mx-auto mt-2 max-w-[1536px] px-6 sm:px-10 lg:hidden">
          {/* Scrolls on short phones instead of running off the screen. */}
          <div className="max-h-[calc(100dvh-5.5rem-env(safe-area-inset-top))] overflow-y-auto overscroll-contain rounded-shell bg-forest p-4">
            <div className="flex flex-col gap-1">
              {homeLink && (
                <Link
                  href={homeLink.href}
                  className="rounded-panel px-4 py-3 text-base font-medium text-white/85 hover:bg-white/10 hover:text-white"
                  onClick={closeAll}
                >
                  {homeLink.label}
                </Link>
              )}

              <p className="px-4 pb-1 pt-2 text-xs font-medium uppercase tracking-[0.14em] text-neon">
                Services
              </p>
              <Link
                href="/services"
                className="rounded-panel px-4 py-3 text-base font-medium text-white/85 hover:bg-white/10 hover:text-white"
                onClick={closeAll}
              >
                All services
              </Link>
              {services.map((service) => (
                <Link
                  key={service.slug}
                  href={`/services/${service.slug}`}
                  className="rounded-panel px-4 py-3 text-base font-medium text-white/85 hover:bg-white/10 hover:text-white"
                  onClick={closeAll}
                >
                  {service.shortLabel}
                </Link>
              ))}

              <div className="my-2 h-px bg-white/10" />

              {secondaryLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-panel px-4 py-3 text-base font-medium text-white/85 hover:bg-white/10 hover:text-white"
                  onClick={closeAll}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                href="/contact"
                className="mt-2 inline-flex h-12 items-center justify-center rounded-action bg-neon px-5 text-base font-medium text-ink"
                onClick={closeAll}
              >
                Book a call
              </Link>
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
