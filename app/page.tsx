"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import SiteNav from "@/components/SiteNav";
import SmoothScroll from "@/components/SmoothScroll";

gsap.registerPlugin(ScrollTrigger);

interface Chapter {
  index: string;
  headline: string;
  eyebrow: string;
  subcopy: string;
  primaryImage: string;
  primaryAlt: string;
  sliceImage: string;
  sliceAlt: string;
  coords: string;
}

const CHAPTERS: Chapter[] = [
  {
    index: "*01",
    headline: "INTAKE",
    eyebrow: "S T R E E T   S I G N A L",
    subcopy:
      "Live camera, voice, and WhatsApp reporting in Hindi, Hinglish, or English.",
    primaryImage:
      "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=1600&q=85",
    primaryAlt: "Monochrome urban street infrastructure",
    sliceImage:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=900&q=85",
    sliceAlt: "Architectural concrete geometry",
    coords: "23.2599° N — 77.4126° E",
  },
  {
    index: "*02",
    headline: "TRIAGE",
    eyebrow: "G E M I N I   V E R I F I E D",
    subcopy:
      "Multimodal severity scoring and immediate citizen safety instructions before dispatch.",
    primaryImage:
      "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=1600&q=85",
    primaryAlt: "Aerial monochrome city grid",
    sliceImage:
      "https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=900&q=85",
    sliceAlt: "Brutalist civic facade",
    coords: "23.2332° N — 77.4343° E",
  },
  {
    index: "*03",
    headline: "DISPATCH",
    eyebrow: "B H O P A L   3 D   G R I D",
    subcopy:
      "Real-time Electricity, Sanitation, and PWD queues pinned to an extruded 3D city map.",
    primaryImage:
      "https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=1600&q=85",
    primaryAlt: "Metropolitan avenue corridor",
    sliceImage:
      "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=900&q=85",
    sliceAlt: "Structural steel and shadow",
    coords: "23.2156° N — 77.4305° E",
  },
  {
    index: "*04",
    headline: "CLOSURE",
    eyebrow: "V E R I F I E D   F I X",
    subcopy:
      "Field crew route tracking and live resolution alerts closing the municipal loop.",
    primaryImage:
      "https://images.unsplash.com/photo-1494522855154-9297ac14b55f?auto=format&fit=crop&w=1600&q=85",
    primaryAlt: "Urban bridge and civic artery",
    sliceImage:
      "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=900&q=85",
    sliceAlt: "Minimalist architectural arches",
    coords: "23.2487° N — 77.4021° E",
  },
];

interface IndexSurface {
  code: string;
  title: string;
  descriptor: string;
  href: string;
  thumb: string;
}

const INDEX_SURFACES: IndexSurface[] = [
  {
    code: "01",
    title: "3D Command Twin",
    descriptor: "MP Nagar & Bhopal extruded dispatch grid with OSRM crew routing",
    href: "/app",
    thumb:
      "https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=640&q=80",
  },
  {
    code: "02",
    title: "AI First-Responder",
    descriptor: "Live camera frame analysis, Hindi/Hinglish voice & safety triage",
    href: "/assistant",
    thumb:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=640&q=80",
  },
  {
    code: "03",
    title: "WhatsApp Civic Bot",
    descriptor: "Zero-install citizen intake with automated ticket & closure updates",
    href: "/whatsapp",
    thumb:
      "https://images.unsplash.com/photo-1513635269975-59663e0ac1ad?auto=format&fit=crop&w=640&q=80",
  },
  {
    code: "04",
    title: "Mobile PWA",
    descriptor: "Offline-ready field crew & citizen home-screen installation",
    href: "/download",
    thumb:
      "https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=640&q=80",
  },
];

