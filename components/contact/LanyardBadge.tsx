"use client";

import React, { useEffect, useState, useCallback } from "react";
import { RotateCw } from "lucide-react";
import ReactBitsLanyard from "./ReactBitsLanyard";

// 5x7 Dot-Matrix Font for Card Badge
const DOT_FONT: Record<string, string[]> = {
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  G: ["01111", "10000", "10000", "10011", "10001", "10001", "01111"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  ".": ["000", "000", "000", "000", "000", "011", "011"],
};

function buildDotMatrixWord(word: string): number[][] {
  const rows = 7;
  const grid: number[][] = Array.from({ length: rows }, () => []);
  const chars = word.split("");

  chars.forEach((ch, idx) => {
    const glyph = DOT_FONT[ch] || DOT_FONT["."];
    for (let r = 0; r < rows; r++) {
      for (const bit of glyph[r]) {
        grid[r].push(bit === "1" ? 1 : 0);
      }
      if (idx < chars.length - 1) {
        grid[r].push(0);
      }
    }
  });

  return grid;
}

const RAGED_MATRIX: number[][] = buildDotMatrixWord("RAGED.");

function loadHtmlImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  alignY = 0.35
) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) * alignY;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawEllipsisText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  if (ctx.measureText(text).width <= maxWidth) {
    ctx.fillText(text, x, y);
    return;
  }
  let truncated = text;
  while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
    truncated = truncated.slice(0, -1);
  }
  ctx.fillText(`${truncated}…`, x, y);
}

function drawDotMatrix(
  ctx: CanvasRenderingContext2D,
  startX: number,
  startY: number,
  dotSize: number,
  gap: number,
  glow = false
) {
  const rows = RAGED_MATRIX.length;
  const cols = RAGED_MATRIX[0].length;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = RAGED_MATRIX[r][c] === 1;
      const cx = startX + c * (dotSize + gap) + dotSize / 2;
      const cy = startY + r * (dotSize + gap) + dotSize / 2;
      ctx.save();
      if (lit && glow) {
        ctx.shadowColor = "rgba(244, 243, 239, 0.75)";
        ctx.shadowBlur = 10;
      }
      ctx.fillStyle = lit ? "#F6F5F0" : "rgba(255,255,255,0.10)";
      ctx.beginPath();
      ctx.arc(cx, cy, dotSize / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

function paintCardBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w * 0.85, h);
  bg.addColorStop(0, "#1f1f25");
  bg.addColorStop(0.42, "#131317");
  bg.addColorStop(1, "#09090c");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle top-left studio radial lift
  const rad = ctx.createRadialGradient(w * 0.2, h * 0.12, 20, w * 0.25, h * 0.2, w * 0.85);
  rad.addColorStop(0, "rgba(255,255,255,0.06)");
  rad.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);
}

