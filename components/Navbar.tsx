'use client';

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from '@hugeicons/react';
import { Github, Instagram, Linkedin01Icon } from '@hugeicons/core-free-icons';
import {
  ChevronDown,
  Receipt,
  Keyboard,
  Gamepad2,
  FileText,
  Scissors,
  Compass,
  ArrowUpRight,
} from "lucide-react";
import RopeToggle from './RopeToggle';

interface ToolMenuItem {
  id: string;
  label: string;
  description: string;
  href: string;
  accentBg: string;
  tilt: string;
  icon: React.ComponentType<{ className?: string }>;
}

const TOOL_ITEMS: ToolMenuItem[] = [
  {
    id: "split-bill",
    label: "Split Bill",
    description: "Receipt splitter for group hangouts",
    href: "/split-bill",
    accentBg: "#B64D34",
    tilt: "-rotate-3",
    icon: Receipt,
  },
  {
    id: "typewriter",
    label: "Typewriter",
    description: "Mechanical typing test & WPM leaderboard",
    href: "/typewriter",
    accentBg: "#4E6647",
    tilt: "rotate-3",
    icon: Keyboard,
  },
  {
    id: "dino-run",
    label: "Dino Run",
    description: "Retro pixel endless runner arcade",
    href: "/dino",
    accentBg: "#9C6E34",
    tilt: "-rotate-3",
    icon: Gamepad2,
  },
  {
    id: "pdf-tools",
    label: "PDF Tools",
    description: "Merge, split & convert PDFs locally",
    href: "/world",
    accentBg: "#8E312B",
    tilt: "rotate-3",
    icon: FileText,
  },
  {
    id: "bg-remover",
    label: "BG Remover",
    description: "Instant transparent PNG cutout studio",
    href: "/world",
    accentBg: "#365B6D",
    tilt: "-rotate-3",
    icon: Scissors,
  },
];

const socials = [
  { href: "https://www.linkedin.com/in/christopher-edgar-id/", icon: Linkedin01Icon, label: "LinkedIn" },
  { href: "https://github.com/Raged9", icon: Github, label: "GitHub" },
  { href: "https://www.instagram.com/christopheredgar_/", icon: Instagram, label: "Instagram" },
];

