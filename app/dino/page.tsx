"use client";

import React, { useRef, useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { ArrowLeft, Compass, RotateCcw, Volume2, VolumeX } from "lucide-react";

export default function DinoGamePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<"idle" | "playing" | "gameover">("idle");
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const gameStateRef = useRef<"idle" | "playing" | "gameover">("idle");
  const scoreRef = useRef(0);
  const highScoreRef = useRef(0);
  const soundEnabledRef = useRef(true);

  gameStateRef.current = gameState;
  scoreRef.current = score;
  highScoreRef.current = highScore;
  soundEnabledRef.current = soundEnabled;

  // Sound generator using Web Audio API
  const playBeep = useCallback((freq: number, type: OscillatorType = "square", duration = 0.08) => {
    if (!soundEnabledRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {}
  }, []);

  // Load high score from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("chrome_dino_high_score");
    if (saved) {
      const val = parseInt(saved, 10);
      if (!isNaN(val)) {
        setHighScore(val);
        highScoreRef.current = val;
      }
    }
  }, []);

  // Main game engine
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;
    let lastTime = performance.now();

    // Virtual game canvas resolution
    const VW = 800;
    const VH = 280;
    const GROUND_Y = 220;

    // Dino state (slim authentic proportions + ducking support)
    const STAND_W = 40;
    const STAND_H = 44;
    const DUCK_W = 54;
    const DUCK_H = 28;
    const dino = {
      x: 60,
      y: GROUND_Y - STAND_H,
      w: STAND_W,
      h: STAND_H,
      vy: 0,
      gravity: 0.85,
      jumpForce: -13.4,
      isGrounded: true,
      isDucking: false,
      legFrame: 0,
      legTimer: 0,
    };

    // Obstacles & decor
    interface Obstacle {
      x: number;
      y: number;
      w: number;
      h: number;
      type: "cactus_single" | "cactus_double" | "cactus_triple" | "paper_plane";
      speedMult?: number;
      bobPhase?: number;
      baseY?: number;
    }

    interface Cloud {
      x: number;
      y: number;
      speed: number;
      variant: number;
      scale: number;
    }

    interface GroundBump {
      x: number;
      w: number;
      h: number; // positive = small mound above horizon, negative = tiny dip
      flatTop: number;
    }

    interface GroundSpeck {
      x: number;
      dy: number;
      w: number;
      h: number;
      alpha: number;
    }

    const TERRAIN_LEN = 1800;
    const HORIZON_Y = GROUND_Y - 10; // Horizon sits slightly above feet, just like real Chrome Dino!
    const groundBumps: GroundBump[] = [];
    {
      let bx = 220;
      while (bx < TERRAIN_LEN - 180) {
        const isDip = Math.random() < 0.3;
        const w = isDip ? 14 : Math.random() < 0.5 ? 20 : 28;
        const h = isDip ? -2 : Math.random() < 0.6 ? 2 : 4; // subtle 1–2 pixel step!
        groundBumps.push({
          x: Math.round(bx / 2) * 2,
          w,
          h,
          flatTop: 0.4,
        });
        bx += 380 + Math.random() * 220; // Rare & natural!
      }
    }

    const groundSpecks: GroundSpeck[] = [];
    for (let i = 0; i < 64; i++) {
      const widths = [2, 2, 4, 4, 6, 8];
      groundSpecks.push({
        x: Math.round((Math.random() * TERRAIN_LEN) / 2) * 2,
        dy: 4 + Math.floor(Math.random() * 6) * 2.5,
        w: widths[Math.floor(Math.random() * widths.length)],
        h: 2,
        alpha: 0.45 + Math.random() * 0.45,
      });
    }

    let obstacles: Obstacle[] = [];
    const clouds: Cloud[] = [
      { x: 120, y: 46, speed: 0.36, variant: 0, scale: 1.0 },
      { x: 310, y: 26, speed: 0.26, variant: 2, scale: 0.85 },
      { x: 495, y: 58, speed: 0.44, variant: 1, scale: 1.05 },
      { x: 665, y: 34, speed: 0.3, variant: 3, scale: 0.9 },
      { x: 820, y: 66, speed: 0.4, variant: 0, scale: 0.78 },
    ];

    let speed = 5.5;
    let nextObstacleDistance = 320;
    let groundOffset = 0;
    let scoreFloat = 0;

    const resetGame = () => {
      dino.w = STAND_W;
      dino.h = STAND_H;
      dino.y = GROUND_Y - STAND_H;
      dino.vy = 0;
      dino.isGrounded = true;
      dino.isDucking = false;
      dino.legFrame = 0;
      obstacles = [];
      speed = 5.5;
      nextObstacleDistance = 300;
      scoreFloat = 0;
      setScore(0);
      scoreRef.current = 0;
    };

    const jump = () => {
      if (gameStateRef.current === "idle" || gameStateRef.current === "gameover") {
        resetGame();
        setGameState("playing");
        gameStateRef.current = "playing";
        playBeep(450, "square", 0.08);
        return;
      }

      if (dino.isGrounded && gameStateRef.current === "playing") {
        dino.isDucking = false;
        dino.w = STAND_W;
        dino.h = STAND_H;
        dino.vy = dino.jumpForce;
        dino.isGrounded = false;
        playBeep(520, "square", 0.09);
      }
    };

    // Keyboard controls (Jump: Space / ArrowUp / W, Duck & Fast-Fall: ArrowDown / S)
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.code === "ArrowUp" || e.code === "KeyW") {
        e.preventDefault();
        jump();
      } else if (e.code === "ArrowDown" || e.code === "KeyS") {
        e.preventDefault();
        if (gameStateRef.current === "playing") {
          dino.isDucking = true;
          if (!dino.isGrounded && dino.vy < 9) {
            dino.vy = 9; // Snappy fast-fall mid-air!
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "ArrowDown" || e.code === "KeyS") {
        dino.isDucking = false;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    // Responsive Canvas Resize
    const resizeCanvas = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    // Exact Slim Google Chrome T-Rex Pixel-Art Sprite (20x22 matching reference!)
    const DINO_UPPER = [
      "...........########.",
      "..........##########",
      "..........##.#######",
      "..........##########",
      "..........##########",
      "..........##########",
      "..........#####.....",
      "..........########..",
      ".........#####......",
      "#.......######......",
      "#......#########....",
      "##....########.#....",
      "###..#########......",
      "##############......",
      "##############......",
      ".############.......",
      "..##########........",
      "...########.........",
    ];
    const DINO_UPPER_DEAD = [
      "...........########.",
      "..........##########",
      "..........#...######",
      "..........#.#.######",
      "..........#...######",
      "..........##########",
      "..........#####.....",
      "..........########..",
      ".........#####......",
      "#.......######......",
      "#......#########....",
      "##....########.#....",
      "###..#########......",
      "##############......",
      "##############......",
      ".############.......",
      "..##########........",
      "...########.........",
    ];
    const DINO_LEGS_IDLE = [
      "....###..##.........",
      "....##...##.........",
      "....#....##.........",
      "....##...###........",
    ];
    const DINO_LEGS_RUN_A = [
      "....###..##.........",
      "....##....##........",
      "....#...............",
      "....##..............",
    ];
    const DINO_LEGS_RUN_B = [
      "....###..##.........",
      "......#..##.........",
      ".........##.........",
      ".........###........",
    ];

    // Slim Horizontal Ducking Chrome T-Rex (26x14)
    const DINO_DUCK_A = [
      ".................########.",
      "................##########",
      "................##.#######",
      "................##########",
      "#..............###########",
      "##....####################",
      "##########################",
      ".###############..........",
      "..##############..........",
      "...###########.#..........",
      "....####..###.............",
      "....##.....##.............",
      "....#.....................",
      "....##....................",
    ];
    const DINO_DUCK_B = [
      ".................########.",
      "................##########",
      "................##.#######",
      "................##########",
      "#..............###########",
      "##....####################",
      "##########################",
      ".###############..........",
      "..##############..........",
      "...###########.#..........",
      "....####..###.............",
      "......#...##..............",
      "..........##..............",
      "..........###.............",
    ];

    // Helper to render crisp 1:1 square pixel-art sprite (with optional background outline halo!)
    const drawPixelGrid = (
      grid: string[],
      x: number,
      y: number,
      cellSize: number,
      color: string,
      haloColor?: string
    ) => {
      if (haloColor) {
        ctx.fillStyle = haloColor;
        const pad = cellSize * 1.15;
        for (let r = 0; r < grid.length; r++) {
          const row = grid[r];
          let c = 0;
          while (c < row.length) {
            if (row[c] === "#") {
              let run = 1;
              while (c + run < row.length && row[c + run] === "#") run++;
              ctx.fillRect(
                x + c * cellSize - pad,
                y + r * cellSize - pad,
                run * cellSize + pad * 2,
                cellSize + pad * 2
              );
              c += run;
            } else {
              c++;
            }
          }
        }
      }

      ctx.fillStyle = color;
      for (let r = 0; r < grid.length; r++) {
        const row = grid[r];
        let c = 0;
        while (c < row.length) {
          if (row[c] === "#") {
            let run = 1;
            while (c + run < row.length && row[c + run] === "#") run++;
            ctx.fillRect(
              x + c * cellSize,
              y + r * cellSize,
              run * cellSize + 0.35,
              cellSize + 0.35
            );
            c += run;
          } else {
            c++;
          }
        }
      }
    };

    // Drawing helper for Authentic Slim Chrome T-Rex (with clean bg halo where feet cross the horizon!)
    const drawDino = (scaleX: number, scaleY: number, isDark: boolean) => {
      const spriteColor = isDark ? "#F4F2EE" : "#535353";
      const bgHalo = isDark ? "#1E1E24" : "#FBFAF9";
      const isDead = gameStateRef.current === "gameover";
      const ox = dino.x * scaleX;
      const oy = dino.y * scaleY;

      if (dino.isDucking && dino.isGrounded && !isDead) {
        const grid = dino.legFrame === 0 ? DINO_DUCK_A : DINO_DUCK_B;
        const cell = (DUCK_H / 14) * scaleY;
        drawPixelGrid(grid, ox, oy, cell, spriteColor, bgHalo);
        return;
      }

      const upper = isDead ? DINO_UPPER_DEAD : DINO_UPPER;
      const legs =
        isDead || !dino.isGrounded || gameStateRef.current === "idle"
          ? DINO_LEGS_IDLE
          : dino.legFrame === 0
            ? DINO_LEGS_RUN_A
            : DINO_LEGS_RUN_B;

      const grid = [...upper, ...legs];
      const cell = (STAND_H / 22) * scaleY; // strict 1:1 square pixels!
      drawPixelGrid(grid, ox, oy, cell, spriteColor, bgHalo);
    };

    // Drawing helper for Cactus Obstacles (with clean bg halo breaking horizon cleanly!)
    const drawSingleCactus = (
      x: number,
      y: number,
      w: number,
      h: number,
      scaleX: number,
      scaleY: number,
      isDark: boolean
    ) => {
      const cx = x * scaleX;
      const cy = y * scaleY;
      const cw = w * scaleX;
      const ch = h * scaleY;
      const trunkW = cw * 0.34;
      const trunkX = cx + (cw - trunkW) / 2;
      const cap = Math.max(1.5, cw * 0.08);
      const armW = cw * 0.24;

      // Subtle background cutout around cactus base so horizon line breaks neatly
      ctx.fillStyle = isDark ? "#1E1E24" : "#FBFAF9";
      ctx.fillRect(trunkX - 3 * scaleX, cy + ch - 14 * scaleY, trunkW + 6 * scaleX, 15 * scaleY);

      ctx.fillStyle = isDark ? "#F4F2EE" : "#535353";
      ctx.fillRect(trunkX + cap * 0.6, cy, trunkW - cap * 1.2, cap);
      ctx.fillRect(trunkX, cy + cap, trunkW, ch - cap);

      ctx.fillRect(cx + cap * 0.5, cy + ch * 0.26, armW - cap, cap);
      ctx.fillRect(cx, cy + ch * 0.26 + cap, armW, ch * 0.32);
      ctx.fillRect(cx + cap * 0.5, cy + ch * 0.52, cw * 0.44, ch * 0.11);

      const rightX = cx + cw - armW;
      ctx.fillRect(rightX + cap * 0.5, cy + ch * 0.18, armW - cap, cap);
      ctx.fillRect(rightX, cy + ch * 0.18 + cap, armW, ch * 0.34);
      ctx.fillRect(cx + cw * 0.5, cy + ch * 0.44, cw * 0.44, ch * 0.11);
    };

    // Clean, Simple & Iconic Pixel-Art Paper Airplane (18x8 minimalist dart pointing left!)
    const PAPER_PLANE_PIXELS = [
      ".............#####",
      ".........####....#",
      ".....####.......#.",
      "..###.......####..",
      "##.....#####....#.",
      "..#####....#...#..",
      ".......####...#...",
      "........#..###....",
      "........###.......",
    ];

    const drawPaperPlane = (
      obs: Obstacle,
      scaleX: number,
      scaleY: number,
      isDark: boolean,
      now: number
    ) => {
      const ox = obs.x * scaleX;
      const oy = obs.y * scaleY;
      const cell = (obs.h / 9) * scaleY; // crisp 1:1 square pixels!

      const inkColor = isDark ? "#F4F2EE" : "#535353";
      const bgFill = isDark ? "#1E1E24" : "#FBFAF9";
      const trailColor = isDark ? "rgba(244, 242, 238, 0.35)" : "rgba(83, 83, 83, 0.35)";

      // Simple crisp paper-plane silhouette + clean bg fill behind it
      ctx.fillStyle = bgFill;
      ctx.beginPath();
      ctx.moveTo(ox + 1 * cell, oy + 4.5 * cell);
      ctx.lineTo(ox + 17.5 * cell, oy + 0.5 * cell);
      ctx.lineTo(ox + 14.5 * cell, oy + 7 * cell);
      ctx.lineTo(ox + 8.5 * cell, oy + 8.5 * cell);
      ctx.lineTo(ox + 7.5 * cell, oy + 6 * cell);
      ctx.closePath();
      ctx.fill();

      drawPixelGrid(PAPER_PLANE_PIXELS, ox, oy, cell, inkColor);

      // Subtle minimal 2-pixel motion dash behind tail
      const blink = Math.floor(now / 150) % 2;
      ctx.fillStyle = trailColor;
      ctx.fillRect(ox + (19 + blink) * cell, oy + 3 * cell, 3 * cell, cell);
    };

    const drawObstacle = (
      c: Obstacle,
      scaleX: number,
      scaleY: number,
      isDark: boolean,
      now: number
    ) => {
      if (c.type === "paper_plane") {
        drawPaperPlane(c, scaleX, scaleY, isDark, now);
      } else if (c.type === "cactus_triple") {
        drawSingleCactus(c.x, c.y + 4, 17, c.h - 4, scaleX, scaleY, isDark);
        drawSingleCactus(c.x + 17, c.y, 19, c.h, scaleX, scaleY, isDark);
        drawSingleCactus(c.x + 36, c.y + 7, 16, c.h - 7, scaleX, scaleY, isDark);
      } else if (c.type === "cactus_double") {
        drawSingleCactus(c.x, c.y, 19, c.h, scaleX, scaleY, isDark);
        drawSingleCactus(c.x + 19, c.y + 7, 17, c.h - 7, scaleX, scaleY, isDark);
      } else {
        drawSingleCactus(c.x, c.y, c.w, c.h, scaleX, scaleY, isDark);
      }
    };

    // 4 Varied Pure Outline-Only Retro Pixel-Art Clouds (NO solid gray interior shading!)
    const CLOUD_VARIANTS: Array<{ outline: string[]; wisps: Array<[number, number, number]> }> = [
      // Variant 0: Classic wide asymmetric twin-dome cumulus
      {
        outline: [
          "............######............",
          "..........##......##..........",
          ".........#..........#.........",
          "......###............##.......",
          ".....#.................###....",
          "....#.....................##..",
          "..##........................#.",
          ".#...........................#",
          "##############################",
        ],
        wisps: [
          [9, 4, 3],
          [19, 5, 4],
        ],
      },
      // Variant 1: Tall left-leaning puff with trailing tail
      {
        outline: [
          ".......#####..................",
          ".....##.....##................",
          "....#.........####............",
          "..##..............##..........",
          ".#..................####......",
          "#.......................##....",
          "##########################....",
        ],
        wisps: [
          [6, 3, 3],
          [15, 4, 3],
        ],
      },
      // Variant 2: Long sleek desert stratus cloud
      {
        outline: [
          "................#####.............",
          ".............###.....###..........",
          "......####..#...........##........",
          "....##....##..............###.....",
          "..##.........................##...",
          "###############################...",
        ],
        wisps: [
          [14, 3, 4],
          [6, 4, 3],
        ],
      },
      // Variant 3: Compact dainty distant cloud puff
      {
        outline: [
          "......####..........",
          "....##....##........",
          "..##........###.....",
          ".#.............##...",
          "##################..",
        ],
        wisps: [[7, 3, 3]],
      },
    ];

    const drawCloud = (cl: Cloud, scaleX: number, scaleY: number, isDark: boolean) => {
      const def = CLOUD_VARIANTS[cl.variant % CLOUD_VARIANTS.length];
      const cell = 1.95 * cl.scale * scaleY; // crisp 1:1 square pixels!
      const ox = cl.x * scaleX;
      const oy = cl.y * scaleY;

      const lineColor = isDark ? "rgba(244, 242, 238, 0.36)" : "rgba(130, 130, 138, 0.62)";
      const wispColor = isDark ? "rgba(244, 242, 238, 0.22)" : "rgba(145, 145, 152, 0.42)";

      // Pure crisp outline only (zero gray fill inside!)
      drawPixelGrid(def.outline, ox, oy, cell, lineColor);

      // Subtle wispy inner contour curls
      ctx.fillStyle = wispColor;
      for (const [col, row, len] of def.wisps) {
        ctx.fillRect(ox + col * cell, oy + row * cell, len * cell, cell * 0.85);
      }
    };

    // Main Game Loop (Delta-Time Normalized to 60fps so 120Hz/144Hz/240Hz monitors play identically!)
    const loop = (currentTime: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (currentTime - lastTime) / 1000));
      lastTime = currentTime;
      const step = dt * 60;

      const scaleX = canvas.width / VW;
      const scaleY = canvas.height / VH;
      const isDark = document.documentElement.classList.contains("dark");

      // Clear Canvas
      ctx.fillStyle = isDark ? "#1E1E24" : "#FBFAF9";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 1. Update Clouds (re-randomize shape, height & scale when wrapping!)
      const cloudMult = gameStateRef.current === "playing" ? 1 : 0.45;
      for (const cl of clouds) {
        cl.x -= cl.speed * step * cloudMult;
        if (cl.x < -95) {
          cl.x = VW + 25 + Math.random() * 90;
          cl.y = 20 + Math.random() * 58;
          cl.variant = Math.floor(Math.random() * CLOUD_VARIANTS.length);
          cl.scale = 0.78 + Math.random() * 0.34;
          cl.speed = 0.24 + Math.random() * 0.24;
        }
        drawCloud(cl, scaleX, scaleY, isDark);
      }

      // 2. Draw 100% Pixelated Chrome-Style Horizon Line with Rare Natural Stepped Bumps!
      if (gameStateRef.current === "playing") {
        groundOffset = (groundOffset + speed * step) % TERRAIN_LEN;
      }

      const px = 2 * scaleY; // crisp 1:1 square pixel thickness for ground!
      const horizonPxY = Math.round(HORIZON_Y * scaleY);
      const groundColor = isDark ? "rgba(244, 242, 238, 0.55)" : "#535353";

      // Collect visible rare stepped pixel bumps
      const visibleBumps: Array<{ x0: number; w: number; h: number }> = [];
      for (const b of groundBumps) {
        for (const wrap of [-TERRAIN_LEN, 0, TERRAIN_LEN]) {
          const sx = b.x - groundOffset + wrap;
          if (sx + b.w >= -10 && sx <= VW + 10) {
            visibleBumps.push({ x0: sx, w: b.w, h: b.h });
          }
        }
      }
      visibleBumps.sort((a, b) => a.x0 - b.x0);

      // Draw crisp horizontal pixel line segments + 1–2 step pixel bumps (ZERO diagonal stretch!)
      ctx.fillStyle = groundColor;
      let cursor = 0;
      for (const b of visibleBumps) {
        const startX = Math.max(cursor, b.x0);
        if (startX > cursor) {
          ctx.fillRect(cursor * scaleX, horizonPxY, (startX - cursor) * scaleX + 0.5, px);
        }
        const x0 = b.x0;
        const bw = b.w;
        if (b.h < 0) {
          // Subtle 1-pixel stepped dip
          ctx.fillRect(x0 * scaleX, horizonPxY, 3 * scaleX, px);
          ctx.fillRect((x0 + 3) * scaleX, horizonPxY + px, (bw - 6) * scaleX + 0.5, px);
          ctx.fillRect((x0 + bw - 3) * scaleX, horizonPxY, 3 * scaleX, px);
        } else if (b.h <= 2.5) {
          // Subtle 1-pixel stepped desert mound
          ctx.fillRect(x0 * scaleX, horizonPxY, 4 * scaleX, px);
          ctx.fillRect((x0 + 4) * scaleX, horizonPxY - px, (bw - 8) * scaleX + 0.5, px);
          ctx.fillRect((x0 + bw - 4) * scaleX, horizonPxY, 4 * scaleX, px);
        } else {
          // Gentle 2-pixel stepped natural desert dune bump
          const s1 = 4;
          const s2 = 8;
          ctx.fillRect(x0 * scaleX, horizonPxY, s1 * scaleX, px);
          ctx.fillRect((x0 + s1) * scaleX, horizonPxY - px, (s2 - s1) * scaleX + 0.5, px);
          ctx.fillRect((x0 + s2) * scaleX, horizonPxY - px * 2, (bw - s2 * 2) * scaleX + 0.5, px);
          ctx.fillRect((x0 + bw - s2) * scaleX, horizonPxY - px, (s2 - s1) * scaleX + 0.5, px);
          ctx.fillRect((x0 + bw - s1) * scaleX, horizonPxY, s1 * scaleX, px);
        }
        cursor = Math.max(cursor, x0 + bw);
      }
      if (cursor < VW) {
        ctx.fillRect(cursor * scaleX, horizonPxY, (VW - cursor) * scaleX + 1, px);
      }

      // Draw crisp pixelated desert pebbles & dust specks below the horizon
      for (const sp of groundSpecks) {
        for (const wrap of [-TERRAIN_LEN, 0, TERRAIN_LEN]) {
          const sx = sp.x - groundOffset + wrap;
          if (sx + sp.w >= 0 && sx <= VW) {
            ctx.fillStyle = isDark
              ? `rgba(244, 242, 238, ${sp.alpha * 0.65})`
              : `rgba(83, 83, 83, ${sp.alpha})`;
            ctx.fillRect(
              Math.round(sx * scaleX),
              Math.round((HORIZON_Y + sp.dy) * scaleY),
              Math.max(px, sp.w * scaleY),
              px
            );
          }
        }
      }

      // 3. Game Running State Logic
      if (gameStateRef.current === "playing") {
        // Update ducking hitbox when grounded
        if (dino.isGrounded) {
          if (dino.isDucking) {
            dino.w = DUCK_W;
            dino.h = DUCK_H;
            dino.y = GROUND_Y - DUCK_H;
          } else {
            dino.w = STAND_W;
            dino.h = STAND_H;
            dino.y = GROUND_Y - STAND_H;
          }
        } else {
          // Delta-time normalized Dino Air Physics
          dino.vy += dino.gravity * step;
          dino.y += dino.vy * step;

          const targetH = dino.isDucking ? DUCK_H : STAND_H;
          if (dino.y >= GROUND_Y - targetH) {
            dino.w = dino.isDucking ? DUCK_W : STAND_W;
            dino.h = targetH;
            dino.y = GROUND_Y - targetH;
            dino.vy = 0;
            dino.isGrounded = true;
          }
        }

        // Leg running animation
        dino.legTimer += dt;
        if (dino.legTimer >= 0.095) {
          dino.legTimer = 0;
          dino.legFrame = (dino.legFrame + 1) % 2;
        }

        // Authentic Chrome Dino score pacing (~10 pts/sec) & gradual speed curve
        scoreFloat += dt * 10;
        const newScore = Math.floor(scoreFloat);
        if (newScore !== scoreRef.current) {
          scoreRef.current = newScore;
          setScore(newScore);
          if (newScore > 0 && newScore % 100 === 0) {
            playBeep(880, "square", 0.12);
          }
        }

        // Stage progression (0.0 -> 1.0 across score 0..1000)
        const stageProgress = Math.min(1, scoreFloat / 1000);
        // Smooth speed ramp: 5.5 -> 11.8
        speed = 5.5 + stageProgress * 6.3;

        // Progressive obstacle spawning: cacti get noticeably closer as stage advances + Flying Paper Airplanes!
        nextObstacleDistance -= speed * step;
        if (nextObstacleDistance <= 0) {
          const r = Math.random();
          // Unlock flying Paper Airplanes starting at score >= 120 (replacing Pterodactyls!)
          const planeChance = scoreFloat >= 120 ? 0.2 + stageProgress * 0.18 : 0;
          const tripleChance = scoreFloat >= 220 ? 0.14 + stageProgress * 0.16 : 0;
          const doubleChance = 0.34 + stageProgress * 0.16;

          if (r < planeChance) {
            // 3 steady flying altitudes: low (jump), mid (duck or jump), high (run/duck under) — flies completely straight!
            const altitudes = [GROUND_Y - 26, GROUND_Y - 46, GROUND_Y - 68];
            const chosenY = altitudes[Math.floor(Math.random() * altitudes.length)];
            obstacles.push({
              x: VW + 24,
              y: chosenY,
              w: 38,
              h: 18,
              type: "paper_plane",
              speedMult: 1.12,
            });
          } else if (r < planeChance + tripleChance) {
            obstacles.push({
              x: VW + 20,
              y: GROUND_Y - 40,
              w: 52,
              h: 40,
              type: "cactus_triple",
            });
          } else if (r < planeChance + tripleChance + doubleChance) {
            obstacles.push({
              x: VW + 20,
              y: GROUND_Y - 40,
              w: 36,
              h: 40,
              type: "cactus_double",
            });
          } else {
            obstacles.push({
              x: VW + 20,
              y: GROUND_Y - 40,
              w: 22,
              h: 40,
              type: "cactus_single",
            });
          }

          // Tighter spacing as stage progresses, always keeping a fair minimum reaction window!
          const minGap = 250 - stageProgress * 92 + speed * 7.5;
          const randGap = (205 - stageProgress * 95) * Math.random();
          nextObstacleDistance = minGap + randGap;
        }

        // Update obstacles & check collision
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const obs = obstacles[i];
          obs.x -= speed * (obs.speedMult ?? 1) * step;

          // AABB Collision Detection with fair hitbox margin
          const pad = obs.type === "paper_plane" ? 5 : 7;
          const dinoBox = {
            left: dino.x + 7,
            right: dino.x + dino.w - 7,
            top: dino.y + 5,
            bottom: dino.y + dino.h - 2,
          };
          const obsBox = {
            left: obs.x + pad,
            right: obs.x + obs.w - pad,
            top: obs.y + pad,
            bottom: obs.y + obs.h - pad,
          };

          const isColliding =
            dinoBox.right > obsBox.left &&
            dinoBox.left < obsBox.right &&
            dinoBox.bottom > obsBox.top &&
            dinoBox.top < obsBox.bottom;

          if (isColliding) {
            setGameState("gameover");
            gameStateRef.current = "gameover";
            playBeep(180, "sawtooth", 0.25);

            if (scoreRef.current > highScoreRef.current) {
              setHighScore(scoreRef.current);
              highScoreRef.current = scoreRef.current;
              localStorage.setItem("chrome_dino_high_score", scoreRef.current.toString());
            }
          }

          if (obs.x < -80) {
            obstacles.splice(i, 1);
          }
        }
      }

      // 4. Draw Obstacles
      for (const obs of obstacles) {
        drawObstacle(obs, scaleX, scaleY, isDark, currentTime);
      }

      // 5. Draw Dino
      drawDino(scaleX, scaleY, isDark);

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      window.removeEventListener("resize", resizeCanvas);
    };
  }, [playBeep]);

  const padScore = (n: number) => n.toString().padStart(5, "0");

  const handleCanvasClick = () => {
    // Jump or start game on click / tap
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "Space" }));
  };

  return (
    <div className="flex flex-col min-h-screen bg-bg text-fg items-center p-6 sm:p-10 select-none">
      {/* Top Header Bar */}
      <div className="w-full max-w-4xl flex items-center justify-between mb-8 pb-4 border-b border-base/10">
        <div className="flex items-center gap-3">
          <Link
            href="/world"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium px-3.5 py-1.5 rounded-full bg-surface-muted hover:bg-base/10 text-fg border border-base/10 transition-colors"
          >
            <Compass className="w-3.5 h-3.5" />
            <span>Paper World</span>
          </Link>

          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-fg/65 hover:text-fg transition-colors group"
          >
            <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
            <span>Home</span>
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-2 rounded-full hover:bg-base/10 text-fg/60 transition-colors cursor-pointer"
            title={soundEnabled ? "Mute sound" : "Enable sound"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main Arcade Frame */}
      <div className="w-full max-w-4xl flex flex-col items-center">
        {/* Title & Instructions */}
        <div className="text-center space-y-2 mb-6">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-mono uppercase text-fg">
            Chrome Dino Runner
          </h1>
          <p className="text-xs sm:text-sm text-fg/60 font-mono">
            <kbd className="px-2 py-0.5 bg-base/10 rounded border border-base/15 text-xs">SPACE</kbd> /{" "}
            <kbd className="px-2 py-0.5 bg-base/10 rounded border border-base/15 text-xs">↑</kbd> Jump •{" "}
            <kbd className="px-2 py-0.5 bg-base/10 rounded border border-base/15 text-xs">↓</kbd> Duck under Paper Planes
          </p>
        </div>

        {/* Game Screen Container */}
        <div className="relative w-full bg-surface-muted border border-base/10 rounded-3xl p-6 sm:p-8 shadow-sm overflow-hidden flex flex-col items-center">
          {/* Authentic High Score Header */}
          <div className="w-full flex items-center justify-end gap-4 text-xs sm:text-sm font-mono tracking-widest text-fg/60 mb-2">
            <span className="text-fg/40">HI {padScore(highScore)}</span>
            <span className="font-bold text-fg">{padScore(score)}</span>
          </div>

          {/* Interactive Game Canvas */}
          <div
            onClick={handleCanvasClick}
            className="relative w-full h-56 sm:h-72 cursor-pointer touch-none"
          >
            <canvas ref={canvasRef} className="w-full h-full block" />

            {/* Start / Idle Overlay */}
            {gameState === "idle" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-bg/40 backdrop-blur-[2px] transition-all">
                <button className="px-8 py-3.5 rounded-full bg-base text-bg font-mono text-sm uppercase tracking-wider font-semibold shadow-lg hover:scale-105 active:scale-95 transition-all">
                  Press Space / Tap to Start
                </button>
              </div>
            )}

            {/* Game Over Overlay */}
            {gameState === "gameover" && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-bg/60 backdrop-blur-[2px] space-y-4">
                <div className="font-mono text-xl sm:text-2xl font-bold tracking-widest text-fg">
                  G A M E &nbsp; O V E R
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleCanvasClick();
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-base text-bg font-mono text-xs uppercase tracking-wider font-semibold shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Try Again</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Fun Footer Hint */}
        <div className="mt-8 text-center text-xs text-fg/40 font-mono">
          <p>The iconic offline runner reimagined for Edgar&apos;s portfolio.</p>
        </div>
      </div>
    </div>
  );
}