export default function HomePage() {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [hoveredSurface, setHoveredSurface] = useState<IndexSurface | null>(null);

  const heroRef = useRef<HTMLElement>(null);
  const layerARef = useRef<HTMLDivElement>(null);
  const layerAImgRef = useRef<HTMLImageElement>(null);
  const layerBRef = useRef<HTMLDivElement>(null);
  const layerBImgRef = useRef<HTMLImageElement>(null);
  const headlineRef = useRef<HTMLHeadingElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const subcopyRef = useRef<HTMLParagraphElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const sealRef = useRef<HTMLDivElement>(null);
  const spreadImgRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  const mouseTarget = useRef({ x: 0, y: 0 });
  const mouseCurrent = useRef({ x: 0, y: 0 });
  const previewTarget = useRef({ x: 0, y: 0 });
  const previewCurrent = useRef({ x: 0, y: 0 });
  const sealRotation = useRef(0);
  const scrollBoost = useRef(0);

  const chapter = CHAPTERS[chapterIdx];

  const handleVelocity = useCallback((velocity: number) => {
    scrollBoost.current = Math.min(Math.abs(velocity) * 0.14, 3.2);
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      if (layerARef.current && layerAImgRef.current) {
        gsap.fromTo(
          layerARef.current,
          { clipPath: "inset(0 0 100% 0)" },
          {
            clipPath: "inset(0 0 0% 0)",
            duration: 1.4,
            ease: "power4.out",
          }
        );
        gsap.fromTo(
          layerAImgRef.current,
          { scale: 1.16 },
          {
            scale: 1.06,
            duration: 1.4,
            ease: "power4.out",
          }
        );
      }

      if (layerBRef.current && layerBImgRef.current) {
        gsap.fromTo(
          layerBRef.current,
          { clipPath: "inset(100% 0 0 0)" },
          {
            clipPath: "inset(0% 0 0 0)",
            duration: 1.35,
            delay: 0.12,
            ease: "power4.out",
          }
        );
        gsap.fromTo(
          layerBImgRef.current,
          { scale: 1.14 },
          {
            scale: 1.04,
            duration: 1.35,
            delay: 0.12,
            ease: "power4.out",
          }
        );
      }

      if (headlineRef.current) {
        gsap.fromTo(
          headlineRef.current,
          { yPercent: 110, skewY: 2 },
          {
            yPercent: 0,
            skewY: 0,
            duration: 1.05,
            delay: 0.2,
            ease: "power4.out",
          }
        );
      }

      if (heroRef.current && layerAImgRef.current && layerBRef.current) {
        gsap.to(layerAImgRef.current, {
          yPercent: -4,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1.2,
          },
        });

        gsap.to(layerBRef.current, {
          yPercent: -14,
          ease: "none",
          scrollTrigger: {
            trigger: heroRef.current,
            start: "top top",
            end: "bottom top",
            scrub: 1.2,
          },
        });
      }

      if (spreadImgRef.current) {
        gsap.fromTo(
          spreadImgRef.current,
          { yPercent: 8 },
          {
            yPercent: -12,
            ease: "none",
            scrollTrigger: {
              trigger: spreadImgRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 1.2,
            },
          }
        );
      }
    });

    let rafId = 0;
    const onPointerMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      mouseTarget.current = { x: nx * 12, y: ny * 8 };
      previewTarget.current = { x: e.clientX + 28, y: e.clientY - 84 };
    };

    window.addEventListener("mousemove", onPointerMove, { passive: true });

    const tick = () => {
      mouseCurrent.current.x +=
        (mouseTarget.current.x - mouseCurrent.current.x) * 0.06;
      mouseCurrent.current.y +=
        (mouseTarget.current.y - mouseCurrent.current.y) * 0.06;

      if (layerBImgRef.current) {
        layerBImgRef.current.style.transform = `translate3d(${mouseCurrent.current.x.toFixed(
          2
        )}px, ${mouseCurrent.current.y.toFixed(2)}px, 0) scale(1.06)`;
      }

      previewCurrent.current.x +=
        (previewTarget.current.x - previewCurrent.current.x) * 0.08;
      previewCurrent.current.y +=
        (previewTarget.current.y - previewCurrent.current.y) * 0.08;

      if (previewRef.current) {
        previewRef.current.style.transform = `translate3d(${previewCurrent.current.x.toFixed(
          1
        )}px, ${previewCurrent.current.y.toFixed(1)}px, 0)`;
      }

      scrollBoost.current *= 0.92;
      sealRotation.current =
        (sealRotation.current + 0.27 + scrollBoost.current) % 360;
      if (sealRef.current) {
        sealRef.current.style.transform = `rotate(${sealRotation.current.toFixed(
          2
        )}deg)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onPointerMove);
      ctx.revert();
    };
  }, []);

  const switchChapter = (direction: 1 | -1) => {
    if (isTransitioning) return;
    setIsTransitioning(true);

    const nextIdx = (chapterIdx + direction + CHAPTERS.length) % CHAPTERS.length;
    const tl = gsap.timeline({
      onComplete: () => setIsTransitioning(false),
    });

    tl.to(
      [headlineRef.current, counterRef.current],
      {
        yPercent: direction > 0 ? -115 : 115,
        skewY: direction > 0 ? -2 : 2,
        opacity: 0,
        duration: 0.36,
        ease: "power3.in",
      },
      0
    )
      .to(
        [eyebrowRef.current, subcopyRef.current],
        {
          opacity: 0,
          y: direction > 0 ? -8 : 8,
          duration: 0.28,
          ease: "power2.in",
        },
        0
      )
      .to(
        [layerARef.current, layerBRef.current],
        {
          clipPath: "inset(0 0 100% 0)",
          duration: 0.4,
          ease: "power3.inOut",
        },
        0.04
      )
      .add(() => {
        setChapterIdx(nextIdx);
      })
      .fromTo(
        [layerARef.current, layerBRef.current],
        { clipPath: "inset(100% 0 0 0)" },
        {
          clipPath: "inset(0% 0 0 0)",
          duration: 0.55,
          stagger: 0.06,
          ease: "power4.out",
        }
      )
      .fromTo(
        [headlineRef.current, counterRef.current],
        {
          yPercent: direction > 0 ? 115 : -115,
          skewY: direction > 0 ? 2 : -2,
          opacity: 0,
        },
        {
          yPercent: 0,
          skewY: 0,
          opacity: 1,
          duration: 0.55,
          ease: "power4.out",
        },
        "-=0.45"
      )
      .fromTo(
        [eyebrowRef.current, subcopyRef.current],
        { opacity: 0, y: direction > 0 ? 10 : -10 },
        {
          opacity: 1,
          y: 0,
          duration: 0.45,
          stagger: 0.05,
          ease: "power3.out",
        },
        "-=0.4"
      );
  };

  return (
    <SmoothScroll onVelocity={handleVelocity}>
      <div className="min-h-screen bg-[#FFFFFF] text-[#0E0E0E]">
        <SiteNav />

        {/* 1. FULL-VIEWPORT ASYMMETRIC SPLIT HERO (58% LEFT / 42% RIGHT) */}
        <section
          ref={heroRef}
          className="relative flex min-h-screen w-full flex-col lg:flex-row overflow-hidden bg-[#FFFFFF]"
        >
          {/* LEFT 58%: Stepped Dual-Layer B&W Civic Photography (strictly z-10) */}
          <div className="relative h-[54vh] w-full lg:h-screen lg:w-[58%] overflow-hidden bg-[#0E0E0E]">
            {/* Layer A: Full-height primary photograph, zero dead black bottom gap */}
            <div
              ref={layerARef}
              className="absolute inset-0 z-0 overflow-hidden will-change-[clip-path]"
            >
              <img
                ref={layerAImgRef}
                src={chapter.primaryImage}
                alt={chapter.primaryAlt}
                className="absolute inset-0 h-full w-full object-cover grayscale contrast-[1.15] brightness-[0.95] will-change-transform"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-transparent" />
            </div>

            {/* Layer B: Foreground vertical parallax slice strictly inside left photo's lower/mid edge (z-10) */}
            <div
              ref={layerBRef}
              className="pointer-events-none absolute right-6 bottom-[12%] z-10 hidden sm:block h-[42%] w-[26%] lg:w-[24%] overflow-hidden border border-white/25 bg-[#0E0E0E] shadow-2xl will-change-transform"
            >
              <img
                ref={layerBImgRef}
                src={chapter.sliceImage}
                alt={chapter.sliceAlt}
                className="h-full w-full object-cover grayscale contrast-[1.15] brightness-[0.95] will-change-transform"
              />
            </div>

            {/* Bottom-left archival coordinate caption over dark scrim */}
            <div className="pointer-events-none absolute bottom-6 left-6 md:left-14 z-20 flex items-center gap-4 text-white">
              <span className="font-mono-sys text-[10px] uppercase tracking-[0.2em]">
                {chapter.coords}
              </span>
              <span className="hidden sm:inline h-[1px] w-10 bg-white/50" />
              <span className="hidden sm:inline font-mono-sys text-[10px] uppercase tracking-[0.2em]">
                MP NAGAR · BHOPAL
              </span>
            </div>
          </div>

          {/* RIGHT 42%: Pure Gallery White Column with 100% Contrast #0E0E0E Typography (z-30) */}
          <div className="relative z-30 flex flex-1 flex-col justify-between gap-6 bg-[#FFFFFF] pl-8 pr-6 py-10 md:pl-12 md:pr-12 lg:min-h-screen lg:w-[42%] lg:pl-14 lg:pr-14 lg:pt-24 lg:pb-10">
            {/* Top-right: Rotating circular SVG scalloped/seal stamp */}
            <div className="flex items-start justify-between">
              <span className="font-mono-sys pt-2 text-[10px] uppercase tracking-[0.22em] text-[#787570]">
                BHOPAL CIVIC GRID
              </span>
              <div
                ref={sealRef}
                className="relative flex h-20 w-20 md:h-24 md:w-24 items-center justify-center will-change-transform"
                aria-hidden="true"
              >
                <svg viewBox="0 0 120 120" className="h-full w-full text-[#0E0E0E]">
                  <defs>
                    <path
                      id="bhopalSealPath"
                      d="M 60, 60 m -42, 0 a 42,42 0 1,1 84,0 a 42,42 0 1,1 -84,0"
                    />
                  </defs>
                  <circle
                    cx="60"
                    cy="60"
                    r="54"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.6"
                    strokeDasharray="2 3"
                  />
                  <circle
                    cx="60"
                    cy="60"
                    r="28"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.6"
                  />
                  <text
                    fill="currentColor"
                    fontSize="7.4"
                    letterSpacing="2.4"
                    className="font-mono-sys uppercase"
                  >
                    <textPath href="#bhopalSealPath" startOffset="0%">
                      BHOPAL EDITION · LIVE DISPATCH ·
                    </textPath>
                  </text>
                  <circle cx="60" cy="60" r="2.2" fill="currentColor" />
                </svg>
              </div>
            </div>

            {/* Center Editorial Copy + CTAs (100% solid #0E0E0E on #FFFFFF) */}
            <div className="relative z-30 flex flex-col gap-6 py-2">
              <p
                ref={eyebrowRef}
                className="text-[10px] md:text-[11px] font-medium uppercase tracking-[0.5em] text-[#787570]"
              >
                {chapter.eyebrow}
              </p>

              <div className="overflow-hidden py-1">
                <h1
                  ref={headlineRef}
                  className="font-editorial font-light uppercase text-[#0E0E0E] will-change-transform"
                  style={{
                    fontSize: "clamp(3.4rem, 5.8vw, 6.4rem)",
                    lineHeight: 0.88,
                    letterSpacing: "-0.02em",
                  }}
                >
                  {chapter.headline}
                </h1>
              </div>

              <div className="relative max-w-md pt-1">
                {/* Single whisper-soft radial blush/terracotta watercolor wash behind sub-CTA */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-6 -z-10 rounded-full"
                  style={{
                    background:
                      "radial-gradient(circle at 40% 55%, rgba(236, 188, 178, 0.42), transparent 72%)",
                    filter: "blur(48px)",
                  }}
                />

                <p
                  ref={subcopyRef}
                  className="text-sm leading-relaxed text-[#787570]"
                >
                  {chapter.subcopy}
                </p>

                <div className="mt-6 flex flex-wrap items-center gap-6">
                  <Link
                    href="/app"
                    prefetch={true}
                    className="group inline-flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.26em] text-[#0E0E0E]"
                  >
                    <span>ENTER 3D COMMAND</span>
                    <span className="inline-block h-[1px] w-10 bg-[#0E0E0E] transition-all duration-300 group-hover:w-14" />
                    <span className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                      ↗
                    </span>
                  </Link>

                  <Link
                    href="/assistant"
                    prefetch={true}
                    className="border-b border-[rgba(14,14,14,0.35)] pb-0.5 text-[10px] font-medium uppercase tracking-[0.28em] text-[#0E0E0E] transition-colors hover:border-[#0E0E0E] hover:opacity-75"
                  >
                    LIVE CAMERA AI
                  </Link>
                </div>
              </div>
            </div>

            {/* Bottom-right: Oversized Syne chapter counter + < > triggers + channel links */}
            <div className="flex items-end justify-between border-t border-[rgba(14,14,14,0.14)] pt-5">
              <div>
                <div className="overflow-hidden">
                  <span
                    ref={counterRef}
                    className="font-index block text-4xl md:text-5xl font-extrabold leading-none tracking-[-0.04em] text-[#0E0E0E]"
                  >
                    {chapter.index}
                  </span>
                </div>
                <div className="mt-3 flex items-center gap-5 font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                  <Link href="/app" className="hover:text-[#0E0E0E] transition-colors">
                    APP
                  </Link>
                  <Link href="/whatsapp" className="hover:text-[#0E0E0E] transition-colors">
                    WA
                  </Link>
                  <Link href="/download" className="hover:text-[#0E0E0E] transition-colors">
                    PWA
                  </Link>
                </div>
              </div>

              <div className="flex flex-col items-end gap-2.5">
                <div className="flex items-center gap-3 font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                  <span>↙</span>
                  <span>04 CHAPTERS</span>
                  <span>↗</span>
                </div>
                <div className="flex items-center border border-[rgba(14,14,14,0.2)]">
                  <button
                    type="button"
                    onClick={() => switchChapter(-1)}
                    aria-label="Previous civic chapter"
                    className="flex h-10 w-11 cursor-pointer items-center justify-center border-r border-[rgba(14,14,14,0.2)] text-sm font-light text-[#0E0E0E] transition-colors hover:bg-[#0E0E0E] hover:text-[#FFFFFF]"
                  >
                    &lt;
                  </button>
                  <button
                    type="button"
                    onClick={() => switchChapter(1)}
                    aria-label="Next civic chapter"
                    className="flex h-10 w-11 cursor-pointer items-center justify-center text-sm font-light text-[#0E0E0E] transition-colors hover:bg-[#0E0E0E] hover:text-[#FFFFFF]"
                  >
                    &gt;
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. SPREAD 01 — STAGGERED EDITORIAL STATEMENT */}
        <section className="mx-auto max-w-[1380px] px-6 md:px-14 py-28 md:py-36">
          <div className="grid grid-cols-1 gap-16 lg:grid-cols-12 lg:items-start">
            <div className="lg:col-span-3">
              <p className="font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                01 / THE CLOSED LOOP
              </p>
              <p className="mt-4 max-w-[220px] text-xs leading-relaxed text-[#787570]">
                Every street hazard in Bhopal passes through one continuous
                multimodal dispatch loop—from citizen lens to verified crew
                closure.
              </p>
            </div>

            <div className="lg:col-span-6">
              <h2 className="font-editorial text-4xl md:text-6xl font-light leading-[1.04] tracking-[-0.02em] text-[#0E0E0E]">
                A city responds only as fast as its{" "}
                <span className="italic">first signal</span> is understood and
                routed to the{" "}
                <span className="italic">nearest crew</span>.
              </h2>

              <div className="mt-12 grid grid-cols-2 gap-8 border-t border-[rgba(14,14,14,0.14)] pt-8 sm:grid-cols-3">
                <div>
                  <span className="font-mono-sys block text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                    TRIAGE ENGINE
                  </span>
                  <span className="font-editorial mt-1 block text-2xl font-normal text-[#0E0E0E]">
                    Gemini 2.5
                  </span>
                </div>
                <div>
                  <span className="font-mono-sys block text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                    SPATIAL TWIN
                  </span>
                  <span className="font-editorial mt-1 block text-2xl font-normal text-[#0E0E0E]">
                    Bhopal 3D
                  </span>
                </div>
                <div>
                  <span className="font-mono-sys block text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                    LANGUAGES
                  </span>
                  <span className="font-editorial mt-1 block text-2xl font-normal text-[#0E0E0E]">
                    HI / EN
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-3 lg:pt-12">
              <div
                ref={spreadImgRef}
                className="overflow-hidden border border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] will-change-transform"
              >
                <img
                  src="https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=900&q=85"
                  alt="Bhopal architectural elevation study"
                  className="aspect-[3/4] w-full object-cover grayscale contrast-[1.15] brightness-[0.95]"
                />
              </div>
              <p className="mt-3 font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                FIG. 02 — GRID SECTOR MP NAGAR
              </p>
            </div>
          </div>
        </section>

        {/* 3. SPREAD 02 — INTERACTIVE TYPOGRAPHIC INDEX (ZERO CARDS) */}
        <section className="mx-auto max-w-[1380px] px-6 md:px-14 pb-32">
          <div className="mb-10 flex items-baseline justify-between border-b border-[rgba(14,14,14,0.14)] pb-4">
            <span className="font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
              02 / CIVIC SURFACES
            </span>
            <span className="text-[10px] uppercase tracking-[0.4em] text-[#787570]">
              SELECT MODULE
            </span>
          </div>

          <div
            className="relative"
            onMouseLeave={() => setHoveredSurface(null)}
          >
            {INDEX_SURFACES.map((surface) => (
              <Link
                key={surface.href}
                href={surface.href}
                prefetch={true}
                onMouseEnter={() => setHoveredSurface(surface)}
                className="group flex flex-col gap-3 border-b border-[rgba(14,14,14,0.14)] py-8 md:flex-row md:items-baseline md:justify-between transition-colors hover:border-[#0E0E0E]"
              >
                <div className="flex items-baseline gap-6 md:gap-12">
                  <span className="font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
                    {surface.code}
                  </span>
                  <h3 className="font-editorial text-4xl md:text-6xl font-light tracking-[-0.02em] text-[#0E0E0E] transition-transform duration-500 ease-out group-hover:translate-x-4">
                    {surface.title}
                  </h3>
                </div>

                <div className="flex items-center justify-between gap-8 md:justify-end">
                  <p className="max-w-xs text-xs text-[#787570]">
                    {surface.descriptor}
                  </p>
                  <span className="text-lg font-light text-[#0E0E0E] transition-transform duration-300 group-hover:translate-x-1 group-hover:-translate-y-1">
                    ↗
                  </span>
                </div>
              </Link>
            ))}

            <div
              ref={previewRef}
              aria-hidden="true"
              className={`pointer-events-none fixed top-0 left-0 z-30 hidden lg:block h-44 w-36 overflow-hidden border border-[rgba(14,14,14,0.18)] bg-[#F8F7F4] transition-opacity duration-300 will-change-transform ${
                hoveredSurface ? "opacity-100" : "opacity-0"
              }`}
            >
              {hoveredSurface && (
                <img
                  src={hoveredSurface.thumb}
                  alt=""
                  className="h-full w-full object-cover grayscale contrast-[1.15] brightness-[0.95]"
                />
              )}
            </div>
          </div>
        </section>

        {/* 4. ARCHIVAL FOOTER (bg-[#F8F7F4]) */}
        <footer className="border-t border-[rgba(14,14,14,0.14)] bg-[#F8F7F4] px-6 md:px-14 py-10">
          <div className="mx-auto flex max-w-[1380px] flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap items-center gap-6 font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#0E0E0E]">
              <span>CURANCE · BHOPAL</span>
              <span className="text-[#787570]">23.2599° N — 77.4126° E</span>
            </div>

            <div className="font-mono-sys text-[10px] uppercase tracking-[0.2em] text-[#787570]">
              GEMINI 2.5 · MAPLIBRE 3D · SUPABASE REALTIME · TWILIO
            </div>

            <Link
              href="/app"
              prefetch={true}
              className="font-mono-sys inline-flex items-center gap-2 text-[10px] uppercase tracking-[0.22em] text-[#0E0E0E] transition-opacity hover:opacity-65"
            >
              <span>LAUNCH COMMAND</span>
              <span>↗</span>
            </Link>
          </div>
        </footer>
      </div>
    </SmoothScroll>
  );
}