async function generateFrontCardTexture(params: {
  fullName: string;
  nickname: string;
  role: string;
  location: string;
}): Promise<string> {
  const W = 1024;
  const H = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  paintCardBackground(ctx, W, H);

  // Top header row (below the real 3D punched slot at y=58..110)
  drawDotMatrix(ctx, 68, 178, 9.5, 5.5, false);

  // Right status: green dot + VERIFIED
  ctx.save();
  ctx.font = '600 28px "IBM Plex Mono", ui-monospace, monospace';
  const statusText = "VERIFIED";
  const textW = ctx.measureText(statusText).width;
  const statusX = W - 68 - textW;
  ctx.fillStyle = "#34D399";
  ctx.shadowColor = "rgba(52,211,153,0.8)";
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(statusX - 24, 212, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.textBaseline = "middle";
  ctx.fillText(statusText, statusX, 213);
  ctx.restore();

  // Center Portrait Frame
  const px = 64;
  const py = 296;
  const pw = W - 128;
  const ph = 810;
  const pr = 42;

  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, pr);
  ctx.clip();

  ctx.fillStyle = "#18181b";
  ctx.fillRect(px, py, pw, ph);

  const portrait = await loadHtmlImage("/edgar-warm.jpg");
  if (portrait) {
    drawCoverImage(ctx, portrait, px, py, pw, ph, 0.35);
  }

  // Bottom vignette over photo
  const vig = ctx.createLinearGradient(0, py + ph - 240, 0, py + ph);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(0.6, "rgba(0,0,0,0.45)");
  vig.addColorStop(1, "rgba(0,0,0,0.85)");
  ctx.fillStyle = vig;
  ctx.fillRect(px, py + ph - 240, pw, 240);

  // FRONT // 01 pill
  ctx.save();
  roundRectPath(ctx, px + 28, py + ph - 78, 198, 48, 14);
  ctx.fillStyle = "rgba(0,0,0,0.58)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '600 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.textBaseline = "middle";
  ctx.fillText("FRONT // 01", px + 50, py + ph - 53);
  ctx.restore();

  ctx.restore();

  // Crisp dark-glass border around portrait window
  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, pr);
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Bottom Identity Details
  const badgeW = 166;
  const badgeH = 62;
  const badgeX = W - 64 - badgeW;
  const badgeY = H - 144;
  const maxTextW = badgeX - 68 - 28;

  ctx.save();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 54px -apple-system, BlinkMacSystemFont, "Poppins", sans-serif';
  ctx.textBaseline = "top";
  drawEllipsisText(ctx, params.fullName, 68, 1148, maxTextW);

  ctx.fillStyle = "rgba(255,255,255,0.68)";
  ctx.font = '500 31px -apple-system, BlinkMacSystemFont, "Poppins", sans-serif';
  drawEllipsisText(ctx, params.role, 68, 1222, maxTextW);

  ctx.fillStyle = "rgba(255,255,255,0.44)";
  ctx.font = '500 22px "IBM Plex Mono", ui-monospace, monospace';
  drawEllipsisText(ctx, params.location.toUpperCase(), 68, 1280, maxTextW);
  ctx.restore();

  // Nickname Pill Badge
  ctx.save();
  roundRectPath(ctx, badgeX, badgeY, badgeW, badgeH, 18);
  ctx.fillStyle = "rgba(255,255,255,0.09)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = '700 29px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(params.nickname, badgeX + badgeW / 2, badgeY + badgeH / 2 + 1);
  ctx.restore();

  return canvas.toDataURL("image/png");
}

