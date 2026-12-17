"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Project } from "@/types";
import { ArrowUpRight, ArrowRight, X, ExternalLink, Images, ZoomIn } from "lucide-react";
import { easeOut, easeSoft, viewportOnce } from "@/lib/motion";
import ProjectLightbox, { getProjectImages, normalizeExternalUrl } from "@/components/ProjectLightbox";
import { api } from "@/lib/api-client";

const PORTFOLIO_WORDS = ["cv & resume", "tech stack", "certificates"];

function RotatingPortfolioCta({ reduceMotion }: { reduceMotion: boolean }) {
  const [wordIndex, setWordIndex] = useState(0);
  const [typed, setTyped] = useState(PORTFOLIO_WORDS[0]);
  const [phase, setPhase] = useState<"pause" | "deleting" | "typing">("pause");

  useEffect(() => {
    if (reduceMotion) return;
    const currentWord = PORTFOLIO_WORDS[wordIndex];

    if (phase === "pause") {
      const t = setTimeout(() => setPhase("deleting"), 1750);
      return () => clearTimeout(t);
    }

    if (phase === "deleting") {
      if (typed.length > 0) {
        const t = setTimeout(() => setTyped((s) => s.slice(0, -1)), 48);
        return () => clearTimeout(t);
      }
      const t = setTimeout(() => {
        setWordIndex((idx) => (idx + 1) % PORTFOLIO_WORDS.length);
        setPhase("typing");
      }, 240);
      return () => clearTimeout(t);
    }

    if (typed.length < currentWord.length) {
      const t = setTimeout(
        () => setTyped(currentWord.slice(0, typed.length + 1)),
        85
      );
      return () => clearTimeout(t);
    }

    const t = setTimeout(() => setPhase("pause"), 80);
    return () => clearTimeout(t);
  }, [typed, phase, wordIndex, reduceMotion]);

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={viewportOnce}
      transition={{ duration: 0.6, ease: easeOut }}
      className="mt-10 sm:mt-12 pt-9 sm:pt-12 pb-6 sm:pb-14 border-t border-base/10 w-full flex justify-center"
    >
      {/* Shared SVG Pencil/Crayon Roughness & 3D Die-Cut Paper Cutout Filters */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id="crayon-pencil-roughen" x="-15%" y="-15%" width="130%" height="130%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.95"
              numOctaves="2"
              result="noise"
            />
            <feDisplacementMap
              in="SourceGraphic"
              in2="noise"
              scale="1.5"
              xChannelSelector="R"
              yChannelSelector="G"
            />
          </filter>

          {/* 3D Die-Cut Paper Sticker Filter: Crisp White Paper Outline + 3D Cardstock Rim + Soft Elevation Shadow */}
          <filter id="paper-cutout-3d" x="-28%" y="-28%" width="156%" height="156%">
            {/* 1. Expand mascot alpha silhouette to create exact die-cut paper border */}
            <feMorphology
              in="SourceAlpha"
              operator="dilate"
              radius="5"
              result="dilated"
            />
            <feGaussianBlur in="dilated" stdDeviation="0.55" result="smoothEdge" />
            <feComponentTransfer in="smoothEdge" result="crispCutout">
              <feFuncA type="linear" slope="14" intercept="-6" />
            </feComponentTransfer>

            {/* 2. Pure white paper outline layer */}
            <feFlood floodColor="#FFFFFF" result="whitePaper" />
            <feComposite in="whitePaper" in2="crispCutout" operator="in" result="whiteOutline" />

            {/* 3. Subtle 3D extruded cardstock thickness rim underneath (gives real raised 3D paper depth!) */}
            <feOffset in="crispCutout" dx="2.5" dy="4" result="thickOffset" />
            <feFlood floodColor="#CFC8BC" result="cardstockRimColor" />
            <feComposite in="cardstockRimColor" in2="thickOffset" operator="in" result="cardstockRim" />

            {/* 4. Soft elevated paper drop shadow */}
            <feOffset in="crispCutout" dx="3" dy="10" result="shadowOffset" />
            <feGaussianBlur in="shadowOffset" stdDeviation="5.5" result="shadowBlur" />
            <feFlood floodColor="#000000" floodOpacity="0.22" result="shadowColor" />
            <feComposite in="shadowColor" in2="shadowBlur" operator="in" result="dropShadow" />

            {/* 5. Stack: Shadow -> 3D Cardstock Edge -> Crisp White Paper Outline -> Mascot Artwork */}
            <feMerge>
              <feMergeNode in="dropShadow" />
              <feMergeNode in="cardstockRim" />
              <feMergeNode in="whiteOutline" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
      </svg>

      {/* Cohesive Centered Editorial Stage (keeps top doodles, mascot, CTA & loop arrow tightly proportioned!) */}
      <div className="relative w-full max-w-[760px] flex flex-col items-center justify-center text-center gap-5 pt-4 sm:pt-6">
        {/* Top-Left Pencil Doodle — tucked proportionally close above mascot & heading */}
        <div
          aria-hidden="true"
          className="hidden sm:flex items-center gap-1.5 absolute -top-2 left-4 md:left-10 pointer-events-none select-none -rotate-[7deg] text-fg/55"
        >
          <span className="serif text-[19px] md:text-[21px] font-bold tracking-normal leading-none">
            psst.. over here!
          </span>
          <svg width="20" height="20" viewBox="0 0 28 28" fill="none">
            <g filter="url(#crayon-pencil-roughen)">
              <path
                d="M14 3 L15.8 11.2 L24 13 L15.8 14.8 L14 23 L12.2 14.8 L4 13 L12.2 11.2 Z"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        </div>

        {/* Top-Right Pencil Doodle — balanced symmetrically across the centered stage */}
        <div
          aria-hidden="true"
          className="hidden sm:flex flex-col items-end absolute -top-2 right-4 md:right-10 pointer-events-none select-none rotate-[6deg] text-fg/55"
        >
          <span className="serif text-[19px] md:text-[21px] font-bold tracking-normal leading-none">
            all the good stuff ✦
          </span>
          <svg width="108" height="14" viewBox="0 0 112 14" fill="none" className="mt-0.5">
            <g filter="url(#crayon-pencil-roughen)">
              <path
                d="M4 9 Q 30 2, 56 8 T 108 6"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeDasharray="4.5 4"
              />
            </g>
          </svg>
        </div>

        {/* Centered "looking for my ..." Heading (100% Fixed Width Sizer — ZERO horizontal push!) */}
        <p className="h-[48px] sm:h-[58px] md:h-[64px] flex items-baseline justify-center whitespace-nowrap text-[clamp(19px,4.8vw,34px)] font-bold tracking-tight leading-none text-base/60">
          <span>looking for my&nbsp;</span>
          <span className="inline-grid align-baseline text-left">
            <span
              aria-hidden="true"
              className="invisible col-start-1 row-start-1 inline-flex items-baseline"
            >
              <span className="serif text-[1.28em] font-bold leading-none">
                certificates
              </span>
              <span className="inline-block w-[2px] ml-1" />
              <span className="ml-1.5">?</span>
            </span>

            <span className="col-start-1 row-start-1 inline-flex items-baseline">
              <span className="serif text-[1.28em] font-bold text-[var(--base)] leading-none underline decoration-base/25 decoration-2 underline-offset-[6px] sm:underline-offset-8">
                {reduceMotion ? "certificates" : typed || "\u200B"}
              </span>
              {!reduceMotion && (
                <span
                  aria-hidden="true"
                  className="inline-block w-[2px] h-[0.82em] bg-base/80 ml-1 translate-y-[0.06em] rounded-full animate-pulse"
                />
              )}
              <span className="text-base/40 ml-1.5">?</span>
            </span>
          </span>
        </p>

        {/* Dead-Centered CTA Button with Mascot anchored Bottom-Left & Graceful Loop Arrow on Right */}
        <div className="relative inline-flex items-center justify-center mt-1">
          {/* Cute Dino-Corgi Mascot anchored cleanly at BOTTOM-LEFT of button (Desktop) */}
          <div className="hidden sm:flex absolute right-full top-1/2 -translate-y-[26%] mr-5 md:mr-7 shrink-0 flex-col items-center justify-end pt-3 pr-2 pointer-events-none select-none">
            {/* Hand-sketched crayon/pencil "??" floating above mascot's pointing hand */}
            <motion.div
              aria-hidden="true"
              animate={
                reduceMotion
                  ? undefined
                  : {
                      y: [0, -5, 0],
                      rotate: [-4, 4, -4],
                    }
              }
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-2.5 -right-2 z-10"
            >
              <svg
                width="48"
                height="40"
                viewBox="0 0 64 54"
                fill="none"
                className="text-fg/85 drop-shadow-[0_2px_3px_rgba(0,0,0,0.08)]"
              >
                <g filter="url(#crayon-pencil-roughen)" transform="rotate(-12 20 26)">
                  <path
                    d="M12 16 C12 9, 25 7, 26 14 C27 20, 19 22, 19 29"
                    stroke="currentColor"
                    strokeWidth="4.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M13 15.5 C13.5 10, 24 8.5, 25 14.5 C25.8 19.5, 19.5 22, 19.5 28.5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    opacity="0.45"
                  />
                  <circle cx="19.5" cy="38" r="2.8" fill="currentColor" />
                </g>
                <g filter="url(#crayon-pencil-roughen)" transform="rotate(11 45 24)">
                  <path
                    d="M38 15 C38 9.5, 49 8.5, 50 14.5 C50.8 19.5, 44 21.5, 44 27.5"
                    stroke="currentColor"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.88"
                  />
                  <circle cx="44.2" cy="35.5" r="2.4" fill="currentColor" opacity="0.88" />
                </g>
              </svg>
            </motion.div>

            <motion.img
              src="/mascot-dino-corgi.png"
              alt="Cute Dino-Corgi 3D paper cutout mascot pointing up"
              animate={
                reduceMotion
                  ? undefined
                  : {
                      y: [0, -4, 0],
                      rotate: [-1.5, 1.5, -1.5],
                    }
              }
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              style={{ filter: "url(#paper-cutout-3d)" }}
              className="relative z-10 w-24 md:w-[108px] h-auto object-contain"
            />

            {/* Grounded Elliptical Floor Shadow directly beneath the mascot's feet */}
            <motion.div
              aria-hidden="true"
              animate={
                reduceMotion
                  ? undefined
                  : {
                      scaleX: [1, 0.88, 1],
                      opacity: [0.34, 0.2, 0.34],
                    }
              }
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              className="-mt-2 w-20 md:w-[88px] h-3 rounded-full bg-black/35 dark:bg-black/60 blur-[5px]"
            />
          </div>

          <Link
            href="/portfolio"
            className="group inline-flex items-center justify-center gap-2.5 serif py-3 px-7 min-h-12 rounded-[14px] text-[20px] sm:text-[22px] font-bold text-bg bg-base shadow-lg shadow-black/15 hover:scale-105 active:scale-95 transition-all duration-300 w-fit shrink-0"
          >
            <span>open portfolio</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>

          {/* Graceful Aesthetic Looping Circular Pencil Arrow + crisp "press here!" (lowered slightly for balance!) */}
          <div
            aria-hidden="true"
            className="hidden sm:flex items-center pointer-events-none select-none text-fg/70 absolute left-full top-1/2 -translate-y-[14%] ml-3.5"
          >
            <svg
              width="108"
              height="62"
              viewBox="0 0 112 64"
              fill="none"
              className="w-[96px] md:w-[108px] h-auto shrink-0"
            >
              <g filter="url(#crayon-pencil-roughen)">
                {/* Wide, smooth calligraphic circle-loop dashed pencil arrow */}
                <path
                  d="M 104 20 C 88 9, 62 15, 57 31 C 52 47, 72 52, 77 37 C 82 23, 62 16, 45 25 C 31 32, 22 30, 9 25"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeDasharray="5.5 4.2"
                />
                {/* Crisp hand-drawn pencil arrowhead pointing gently up-left into button */}
                <path
                  d="M 19 19.5 L 7.5 24.5 L 16.5 33.5"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
            <div className="flex flex-col items-start ml-1.5 -mt-5 rotate-[-6deg] text-left">
              <span className="serif text-[22px] md:text-[24px] font-bold leading-none text-fg/80 whitespace-nowrap">
                press here!
              </span>
              <svg width="78" height="10" viewBox="0 0 82 10" fill="none" className="mt-0.5 text-fg/45">
                <g filter="url(#crayon-pencil-roughen)">
                  <path
                    d="M3 6 Q 40 2, 78 5"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </g>
              </svg>
            </div>
          </div>
        </div>

        {/* Mobile Bottom Row: Mascot on Bottom-Left + Circular Loop "press here!" on Right */}
        <div className="flex sm:hidden items-center justify-center gap-4 -mt-1 pointer-events-none select-none">
          <div className="relative flex flex-col items-center justify-end pt-3 pr-2">
            <motion.div
              aria-hidden="true"
              animate={
                reduceMotion
                  ? undefined
                  : {
                      y: [0, -4, 0],
                      rotate: [-4, 4, -4],
                    }
              }
              transition={{ duration: 2.8, repeat: Infinity, ease: "easeInOut" }}
              className="absolute -top-2 -right-2 z-10"
            >
              <svg width="44" height="38" viewBox="0 0 64 54" fill="none" className="text-fg/85">
                <g filter="url(#crayon-pencil-roughen)" transform="rotate(-12 20 26)">
                  <path
                    d="M12 16 C12 9, 25 7, 26 14 C27 20, 19 22, 19 29"
                    stroke="currentColor"
                    strokeWidth="4.4"
                    strokeLinecap="round"
                  />
                  <circle cx="19.5" cy="38" r="2.8" fill="currentColor" />
                </g>
                <g filter="url(#crayon-pencil-roughen)" transform="rotate(11 45 24)">
                  <path
                    d="M38 15 C38 9.5, 49 8.5, 50 14.5 C50.8 19.5, 44 21.5, 44 27.5"
                    stroke="currentColor"
                    strokeWidth="3.8"
                    strokeLinecap="round"
                    opacity="0.88"
                  />
                  <circle cx="44.2" cy="35.5" r="2.4" fill="currentColor" opacity="0.88" />
                </g>
              </svg>
            </motion.div>

            <motion.img
              src="/mascot-dino-corgi.png"
              alt="Cute Dino-Corgi 3D paper cutout mascot pointing up"
              animate={
                reduceMotion
                  ? undefined
                  : {
                      y: [0, -3.5, 0],
                      rotate: [-1.5, 1.5, -1.5],
                    }
              }
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              style={{ filter: "url(#paper-cutout-3d)" }}
              className="relative z-10 w-24 h-auto object-contain"
            />
            <motion.div
              aria-hidden="true"
              animate={
                reduceMotion
                  ? undefined
                  : {
                      scaleX: [1, 0.88, 1],
                      opacity: [0.34, 0.2, 0.34],
                    }
              }
              transition={{ duration: 3.4, repeat: Infinity, ease: "easeInOut" }}
              className="-mt-2 w-20 h-3 rounded-full bg-black/35 dark:bg-black/60 blur-[5px]"
            />
          </div>

          <div className="flex flex-col items-start text-fg/70 -mt-5">
            <svg width="50" height="46" viewBox="0 0 54 50" fill="none">
              <g filter="url(#crayon-pencil-roughen)">
                <path
                  d="M 46 42 C 30 45, 18 36, 22 25 C 25 16, 37 20, 33 28 C 28 36, 16 26, 13 8"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeDasharray="4.5 3.5"
                />
                <path
                  d="M 7 15 L 13 6 L 20 13"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </g>
            </svg>
            <span className="serif text-[20px] font-bold leading-none mt-0.5 -rotate-3 text-fg/80">
              press here!
            </span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

interface ProjectsProps {
  projects: Project[];
}

export default function Projects({ projects }: ProjectsProps) {
  const [liveProjects, setLiveProjects] = useState<Project[]>(projects);
  const [activeCategory, setActiveCategory] = useState("All");
  const [selectedCaseStudy, setSelectedCaseStudy] = useState<Project | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    project: Project;
    initialIndex: number;
  } | null>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    api
      .getProjects()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setLiveProjects(data as unknown as Project[]);
        }
      })
      .catch(() => {});
  }, []);

  const categories = ["All", "Web Apps", "Mobile & UI/UX", "Systems & NLP"];

  const filteredProjects =
    activeCategory === "All"
      ? liveProjects
      : activeCategory === "Web Apps"
      ? liveProjects.filter((p) =>
          (p.tags || (p as any).techStack || []).some((t: string) =>
            /\b(react|next\.?js|cms|typescript|tailwind|node\.?js|express|bootstrap|mongodb)\b/i.test(t)
          )
        )
      : activeCategory === "Mobile & UI/UX"
      ? liveProjects.filter((p) =>
          (p.tags || (p as any).techStack || []).some((t: string) =>
            /\b(flutter|dart|mobile|ui\/ux|ui|ux|android|ios|figma|provider)\b/i.test(t)
          )
        )
      : liveProjects.filter((p) =>
          (p.tags || (p as any).techStack || []).some((t: string) =>
            /\b(python|nlp|fastapi|bm25|groq|gradio|scikit-learn|nltk|sentence-transformers|machine learning|ai)\b/i.test(t)
          )
        );

  return (
    <section
      id="projects"
      className="flex flex-col pt-13 pb-6 sm:pb-8 px-6 md:px-9 relative max-w-304 w-full mx-auto scroll-mt-16 sm:scroll-mt-20 md:scroll-mt-24"
    >
      <motion.h2
        className="text-[27px] sm:text-[34px] md:text-[40px] w-full max-w-4xl text-base font-bold tracking-tight leading-snug"
        initial={reduceMotion ? false : { opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewportOnce}
        transition={{ duration: 0.7, ease: easeOut }}
      >
        edgar turns difficult problems into clean solutions — and builds digital experiences you might accidentally spend hours on.
      </motion.h2>

      <div className="py-6 gap-6 w-full flex flex-col">
        {/* Category Filter Pills (Tayo-style, scrollable on mobile) */}
        <div className="w-full overflow-x-auto no-scrollbar py-1 -my-1">
          <motion.div
            className="bg-surface-muted w-max max-w-full my-2 p-1 sm:p-1.5 rounded-full flex items-center gap-1 sm:gap-2 border-2 sm:border-4 shadow-inner border-surface"
            initial={reduceMotion ? false : { opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewportOnce}
            transition={{ duration: 0.6, delay: 0.1, ease: easeOut }}
          >
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`py-1.5 sm:py-2 px-3.5 sm:px-5 text-xs sm:text-sm rounded-full font-semibold transition-all duration-300 whitespace-nowrap cursor-pointer shrink-0 ${
                  activeCategory === cat
                    ? "bg-base text-bg shadow-sm"
                    : "text-fg/75 hover:text-fg"
                }`}
              >
                {cat}
              </button>
            ))}
          </motion.div>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8 w-full mt-4">
          {filteredProjects.map((project, index) => {
            const projectTags = project.tags || (project as any).techStack || [];
            const projectImages = getProjectImages(project);
            const coverImage = projectImages[0];
            const liveHref = normalizeExternalUrl(project.liveUrl || project.projectUrl);
            const githubHref = normalizeExternalUrl(project.githubUrl);

            return (
              <motion.div
                key={project.id}
                className="h-auto w-full group flex flex-col justify-between"
                initial={reduceMotion ? false : { opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{
                  duration: 0.6,
                  delay: reduceMotion ? 0 : Math.min(index * 0.08, 0.3),
                  ease: easeOut,
                }}
              >
                <div>
                  {/* Visual Preview Card matching Tayo */}
                  <div
                    onClick={() => {
                      if (projectImages.length > 0) {
                        setLightboxState({ project, initialIndex: 0 });
                      } else {
                        setSelectedCaseStudy(project);
                      }
                    }}
                    className="w-full p-2.5 shadow-inner rounded-3xl transition-all duration-300 bg-surface-muted overflow-hidden group-hover:bg-base/10 cursor-pointer"
                  >
                    <div className="relative w-full aspect-video bg-gradient-to-br from-base/5 to-base/10 rounded-2xl flex flex-col items-center justify-center overflow-hidden">
                      {coverImage ? (
                        <>
                          <img
                            src={coverImage}
                            alt={project.title}
                            width={640}
                            height={360}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          {/* Subtle Hover Overlay */}
                          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors duration-300 flex items-center justify-center">
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 px-3 py-1.5 rounded-full bg-black/75 backdrop-blur-md text-white text-xs font-mono font-semibold flex items-center gap-1.5 border border-white/15 shadow-lg">
                              <ZoomIn className="w-3.5 h-3.5" />
                              {projectImages.length > 1
                                ? `View ${projectImages.length} Photos`
                                : "Zoom Image"}
                            </span>
                          </div>
                          {projectImages.length > 1 && (
                            <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1 rounded-full bg-black/75 backdrop-blur-md text-white text-[11px] font-mono font-semibold flex items-center gap-1.5 border border-white/15 shadow-md">
                              <Images className="w-3.5 h-3.5" />
                              {projectImages.length}
                            </span>
                          )}
                        </>
                      ) : (
                        <div className="p-4 text-center flex flex-col items-center justify-center">
                          <span className="text-4xl sm:text-5xl font-bold text-base/20 select-none">
                            {project.title.charAt(0)}
                          </span>
                          <span className="text-xs font-mono text-base/70 mt-1 uppercase tracking-wider">
                            {projectTags[0] || ""}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Details */}
                  <div className="flex flex-col gap-2 mt-4 px-1">
                    <div className="flex justify-between items-start w-full gap-2">
                      <h3 className="text-base text-lg font-semibold tracking-tight">
                        {project.title}
                      </h3>
                      <span className="bg-base/5 text-base/80 text-xs font-mono font-medium rounded-full py-1 px-3 whitespace-nowrap">
                        {project.year || "2024"}
                      </span>
                    </div>

                    <p className="text-base/80 text-xs font-medium">
                      {project.subtitle || ""}
                    </p>

                    <p className="w-full text-base/75 text-sm line-clamp-3 leading-relaxed mt-1">
                      {project.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {projectTags.slice(0, 3).map((tag: string) => (
                        <span
                          key={tag}
                          className="text-[11px] bg-base/5 text-base/80 px-2.5 py-0.5 rounded-full font-medium"
                        >
                          {tag}
                        </span>
                      ))}
                      {projectTags.length > 3 && (
                        <span className="text-[11px] bg-base/5 text-base/75 px-2 py-0.5 rounded-full font-medium">
                          +{projectTags.length - 3}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-4 mt-5 px-1 pt-3 border-t border-base/5">
                <button
                  type="button"
                  onClick={() => setSelectedCaseStudy(project)}
                  className="flex gap-1.5 items-center group/link text-base font-semibold text-xs sm:text-sm hover:opacity-75 transition-opacity cursor-pointer"
                >
                  <span>Read Case Study</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5" />
                </button>

                <div className="flex items-center gap-3">
                  {projectImages.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setLightboxState({ project, initialIndex: 0 })}
                      className="text-fg/70 hover:text-fg transition-colors cursor-pointer"
                      title="View Project Gallery"
                      aria-label={`View ${project.title} gallery`}
                    >
                      <Images className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {liveHref && (
                    <a
                      href={liveHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-fg/70 hover:text-fg transition-colors"
                      title="Live Demo"
                      aria-label={`${project.title} live demo`}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {githubHref && (
                    <a
                      href={githubHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-fg/70 hover:text-fg transition-colors"
                      title="Source Code"
                      aria-label={`${project.title} source code`}
                    >
                      <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                        <path
                          fillRule="evenodd"
                          clipRule="evenodd"
                          d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                        />
                      </svg>
                    </a>
                  )}
                </div>
              </div>
            </motion.div>
          );
        })}
        </div>

        {/* Clean Editorial Portfolio Prompt with Rotating Typing Animation */}
        <RotatingPortfolioCta reduceMotion={Boolean(reduceMotion)} />
      </div>

      {/* Portal-mounted Multi-Image Lightbox Modal */}
      <ProjectLightbox
        project={lightboxState?.project || null}
        initialIndex={lightboxState?.initialIndex || 0}
        onClose={() => setLightboxState(null)}
      />

      {/* Case Study Modal (Clean, Light, Tayo Aesthetic — supports both custom caseStudy & CMS projects) */}
      <AnimatePresence>
        {selectedCaseStudy && (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 sm:p-6 bg-black/55 backdrop-blur-sm"
            onClick={() => setSelectedCaseStudy(null)}
          >
            <motion.div
              className="bg-surface text-base rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 sm:p-8 shadow-2xl relative border border-base/10"
              initial={{ scale: 0.95, opacity: 0, y: 15 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 15 }}
              transition={{ duration: 0.25, ease: easeSoft }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-base/10 pb-4 mb-6">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-base/50">
                    Case Study • {selectedCaseStudy.year || "2024"}
                  </span>
                  <h3 className="text-2xl font-bold text-base mt-1">
                    {selectedCaseStudy.title}
                  </h3>
                  {selectedCaseStudy.subtitle && (
                    <p className="text-sm text-base/70 font-medium">
                      {selectedCaseStudy.subtitle}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCaseStudy(null)}
                  className="w-10 h-10 rounded-full bg-base/5 hover:bg-base/10 flex items-center justify-center transition-colors text-base cursor-pointer"
                  aria-label="Close case study"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Project Image Gallery inside Case Study (click any image to zoom) */}
              {getProjectImages(selectedCaseStudy).length > 0 && (
                <div className="mb-6">
                  <h4 className="text-xs font-mono uppercase tracking-widest text-base font-bold mb-2.5">
                    Project Gallery ({getProjectImages(selectedCaseStudy).length})
                  </h4>
                  <div
                    className={`grid gap-2.5 ${
                      getProjectImages(selectedCaseStudy).length === 1
                        ? "grid-cols-1"
                        : "grid-cols-2 sm:grid-cols-3"
                    }`}
                  >
                    {getProjectImages(selectedCaseStudy).map((imgUrl, idx) => (
                      <div
                        key={idx}
                        onClick={() =>
                          setLightboxState({
                            project: selectedCaseStudy,
                            initialIndex: idx,
                          })
                        }
                        className="relative aspect-video rounded-xl overflow-hidden border border-base/10 bg-surface-muted cursor-zoom-in group/thumb"
                      >
                        <img
                          src={imgUrl}
                          alt={`${selectedCaseStudy.title} screenshot ${idx + 1}`}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover/thumb:scale-105"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedCaseStudy.caseStudy ? (
                <div className="space-y-6 text-sm text-base/80 leading-relaxed">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-widest text-base font-bold mb-2">
                      01. The Challenge
                    </h4>
                    <p className="bg-surface-muted p-4 rounded-2xl border border-base/10">
                      {selectedCaseStudy.caseStudy.challenge}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-widest text-base font-bold mb-2">
                      02. The Solution
                    </h4>
                    <p className="bg-surface-muted p-4 rounded-2xl border border-base/10">
                      {selectedCaseStudy.caseStudy.solution}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-widest text-base font-bold mb-2">
                      03. Tech Stack
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {selectedCaseStudy.caseStudy.techStack.map((tech) => (
                        <span
                          key={tech}
                          className="bg-base/5 text-base px-3 py-1 rounded-full text-xs font-medium"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-widest text-base font-bold mb-2">
                      04. Key Lessons Learned
                    </h4>
                    <p className="bg-surface-muted p-4 rounded-2xl border border-base/10">
                      {selectedCaseStudy.caseStudy.lessons}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-5 text-sm text-base/80 leading-relaxed">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-widest text-base font-bold mb-2">
                      Overview
                    </h4>
                    <p className="bg-surface-muted p-4 rounded-2xl border border-base/10">
                      {selectedCaseStudy.description}
                    </p>
                  </div>
                  {(selectedCaseStudy.tags || (selectedCaseStudy as any).techStack || []).length > 0 && (
                    <div>
                      <h4 className="text-xs font-mono uppercase tracking-widest text-base font-bold mb-2">
                        Tech Stack
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {(selectedCaseStudy.tags || (selectedCaseStudy as any).techStack || []).map(
                          (tech: string) => (
                            <span
                              key={tech}
                              className="bg-base/5 text-base px-3 py-1 rounded-full text-xs font-medium"
                            >
                              {tech}
                            </span>
                          )
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="mt-8 pt-4 border-t border-base/10 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setSelectedCaseStudy(null)}
                  className="px-5 py-2.5 rounded-full text-xs font-semibold bg-base/5 hover:bg-base/10 text-base transition-colors cursor-pointer"
                >
                  Close
                </button>
                {normalizeExternalUrl(selectedCaseStudy.liveUrl || selectedCaseStudy.projectUrl) && (
                  <a
                    href={normalizeExternalUrl(
                      selectedCaseStudy.liveUrl || selectedCaseStudy.projectUrl
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold bg-base text-bg hover:bg-base/85 transition-colors"
                  >
                    <span>Visit Live Site</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
