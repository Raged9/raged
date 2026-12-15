"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  SlidersHorizontal,
  X,
  ArrowLeft,
  ArrowRight,
  Compass,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import { HANGLINE_ITEMS, HanglineItem } from "@/data/hangline-items";
import { api } from "@/lib/api-client";
import HanglineThreeCanvas from "./HanglineThreeCanvas";

interface HanglineGalleryProps {
  externalOpenSignal?: number;
}

type HanglineCategory = "all" | "milestone" | "certificate" | "competition" | "event";

const CATEGORY_TABS: { id: HanglineCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "milestone", label: "Milestones" },
  { id: "certificate", label: "Certificates" },
  { id: "competition", label: "Competitions" },
  { id: "event", label: "Events" },
];

export default function HanglineGallery({
  externalOpenSignal = 0,
}: HanglineGalleryProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const reduceMotion = Boolean(useReducedMotion());

  const [items, setItems] = useState<HanglineItem[]>(HANGLINE_ITEMS);

  useEffect(() => {
    api
      .getHanglineItems()
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setItems(data);
        }
      })
      .catch(() => {});
  }, []);

  const [activeCategory, setActiveCategory] = useState<HanglineCategory>("all");

  const filteredItems =
    activeCategory === "all"
      ? items
      : items.filter((item) => item.category === activeCategory);

  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const [showSettings, setShowSettings] = useState(false);
  const [viewport, setViewport] = useState<"mobile" | "tablet" | "desktop">("desktop");
  const [breezeSignal, setBreezeSignal] = useState(0);

  // Smooth clothesline position refs shared directly with 60fps Three.js loop
  const targetPosRef = useRef(0);
  const currentPosRef = useRef(0);
  const dragMovedRef = useRef(0);

  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    startY: 0,
    startTarget: 0,
  });

  const setClampedTarget = useCallback(
    (nextVal: number, snap = false) => {
      const maxIdx = Math.max(0, filteredItems.length - 1);
      const clamped = Math.max(0, Math.min(maxIdx, nextVal));
      targetPosRef.current = snap ? Math.round(clamped) : clamped;
    },
    [filteredItems.length]
  );

  // Clamp indices whenever category filter changes
  useEffect(() => {
    const maxIdx = Math.max(0, filteredItems.length - 1);
    if (targetPosRef.current > maxIdx) {
      targetPosRef.current = maxIdx;
      currentPosRef.current = maxIdx;
      setActiveIndex(maxIdx);
    }
    if (selectedIndex !== null && selectedIndex > maxIdx) {
      setSelectedIndex(null);
    }
  }, [filteredItems.length, selectedIndex]);

  // External scroll jump trigger (from "hangline archive ↓" CTA button in /portfolio)
  useEffect(() => {
    if (externalOpenSignal > 0 && containerRef.current) {
      containerRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      if (!reduceMotion) {
        setBreezeSignal((n) => n + 1);
      }
    }
  }, [externalOpenSignal, reduceMotion]);

  // Viewport detection
  useEffect(() => {
    const updateViewport = () => {
      if (window.innerWidth < 640) setViewport("mobile");
      else if (window.innerWidth < 1024) setViewport("tablet");
      else setViewport("desktop");
    };
    updateViewport();
    window.addEventListener("resize", updateViewport);
    return () => window.removeEventListener("resize", updateViewport);
  }, []);

  // Trigger initial rippling breeze wave when Hangline first enters viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el || reduceMotion) return;
    let triggered = false;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !triggered) {
          triggered = true;
          setBreezeSignal((n) => n + 1);
          obs.disconnect();
        }
      },
      { threshold: 0.18 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reduceMotion]);

  // Pointer drag navigation across the 3D stage (disabled while inspecting expanded print)
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragMovedRef.current = 0;
    if (selectedIndex !== null) return;
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      startY: e.clientY,
      startTarget: targetPosRef.current,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStateRef.current.isDown || selectedIndex !== null) {
      return;
    }
    const dx = e.clientX - dragStateRef.current.startX;
    const dy = e.clientY - dragStateRef.current.startY;
    dragMovedRef.current = Math.hypot(dx, dy);

    const sensitivity = viewport === "mobile" ? 115 : 155;
    const deltaIndex = (-dx * 0.95 + dy * 0.35) / sensitivity;
    setClampedTarget(dragStateRef.current.startTarget + deltaIndex, false);
  };

  const handlePointerUp = () => {
    if (!dragStateRef.current.isDown) return;
    dragStateRef.current.isDown = false;
    setClampedTarget(targetPosRef.current, true);
  };

  // Dedicated wheel handler with 1.2s Intentional Boundary Escape Delay
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    let wheelSnapTimeout: ReturnType<typeof setTimeout> | null = null;
    let boundaryHit: { dir: "start" | "end"; timestamp: number } | null = null;
    let boundaryResetTimer: ReturnType<typeof setTimeout> | null = null;

    const onWheel = (e: WheelEvent) => {
      if (selectedIndex !== null || showSettings) return;

      const rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(rawDelta) < 1) return;

      const maxIdx = Math.max(0, filteredItems.length - 1);
      if (maxIdx === 0) return;

      const atStart = targetPosRef.current <= 0.02 && rawDelta < 0;
      const atEnd = targetPosRef.current >= maxIdx - 0.02 && rawDelta > 0;

      if (
        (boundaryHit?.dir === "start" && rawDelta > 0) ||
        (boundaryHit?.dir === "end" && rawDelta < 0)
      ) {
        boundaryHit = null;
      }

      if (boundaryResetTimer) clearTimeout(boundaryResetTimer);
      boundaryResetTimer = setTimeout(() => {
        boundaryHit = null;
      }, 450);

      if (atStart || atEnd) {
        const currentDir = atStart ? "start" : "end";
        const now = performance.now();
        if (!boundaryHit || boundaryHit.dir !== currentDir) {
          boundaryHit = { dir: currentDir, timestamp: now };
          e.preventDefault();
          return;
        }
        if (now - boundaryHit.timestamp < 1200) {
          e.preventDefault();
          return;
        }
        return; // release gracefully to page scroll after 1.2s hold
      }

      e.preventDefault();
      boundaryHit = null;

      const nextTarget = Math.max(
        0,
        Math.min(maxIdx, targetPosRef.current + rawDelta * 0.0032)
      );
      targetPosRef.current = nextTarget;

      if (wheelSnapTimeout) clearTimeout(wheelSnapTimeout);
      wheelSnapTimeout = setTimeout(() => {
        setClampedTarget(targetPosRef.current, true);
      }, 170);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      el.removeEventListener("wheel", onWheel);
      if (wheelSnapTimeout) clearTimeout(wheelSnapTimeout);
      if (boundaryResetTimer) clearTimeout(boundaryResetTimer);
    };
  }, [
    filteredItems.length,
    selectedIndex,
    showSettings,
    setClampedTarget,
  ]);

  // Keyboard navigation (Left / Right / Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (selectedIndex !== null) setSelectedIndex(null);
        else if (showSettings) setShowSettings(false);
        return;
      }

      if (selectedIndex !== null) {
        if (e.key === "ArrowRight" && selectedIndex < filteredItems.length - 1) {
          const next = selectedIndex + 1;
          setSelectedIndex(next);
          setClampedTarget(next, true);
        } else if (e.key === "ArrowLeft" && selectedIndex > 0) {
          const prev = selectedIndex - 1;
          setSelectedIndex(prev);
          setClampedTarget(prev, true);
        }
        return;
      }

      if (e.key === "ArrowRight") {
        setClampedTarget(Math.round(targetPosRef.current) + 1, true);
      } else if (e.key === "ArrowLeft") {
        setClampedTarget(Math.round(targetPosRef.current) - 1, true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    selectedIndex,
    showSettings,
    filteredItems.length,
    setClampedTarget,
  ]);

  const handleSelect3DIndex = useCallback(
    (idx: number) => {
      if (!filteredItems[idx]) return;
      setShowSettings(false);
      setClampedTarget(idx, true);
      setSelectedIndex(idx);
    },
    [filteredItems, setClampedTarget]
  );

  const handleCloseSelected = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  const selectedItem =
    selectedIndex !== null ? filteredItems[selectedIndex] || null : null;

  const activePreviewItem =
    selectedItem ||
    (hoveredIndex !== null ? filteredItems[hoveredIndex] : filteredItems[activeIndex]) ||
    filteredItems[0];

  const displayIndex = String((selectedIndex ?? activeIndex) + 1).padStart(2, "0");
  const displayTotal = String(Math.max(1, filteredItems.length)).padStart(2, "0");
  const progressRatio =
    filteredItems.length > 1
      ? Math.max(0, Math.min(1, activeIndex / (filteredItems.length - 1)))
      : 1;

  const getCategoryCount = (cat: HanglineCategory) =>
    cat === "all" ? items.length : items.filter((it) => it.category === cat).length;

  return (
    <section
      id="hangline"
      ref={containerRef}
      className="relative pt-8 border-t border-base/10 scroll-mt-24 space-y-4"
    >
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h2 className="text-3xl sm:text-4xl font-bold text-fg tracking-tight font-sans">
            certificates, events &amp; milestones.
          </h2>
        </div>

        <p className="text-xs sm:text-sm text-fg/55 flex items-center gap-2">
          <Compass className="w-3.5 h-3.5 text-fg/60 shrink-0" />
          <span>
            Scroll atau drag untuk menjelajah, klik print untuk melihat detailnya.
          </span>
        </p>
      </div>

      {/* =================================================================
          FULL-BLEED BORDERLESS 3D HANGLINE CANVAS (1:1 Framer Hangline Colors!)
         ================================================================= */}
      <div
        ref={stageRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative z-20 w-screen ml-[calc(50%-50vw)] h-[84vh] min-h-[640px] max-h-[880px] rounded-none border-0 shadow-none bg-white dark:bg-[#111113] overflow-hidden select-none transition-colors duration-300 ${
          selectedIndex !== null ? "cursor-default" : "cursor-grab active:cursor-grabbing"
        }`}
      >
        {/* LIVE 3D THREE.JS CANVAS (peg release -> print flies flat to the right half!) */}
        <HanglineThreeCanvas
          items={filteredItems}
          targetPosRef={targetPosRef}
          currentPosRef={currentPosRef}
          selectedIndex={selectedIndex}
          reducedMotion={reduceMotion}
          breezeSignal={breezeSignal}
          viewport={viewport}
          onHoverChange={setHoveredIndex}
          onActiveIndexChange={setActiveIndex}
          onSelectIndex={handleSelect3DIndex}
          onCloseSelected={handleCloseSelected}
          dragMovedRef={dragMovedRef}
        />

        {/* TOP BAR: Clean Top-Right Index Counter only */}
        <div className="relative z-30 flex items-center justify-end px-5 sm:px-10 md:px-14 pt-5 sm:pt-7 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2 shrink-0">
            <div className="px-4 py-2 rounded-full bg-white border border-[#EAEAEA] text-[#14130E] shadow-[0_4px_16px_rgba(0,0,0,0.06)] dark:bg-white/10 dark:border-white/15 dark:text-white backdrop-blur-md text-[11px] sm:text-xs font-mono tracking-widest font-medium">
              {activePreviewItem
                ? `${activePreviewItem.number} — ${displayTotal}`
                : `01 — ${displayTotal}`}
            </div>
          </div>
        </div>

        {/* LEFT EDITORIAL COLUMN (PERSISTENT — switches smoothly to Framer Close / VIEW PRINT → when clicked!) */}
        <div className="absolute top-16 sm:top-[16%] left-5 sm:left-10 md:left-14 lg:left-16 z-20 max-w-[calc(100%-2.5rem)] sm:max-w-[300px] md:max-w-[350px] pointer-events-none">
          <h3
            className="text-5xl sm:text-7xl md:text-[88px] uppercase tracking-[-0.02em] text-[#14130E] dark:text-[#F4F2EE] leading-[0.84] select-none"
            style={{
              fontFamily: 'var(--font-anton), Impact, "Arial Black", sans-serif',
              fontWeight: 400,
            }}
          >
            HANGLINE
          </h3>

          <div className="w-10 h-px bg-[#E4E4E4] dark:bg-white/15 my-3.5 sm:my-6" />

          <AnimatePresence mode="wait">
            {selectedItem ? (
              /* EXPANDED DETAIL VIEW (Left column exact 1:1 match with hangline.framer.website!) */
              <motion.div
                key={`selected-${selectedItem.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="space-y-2 sm:space-y-2.5"
              >
                <h4 className="text-xl sm:text-[26px] font-semibold text-[#14130E] dark:text-[#F4F2EE] tracking-[-0.015em] font-sans leading-[1.14]">
                  {selectedItem.title}
                </h4>

                <p className="text-[10.5px] sm:text-xs font-mono uppercase tracking-[0.08em] text-[#969696] dark:text-white/55 leading-relaxed">
                  {selectedItem.subtitle}
                </p>

                {selectedItem.specs && (
                  <p className="hidden sm:block text-[10.5px] sm:text-[11.5px] font-mono uppercase tracking-[0.06em] text-[#969696] dark:text-white/45 leading-relaxed">
                    {selectedItem.specs}
                  </p>
                )}

                <p className="text-xs sm:text-[13.5px] text-[#969696] dark:text-white/60 leading-relaxed line-clamp-2 sm:line-clamp-4">
                  {selectedItem.description}
                </p>

                {/* Framer Action Pill: [ CLOSE → ] */}
                <div className="pt-3 sm:pt-4 flex flex-wrap items-center gap-2.5 pointer-events-auto">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedIndex(null);
                    }}
                    className="px-5 py-2 sm:py-2.5 rounded-full bg-[#14130E] text-white hover:bg-[#2A2924] dark:bg-white dark:text-[#14130E] dark:hover:opacity-90 font-mono text-[11px] sm:text-xs uppercase tracking-[0.08em] font-medium inline-flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <span>CLOSE</span>
                    <span>→</span>
                  </button>

                  {selectedItem.credentialUrl && (
                    <a
                      href={selectedItem.credentialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      title="Verify external credential"
                      className="p-2 rounded-full border border-[#E4E4E4] text-[#14130E]/70 hover:text-[#14130E] hover:bg-[#F5F5F4] dark:border-white/20 dark:text-white/70 dark:hover:text-white transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </motion.div>
            ) : activePreviewItem ? (
              /* BROWSING VIEW (Reactive hovered/active print preview on left) */
              <motion.div
                key={`browse-${activePreviewItem.id}`}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.14 }}
                className="space-y-2 sm:space-y-2.5"
              >
                <div className="space-y-0.5">
                  <h4 className="text-lg sm:text-2xl font-bold text-[#14130E] dark:text-[#F4F2EE] tracking-tight font-sans leading-tight">
                    {activePreviewItem.title}
                  </h4>
                  <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.14em] text-[#969696] dark:text-white/50">
                    {activePreviewItem.subtitle}
                  </p>
                </div>

                <p className="text-xs sm:text-[13px] text-[#969696] dark:text-white/60 leading-relaxed line-clamp-3 sm:line-clamp-4 max-w-[240px] sm:max-w-[295px]">
                  {activePreviewItem.description}
                </p>

                <div className="pt-1 flex items-center gap-2 pointer-events-auto">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setClampedTarget(Math.round(targetPosRef.current) - 1, true);
                    }}
                    disabled={activeIndex <= 0}
                    aria-label="Previous print"
                    className="w-8 h-8 rounded-full bg-white border border-[#E4E4E4] flex items-center justify-center text-[#14130E] hover:bg-[#F5F5F4] dark:bg-white/10 dark:border-white/15 dark:text-white disabled:opacity-30 cursor-pointer shadow-sm transition"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setClampedTarget(Math.round(targetPosRef.current) + 1, true);
                    }}
                    disabled={activeIndex >= filteredItems.length - 1}
                    aria-label="Next print"
                    className="w-8 h-8 rounded-full bg-white border border-[#E4E4E4] flex items-center justify-center text-[#14130E] hover:bg-[#F5F5F4] dark:bg-white/10 dark:border-white/15 dark:text-white disabled:opacity-30 cursor-pointer shadow-sm transition"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <span className="hidden sm:inline text-[9.5px] font-mono uppercase tracking-[0.16em] text-[#969696] dark:text-white/45 ml-1">
                    SCROLL OR DRAG
                  </span>
                </div>
              </motion.div>
            ) : (
              <p className="text-xs sm:text-sm text-[#969696] dark:text-white/60">
                No prints in this category.
              </p>
            )}
          </AnimatePresence>
        </div>

        {/* BOTTOM BAR: Frosted SETTINGS (Filter) pill + LINE PROGRESS (hidden in expanded view, matching Framer!) */}
        <AnimatePresence>
          {selectedIndex === null && (
            <motion.div
              key="bottom-controls"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="absolute bottom-5 sm:bottom-8 inset-x-5 sm:inset-x-10 md:inset-x-14 z-30 flex items-center justify-between gap-4 pointer-events-none"
            >
              <div className="flex items-center gap-3 pointer-events-auto">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowSettings((prev) => !prev);
                  }}
                  className="px-4 py-2 rounded-full bg-[#ECEAE4]/90 hover:bg-[#E3E0D8] text-[#14130E] border border-[#E0DDD5] dark:bg-white/15 dark:hover:bg-white/20 dark:border-white/15 dark:text-white backdrop-blur-md text-[11px] font-mono uppercase tracking-widest inline-flex items-center gap-2.5 transition cursor-pointer shadow-sm"
                >
                  <span className="size-6 rounded-full bg-[#14130E] text-white dark:bg-white dark:text-[#14130E] flex items-center justify-center -ml-1.5">
                    {showSettings ? (
                      <X className="w-3 h-3" />
                    ) : (
                      <SlidersHorizontal className="w-3 h-3" />
                    )}
                  </span>
                  <span>SETTINGS</span>
                  {activeCategory !== "all" && (
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                  )}
                </button>
              </div>

              {filteredItems.length > 1 && (
                <div className="hidden sm:flex items-center gap-3 bg-[#F0EFE9] dark:bg-white/10 backdrop-blur-md px-4 py-2 rounded-full border border-[#E6E4DC] dark:border-white/10 pointer-events-auto">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-[#8A8882] dark:text-white/55">
                    LINE PROGRESS
                  </span>
                  <div className="w-28 md:w-36 h-1.5 rounded-full bg-black/10 dark:bg-white/15 overflow-hidden">
                    <div
                      className="h-full bg-[#14130E] dark:bg-white rounded-full transition-all duration-150"
                      style={{ width: `${Math.round(progressRatio * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-[#14130E] dark:text-white/85">
                    {displayIndex}/{displayTotal}
                  </span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* FROSTED GLASS SETTINGS POPOVER (FILTER ONLY) */}
        <AnimatePresence>
          {showSettings && selectedIndex === null && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.97 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute bottom-16 sm:bottom-20 left-4 sm:left-8 z-40 w-[calc(100%-2rem)] max-w-[290px] rounded-3xl bg-white/85 dark:bg-[#191A1E]/90 backdrop-blur-xl border border-base/15 p-4 shadow-2xl space-y-3 pointer-events-auto"
            >
              <div className="flex items-center justify-between px-1">
                <span className="text-sm font-semibold text-fg tracking-tight">
                  Archive Filter
                </span>
                <button
                  type="button"
                  onClick={() => setShowSettings(false)}
                  aria-label="Close filter settings"
                  className="size-7 rounded-full bg-base/5 hover:bg-base/10 flex items-center justify-center text-fg/70 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="rounded-2xl bg-base/5 p-3 space-y-2.5">
                <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-fg/50">
                  <span>CATEGORY</span>
                  <span>{String(filteredItems.length).padStart(2, "0")}</span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CATEGORY_TABS.map((tab) => {
                    const count = getCategoryCount(tab.id);
                    const isActive = activeCategory === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setActiveCategory(tab.id);
                          setClampedTarget(0, true);
                        }}
                        className={`px-3 py-1.5 rounded-full text-[10.5px] font-mono uppercase tracking-wider cursor-pointer transition inline-flex items-center gap-1.5 ${
                          isActive
                            ? "bg-base text-bg font-semibold shadow-sm"
                            : "bg-base/10 hover:bg-base/15 text-fg/75"
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span className={isActive ? "opacity-75" : "opacity-50"}>
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {activeCategory !== "all" && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory("all");
                    setClampedTarget(0, true);
                  }}
                  className="w-full py-2 rounded-full bg-base/10 hover:bg-base/15 text-fg text-[10.5px] font-mono uppercase tracking-widest inline-flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>RESET FILTER</span>
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
