'use client';

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HugeiconsIcon } from '@hugeicons/react';
import { Github, Instagram, Linkedin01Icon } from '@hugeicons/core-free-icons';
import RopeToggle from './RopeToggle';

const navLinks = [
  { href: "/#projects", label: "projects" },
  { href: "/world", label: "tools" },
  // { href: "/me", label: "me" },
  { href: "/blog", label: "blog" },
  { href: "/portfolio", label: "portfolio" },
];

const socials = [
  { href: "https://www.linkedin.com/in/christopher-edgar-id/", icon: Linkedin01Icon, label: "LinkedIn" },
  { href: "https://github.com/Raged9", icon: Github, label: "GitHub" },
  { href: "https://www.instagram.com/christopheredgar_/", icon: Instagram, label: "Instagram" },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <motion.nav
        className="flex z-50 fixed top-0 left-0 right-0 justify-between max-w-304 w-full mx-auto px-4 md:px-9 py-4 md:py-9 bg-bg/5 backdrop-blur-sm"
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.8, ease: [0.21, 0.47, 0.32, 0.98] }}
      >
        <div className="flex items-center gap-4 md:gap-12">
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <Link href="/" className="inline-flex items-center">
              <span className="font-bold text-[19px] tracking-[-0.6px] text-base hover:opacity-80 transition-opacity leading-none">
                edgar.
              </span>
            </Link>
          </motion.div>

          {/* Desktop nav links */}
          <motion.div
            className="hidden md:flex items-center gap-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            {navLinks.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                prefetch={l.href === "/blog" ? false : undefined}
                className="inline-block origin-center text-fg/70 hover:text-fg hover:scale-110 transition-all duration-200 text-sm tracking-[-0.5px]"
              >
                {l.label}
              </Link>
            ))}
          </motion.div>
        </div>

        {/* Right side in Fixed Navbar: Desktop socials + reserved slot for top-of-page bulb + Mobile Hamburger */}
        <motion.div
          className="flex items-center gap-3"
          initial={{ opacity: 0 }}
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
                whileHover={{ scale: 1.1, y: -2 }}
                whileTap={{ scale: 0.95 }}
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
            className="md:hidden flex flex-col justify-center items-center gap-1.5 min-w-11 min-h-11"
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
        initial={{ y: -100, opacity: 0 }}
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

      {/* Mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            className="fixed inset-0 z-40 bg-bg flex flex-col px-6 pt-24 pb-10 md:hidden"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25 }}
          >
            <nav className="flex flex-col gap-6 flex-1">
              {navLinks.map((l, i) => (
                <motion.div
                  key={l.href}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07 }}
                >
                  <Link
                    href={l.href}
                    prefetch={l.href === "/blog" ? false : undefined}
                    onClick={() => setOpen(false)}
                    className="text-3xl font-semibold text-fg/70 hover:text-fg transition-colors"
                  >
                    {l.label}
                  </Link>
                </motion.div>
              ))}
            </nav>

            <div className="flex gap-2 items-center">
              {socials.map((s) => (
                <a
                  key={s.label}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.label}
                  className="min-w-11 min-h-11 flex items-center justify-center"
                >
                  <HugeiconsIcon icon={s.icon} size={22} strokeWidth={2} className="text-base/75" />
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