async function generateBackCardTexture(backPhotoMode: "red" | "beach"): Promise<string> {
  const W = 1024;
  const H = 1440;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  paintCardBackground(ctx, W, H);

  // Top Dot-Matrix Banner (below real 3D slot hole)
  const bx = 64;
  const by = 166;
  const bw = W - 128;
  const bh = 148;

  ctx.save();
  roundRectPath(ctx, bx, by, bw, bh, 32);
  ctx.fillStyle = "rgba(0,0,0,0.52)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.12)";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  const cols = RAGED_MATRIX[0].length;
  const rows = RAGED_MATRIX.length;
  const dotSize = 12;
  const gap = 7;
  const matrixW = cols * dotSize + (cols - 1) * gap;
  const matrixH = rows * dotSize + (rows - 1) * gap;
  drawDotMatrix(ctx, (W - matrixW) / 2, by + (bh - matrixH) / 2, dotSize, gap, true);

  // Center Back Portrait Window
  const px = 64;
  const py = 350;
  const pw = W - 128;
  const ph = 850;
  const pr = 42;

  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, pr);
  ctx.clip();

  ctx.fillStyle = "#18181b";
  ctx.fillRect(px, py, pw, ph);

  const backImg = await loadHtmlImage(
    backPhotoMode === "red" ? "/edgar-red.jpg" : "/edgar-beach-zoom.jpg"
  );
  if (backImg) {
    drawCoverImage(ctx, backImg, px, py, pw, ph, 0.12);
  }

  const vig = ctx.createLinearGradient(0, py + ph - 220, 0, py + ph);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.85)");
  ctx.fillStyle = vig;
  ctx.fillRect(px, py + ph - 220, pw, 220);

  // BACK // 02 pill
  ctx.save();
  roundRectPath(ctx, px + 28, py + ph - 78, 184, 48, 14);
  ctx.fillStyle = "rgba(0,0,0,0.58)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.font = '600 22px "IBM Plex Mono", ui-monospace, monospace';
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  ctx.textBaseline = "middle";
  ctx.fillText("BACK // 02", px + 48, py + ph - 53);
  ctx.restore();

  ctx.restore();

  ctx.save();
  roundRectPath(ctx, px, py, pw, ph, pr);
  ctx.strokeStyle = "rgba(255,255,255,0.14)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Dashed divider
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2.5;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.moveTo(64, 1244);
  ctx.lineTo(W - 64, 1244);
  ctx.stroke();
  ctx.restore();

  // Barcode + ID number
  const bars = [2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 1, 2, 1, 3, 2, 1, 2, 1, 3];
  let bxCursor = 68;
  ctx.fillStyle = "rgba(255,255,255,0.88)";
  for (const b of bars) {
    const bwBar = b * 5.2;
    ctx.fillRect(bxCursor, 1278, bwBar, 74);
    bxCursor += bwBar + 7;
  }

  ctx.save();
  ctx.fillStyle = "rgba(255,255,255,0.62)";
  ctx.font = '600 28px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillText("ID-RGD-2026", W - 68, 1316);
  ctx.restore();

  return canvas.toDataURL("image/png");
}

