"use client";

import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  BoardingPass,
  playPaperSlideSound,
  triggerCloudTransition,
} from "@/components/boarding-pass";
import { motion, useReducedMotion } from "motion/react";
import { easeOut, viewportOnce } from "@/lib/motion";

export default function BoardingPassSection() {
  const [progress, setProgress] = useState(0);
  const [detach, setDetach] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const router = useRouter();

  // Prefetch /world and restore detached state if user previously tore the ticket
  useEffect(() => {
    router.prefetch("/world");
    try {
      const isDetached =
        sessionStorage.getItem("edgar_boarding_pass_detached") === "true" ||
        localStorage.getItem("edgar_boarding_pass_detached") === "true";
      if (isDetached) {
        setProgress(1);
        setDetach(1);
      }
    } catch {
      // Ignore storage errors in private browsing/sandboxed contexts
    }
  }, [router]);

  const cloudTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Trigger detachment and bottom-to-top Clash-of-Clans cloud transition to /world
  const triggerDetachment = () => {
    setDetach(1);
    setProgress(1);

    try {
      sessionStorage.setItem("edgar_boarding_pass_detached", "true");
      localStorage.setItem("edgar_boarding_pass_detached", "true");
    } catch {
      // Ignore storage errors
    }

    if (cloudTimeoutRef.current) clearTimeout(cloudTimeoutRef.current);

    // Let the user see the ticket stub snap off (~180ms), then launch the 2.5s bottom-to-top cloud transition
    cloudTimeoutRef.current = setTimeout(() => {
      triggerCloudTransition({
        onMidpoint: () => {
          router.push("/world");
        },
      });
    }, 180);
  };

  const handleTear = (val: number) => {
    setProgress(val);
    if (val >= 1) {
      triggerDetachment();
    }
  };

  const handleRelease = () => {
    if (detach < 1) {
      setProgress(0);
    }
  };

  const handleKeyboardTear = (delta: number) => {
    const next = Math.max(Math.min(progress + delta, 1), 0);
    setProgress(next);
    if (next >= 1) {
      triggerDetachment();
    }
  };

  const handleReattach = () => {
    if (cloudTimeoutRef.current) clearTimeout(cloudTimeoutRef.current);

    try {
      sessionStorage.removeItem("edgar_boarding_pass_detached");
      localStorage.removeItem("edgar_boarding_pass_detached");
    } catch {
      // Ignore storage errors
    }
    playPaperSlideSound();
    setDetach(0);
    setProgress(0);
  };

  useEffect(() => {
    return () => {
      if (cloudTimeoutRef.current) clearTimeout(cloudTimeoutRef.current);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="boarding-pass"
      aria-label="Boarding Pass Section"
      className="relative flex flex-col items-center justify-center py-10 sm:py-14 px-4 overflow-hidden max-w-304 w-full mx-auto"
    >
      {/* Section Header */}
      <motion.div
        className="text-center max-w-xl mx-auto mb-10"
        initial={reduceMotion ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewportOnce}
        transition={{ duration: 0.6, ease: easeOut }}
      >
        <span className="text-xs uppercase tracking-[0.22em] text-base/75 font-mono font-bold mb-2.5 block">
          Flight Clearance • IT-1030
        </span>
        <h2 className="text-[27px] sm:text-[34px] md:text-[40px] font-bold tracking-tight text-base leading-tight mb-3">
          ready for departure<span className="text-base/30">?</span>
        </h2>
        <p className="text-sm sm:text-base text-base/75 leading-relaxed font-normal max-w-lg mx-auto">
          tear your boarding stub (drag down or press Enter) to take off through the clouds
          into Edgar&apos;s paper world of interactive tools &amp; mini-games.
        </p>
      </motion.div>

      {/* Responsive Ticket Container */}
      <div className="w-full flex flex-col justify-center items-center py-4 overflow-x-visible">
        <div className="w-[672px] h-[336px] origin-center transform scale-[0.56] xs:scale-[0.64] sm:scale-[0.80] md:scale-95 lg:scale-100 transition-transform duration-200">
          <BoardingPass
            progress={progress}
            detach={detach}
            onTear={handleTear}
            onRelease={handleRelease}
            onKeyboardTear={handleKeyboardTear}
            onReattach={handleReattach}
          />
        </div>
      </div>
    </section>
  );
}