export default function Navbar() {
  const reduceMotion = Boolean(useReducedMotion());
  const [open, setOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [mobileToolsOpen, setMobileToolsOpen] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const closeTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Close desktop tools dropdown on outside click or Escape key
  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setToolsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setToolsOpen(false);
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    };
  }, []);

  const handleToolsMouseEnter = () => {
    if (closeTimeoutRef.current) clearTimeout(closeTimeoutRef.current);
    setToolsOpen(true);
  };

  const handleToolsMouseLeave = () => {
    closeTimeoutRef.current = setTimeout(() => {
      setToolsOpen(false);
    }, 150);
  };

  return (
    <>
      <motion.nav
        className="flex z-50 fixed top-0 left-0 right-0 justify-between max-w-304 w-full mx-auto px-4 md:px-9 py-4 md:py-9 bg-bg/5 backdrop-blur-sm"
        initial={reduceMotion ? false : { y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
      >
        <div className="flex items-center gap-4 md:gap-12">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Link href="/" className="inline-flex items-center">
              <span className="font-bold text-[19px] tracking-[-0.6px] text-fg hover:opacity-80 transition-opacity leading-none">
                edgar.
              </span>
            </Link>
          </motion.div>

          {/* Desktop nav links */}
          <motion.div
            className="hidden md:flex items-center gap-8"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            <Link
              href="/#projects"
              className="inline-block origin-center text-fg/70 hover:text-fg hover:scale-110 transition-all duration-200 text-sm tracking-[-0.5px]"
            >
              projects
            </Link>

            {/* Interactive Tactile Tools Dropdown */}
            <div
              ref={dropdownRef}
              className="relative"
              onMouseEnter={handleToolsMouseEnter}
              onMouseLeave={handleToolsMouseLeave}
            >
              <button
                type="button"
                onClick={() => setToolsOpen((prev) => !prev)}
                aria-expanded={toolsOpen}
                aria-haspopup="menu"
                className={`inline-flex items-center gap-1 origin-center transition-all duration-200 text-sm tracking-[-0.5px] cursor-pointer ${
                  toolsOpen
                    ? "text-fg scale-105"
                    : "text-fg/70 hover:text-fg hover:scale-110"
                }`}
              >
                <span>tools</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    toolsOpen ? "rotate-180 text-fg" : "opacity-65"
                  }`}
                />
              </button>

              <AnimatePresence>
                {toolsOpen && (
                  <motion.div
                    role="menu"
                    initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.97 }}
                    transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute top-full left-1/2 -translate-x-1/2 pt-3.5 z-[60]"
                  >
                    <div className="w-[344px] rounded-2xl bg-surface border border-base/15 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.28)] overflow-hidden">
                      {/* Tool Rows */}
                      <div className="p-2 space-y-1 bg-surface">
                        {TOOL_ITEMS.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.id}
                              href={item.href}
                              role="menuitem"
                              onClick={() => setToolsOpen(false)}
                              className="group flex items-center gap-3 p-2.5 rounded-xl bg-surface hover:bg-surface-muted transition-colors duration-200"
                            >
                              {/* Tactile Tilted Mini Sticker Icon (matches Hero & Portfolio stickers!) */}
                              <div
                                style={{ backgroundColor: item.accentBg }}
                                className={`size-9 rounded-lg border-2 border-white dark:border-white/80 shadow-[0_4px_10px_rgba(0,0,0,0.16)] flex items-center justify-center shrink-0 text-white ${item.tilt} group-hover:rotate-0 group-hover:scale-110 transition-all duration-200`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>

                              <div className="min-w-0 flex-1">
                                <span className="block text-[13.5px] font-semibold text-fg leading-tight tracking-tight">
                                  {item.label}
                                </span>
                                <p className="text-[11.5px] text-fg/55 truncate mt-0.5 leading-snug">
                                  {item.description}
                                </p>
                              </div>

                              <ArrowUpRight className="w-3.5 h-3.5 text-fg/35 group-hover:text-fg group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0" />
                            </Link>
                          );
                        })}
                      </div>

                      {/* Signature 3D Pop-Up Map Footer Shortcut */}
                      <Link
                        href="/world"
                        role="menuitem"
                        onClick={() => setToolsOpen(false)}
                        className="group flex items-center justify-between gap-3 px-4 py-3 bg-surface-muted hover:bg-base/10 border-t border-base/10 transition-colors duration-200"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="size-8 rounded-lg bg-base text-bg flex items-center justify-center shrink-0 group-hover:rotate-12 transition-transform duration-300">
                            <Compass className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <span className="block text-xs font-semibold text-fg leading-tight">
                              Explore 3D Interactive Map
                            </span>
                            <span className="block text-[10.5px] text-fg/55 truncate">
                              Fly a paper glider across all tools
                            </span>
                          </div>
                        </div>
                        <span className="font-mono text-[10px] uppercase tracking-wider text-fg/70 group-hover:text-fg inline-flex items-center gap-0.5 shrink-0 font-semibold">
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                        </span>
                      </Link>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              href="/blog"
              prefetch={false}
              className="inline-block origin-center text-fg/70 hover:text-fg hover:scale-110 transition-all duration-200 text-sm tracking-[-0.5px]"
            >
              blog
            </Link>

            <Link
              href="/portfolio"
              className="inline-block origin-center text-fg/70 hover:text-fg hover:scale-110 transition-all duration-200 text-sm tracking-[-0.5px]"
            >
              portfolio
            </Link>
          </motion.div>
        </div>

        {/* Right side in Fixed Navbar: Desktop socials + reserved slot for top-of-page bulb + Mobile Hamburger */}
        <motion.div
          className="flex items-center gap-3"
          initial={reduceMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <div className="hidden md:flex gap-3 items-center">
            {socials.map((s) => (
              <motion.a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                whileHover={reduceMotion ? undefined : { scale: 1.1, y: -2 }}
                whileTap={reduceMotion ? undefined : { scale: 0.95 }}
                className="flex items-center justify-center"
              >
                <HugeiconsIcon
                  icon={s.icon}
                  size={18}
                  strokeWidth={1.7}
                  className="text-fg/70 hover:text-fg transition-colors duration-300"
                />
              </motion.a>
            ))}
          </div>

          {/* Reserved spacer so social icons don't overlap the bulb at the top of the page */}
          <span className="hidden md:block w-px h-3.5 opacity-0 mx-0.5 pointer-events-none" aria-hidden="true" />
          <div className="w-8 h-8 pointer-events-none" aria-hidden="true" />

          {/* Mobile hamburger */}
          <button
            className="md:hidden flex flex-col justify-center items-center gap-1.5 min-w-11 min-h-11 cursor-pointer"
            onClick={() => setOpen(!open)}
            aria-label="Toggle menu"
          >
            <motion.span
              className="block w-5 h-0.5 bg-base rounded-full origin-center"
              animate={open ? { rotate: 45, y: 8 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.2 }}
            />
            <motion.span
              className="block w-5 h-0.5 bg-base rounded-full"
              animate={open ? { opacity: 0 } : { opacity: 1 }}
              transition={{ duration: 0.2 }}
            />
            <motion.span
              className="block w-5 h-0.5 bg-base rounded-full origin-center"
              animate={open ? { rotate: -45, y: -8 } : { rotate: 0, y: 0 }}
              transition={{ duration: 0.2 }}
            />
          </button>
        </motion.div>
      </motion.nav>

      {/* Top-of-Home-Page Anchored Rope Toggle Bulb (scrolls away naturally when scrolling down) */}
      <motion.div
        className="absolute top-0 left-0 right-0 z-[55] max-w-304 w-full mx-auto px-4 md:px-9 py-4 md:py-9 flex justify-end items-center pointer-events-none"
        initial={reduceMotion ? false : { y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
      >
        <div className="flex items-center gap-3">
          <span className="hidden md:block w-px h-3.5 bg-base/15 mx-0.5" aria-hidden="true" />
          <div className="pointer-events-auto flex items-center">
            <RopeToggle />
          </div>
          <div className="md:hidden min-w-11 min-h-11" aria-hidden="true" />
        </div>
      </motion.div>

      {/* Mobile menu with sleek Tools Accordion */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-40 bg-bg flex flex-col px-6 pt-24 pb-10 md:hidden overflow-y-auto"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25 }}
          >
            <nav className="flex flex-col gap-5 flex-1">
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.04 }}
              >
                <Link
                  href="/#projects"
                  onClick={() => setOpen(false)}
                  className="text-3xl font-semibold text-fg/70 hover:text-fg transition-colors"
                >
                  projects
                </Link>
              </motion.div>

              {/* Mobile Tools Accordion */}
              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 }}
                className="flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => setMobileToolsOpen((prev) => !prev)}
                  aria-expanded={mobileToolsOpen}
                  className="flex items-center justify-between w-full text-left text-3xl font-semibold text-fg/70 hover:text-fg transition-colors cursor-pointer"
                >
                  <span>tools</span>
                  <ChevronDown
                    className={`w-6 h-6 transition-transform duration-200 ${
                      mobileToolsOpen ? "rotate-180 text-fg" : "opacity-60"
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {mobileToolsOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22 }}
                      className="overflow-hidden"
                    >
                      <div className="pt-3 pb-1 space-y-2">
                        {TOOL_ITEMS.map((item) => {
                          const Icon = item.icon;
                          return (
                            <Link
                              key={item.id}
                              href={item.href}
                              onClick={() => {
                                setOpen(false);
                                setMobileToolsOpen(false);
                              }}
                              className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-muted border border-base/10 min-h-11"
                            >
                              <div
                                style={{ backgroundColor: item.accentBg }}
                                className={`size-9 rounded-lg border-2 border-white dark:border-white/80 shadow-sm flex items-center justify-center shrink-0 text-white ${item.tilt}`}
                              >
                                <Icon className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="block text-sm font-semibold text-fg leading-tight">
                                  {item.label}
                                </span>
                                <span className="block text-xs text-fg/55 truncate mt-0.5">
                                  {item.description}
                                </span>
                              </div>
                              <ArrowUpRight className="w-4 h-4 text-fg/45 shrink-0" />
                            </Link>
                          );
                        })}

                        <Link
                          href="/world"
                          onClick={() => {
                            setOpen(false);
                            setMobileToolsOpen(false);
                          }}
                          className="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-base text-bg font-medium text-xs"
                        >
                          <span className="inline-flex items-center gap-2">
                            <Compass className="w-4 h-4" />
                            <span>Explore 3D Interactive Map</span>
                          </span>
                          <ArrowUpRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.16 }}
              >
                <Link
                  href="/blog"
                  prefetch={false}
                  onClick={() => setOpen(false)}
                  className="text-3xl font-semibold text-fg/70 hover:text-fg transition-colors"
                >
                  blog
                </Link>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.22 }}
              >
                <Link
                  href="/portfolio"
                  onClick={() => setOpen(false)}
                  className="text-3xl font-semibold text-fg/70 hover:text-fg transition-colors"
                >
                  portfolio
                </Link>
              </motion.div>
            </nav>

            <div className="flex gap-2 items-center pt-6">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="min-w-11 min-h-11 flex items-center justify-center"
                >
                  <HugeiconsIcon icon={s.icon} size={22} strokeWidth={2} className="text-fg/75" />
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