function generateStrapTexture(nickname: string): string {
  // Horizontal strip (rotated 90 deg clockwise by ReactBitsLanyard onto vertical woven strap)
  const W = 768;
  const H = 192;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  ctx.fillStyle = "#111114";
  ctx.fillRect(0, 0, W, H);

  // Subtle woven ribs across the strap
  ctx.fillStyle = "rgba(255,255,255,0.04)";
  for (let x = 0; x < W; x += 6) {
    ctx.fillRect(x, 0, 2, H);
  }

  // Dual running stitch edges
  ctx.fillStyle = "rgba(255,255,255,0.20)";
  for (let x = 0; x < W; x += 18) {
    ctx.fillRect(x, 16, 10, 3);
    ctx.fillRect(x, H - 19, 10, 3);
  }

  // Subtle dot-matrix track leading into typography
  ctx.fillStyle = "rgba(228,228,231,0.28)";
  for (let x = 24; x < W; x += 28) {
    if (x > 165 && x < W - 165) continue;
    ctx.beginPath();
    ctx.arc(x, H / 2, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Printed typography along the woven nylon band
  ctx.save();
  ctx.fillStyle = "#FAF9F5";
  ctx.font = '700 50px "IBM Plex Mono", ui-monospace, monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(`✦  ${nickname}  ✦`, W / 2, H / 2 + 2);
  ctx.restore();

  return canvas.toDataURL("image/png");
}

interface LanyardBadgeProps {
  fullName?: string;
  nickname?: string;
  role?: string;
  location?: string;
}

export default function LanyardBadge({
  fullName = "Christopher Edgar",
  nickname = "RAGED.",
  role = "Informatics Student & Builder",
  location = "Kebon Jeruk, West Jakarta, Indonesia",
}: LanyardBadgeProps) {
  const [isMobile, setIsMobile] = useState(false);
  const [isFlipped, setIsFlipped] = useState(false);
  const [flipSignal, setFlipSignal] = useState(0);
  const [backPhotoMode, setBackPhotoMode] = useState<"red" | "beach">("red");

  const [frontTex, setFrontTex] = useState<string | undefined>(undefined);
  const [backTex, setBackTex] = useState<string | undefined>(undefined);
  const [strapTex, setStrapTex] = useState<string | undefined>(undefined);

  useEffect(() => {
    const update = () => setIsMobile(window.innerWidth < 1024);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  // Build crisp front card & woven strap textures
  useEffect(() => {
    let active = true;
    setStrapTex(generateStrapTexture(nickname));
    generateFrontCardTexture({ fullName, nickname, role, location }).then((url) => {
      if (active && url) setFrontTex(url);
    });
    return () => {
      active = false;
    };
  }, [fullName, nickname, role, location]);

  // Build back card texture whenever backPhotoMode switches
  useEffect(() => {
    let active = true;
    generateBackCardTexture(backPhotoMode).then((url) => {
      if (active && url) setBackTex(url);
    });
    return () => {
      active = false;
    };
  }, [backPhotoMode]);

  const handleFlipButton = useCallback(() => {
    setFlipSignal((s) => s + 1);
  }, []);

  return (
    <div className="w-full select-none flex flex-col items-center">
      {/* 3D React Bits WebGL Physical Lanyard Canvas
          - Mobile: full viewport width (w-screen) so swinging left/right never clips
          - Desktop (lg+): full-section overlay at z-30 with raycast click pass-through,
            allowing the 3D card to swing freely OVER the hero text & cards with zero clipping! */}
      <div className="relative w-screen -mx-6 sm:-mx-10 md:-mx-12 h-[460px] sm:h-[500px] lg:w-auto lg:mx-0 lg:absolute lg:-top-32 lg:-inset-x-16 lg:h-[680px] lg:z-30 pointer-events-none">
        {/* Subtle top background slit accent on mobile where the 3D strap emerges */}
        <div
          aria-hidden="true"
          className="lg:hidden pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center"
        >
          <div className="w-11 h-[2px] rounded-full bg-base/45" />
          <div className="w-10 h-2.5 bg-gradient-to-b from-black/25 to-transparent blur-[1px]" />
        </div>

        <ReactBitsLanyard
          frontImage={frontTex}
          backImage={backTex}
          strapImage={strapTex}
          cardColor="#141418"
          strapColor="#111114"
          orientation="portrait"
          finish="glossy"
          metal="silver"
          cornerRadius={0.28}
          size={isMobile ? 0.62 : 0.51}
          anchor={isMobile ? "center" : 0.785}
          strapLength={isMobile ? 0.34 : 0.43}
          strapWidth={0.7}
          gravity={1}
          damping={0.45}
          elasticity={0.5}
          breeze={0.35}
          interactive={true}
          intro={true}
          passthrough={true}
          flipSignal={flipSignal}
          onFlipChange={setIsFlipped}
          className="drop-shadow-[0_22px_26px_rgba(0,0,0,0.22)] dark:drop-shadow-[0_26px_32px_rgba(0,0,0,0.55)]"
        />
      </div>

      {/* Desktop layout spacer so the right-column controls sit neatly below the floating 3D card */}
      <div className="hidden lg:block h-[475px] w-full pointer-events-none" aria-hidden="true" />

      {/* Interactive Controls Bar Below Lanyard: Flip Front/Back + Choose Back Photo */}
      <div className="relative z-20 -mt-4 lg:mt-0 pt-1 flex flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={handleFlipButton}
          className="inline-flex items-center gap-2 text-xs font-mono font-semibold text-base/80 hover:text-base bg-surface-muted hover:bg-base/10 border border-base/15 px-4 py-2 rounded-full transition-all cursor-pointer shadow-xs"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>{isFlipped ? "flip to front" : "flip card (back)"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setBackPhotoMode((prev) => (prev === "red" ? "beach" : "red"));
            if (!isFlipped) handleFlipButton();
          }}
          className="inline-flex items-center gap-2 text-xs font-mono text-base/70 hover:text-base bg-surface-muted/70 hover:bg-surface-muted border border-base/10 px-3.5 py-2 rounded-full transition-all cursor-pointer"
          title="Switch back side photo"
        >
          <span>back photo: {backPhotoMode === "red" ? "red id" : "beach"}</span>
        </button>
      </div>
    </div>
  );
}
