import * as THREE from "three";
import { BOOK_WIDTH, BOOK_DEPTH, WORLD_LANDMARKS, FLIGHT_ROUTES } from "@/data/world-landmarks";

function makeRand(seedInit: number) {
  let seed = seedInit % 2147483647;
  if (seed <= 0) seed += 2147483646;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function tintHex(hex: string, deltaL: number, deltaS = 0): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(
    hsl.h,
    Math.max(0, Math.min(1, hsl.s + deltaS)),
    Math.max(0.06, Math.min(0.95, hsl.l + deltaL))
  );
  return `#${c.getHexString()}`;
}

/**
 * Procedural AGED PARCHMENT + CRUMPLED VELLUM bump map:
 * Produces crisp fold creases, organic deckle fiber tooth, and antique map wrinkles.
 */
export function createPaperFiberTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const rand = makeRand(4819);

  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  // Crumpled parchment angular facets
  for (let i = 0; i < 64; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const sides = 3 + Math.floor(rand() * 3);
    const radius = 24 + rand() * 70;
    const shade = 92 + Math.floor(rand() * 72);
    ctx.fillStyle = `rgba(${shade},${shade},${shade},0.3)`;
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const ang = (s / sides) * Math.PI * 2 + rand() * 0.7;
      const r = radius * (0.65 + rand() * 0.5);
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r;
      if (s === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // Fold crease ridges
  for (let i = 0; i < 38; i++) {
    const x1 = rand() * size;
    const y1 = rand() * size;
    const ang = rand() * Math.PI * 2;
    const len = 60 + rand() * 160;
    const x2 = x1 + Math.cos(ang) * len;
    const y2 = y1 + Math.sin(ang) * len;
    ctx.strokeStyle = "rgba(255,255,255,0.26)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(20,20,20,0.25)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x1 + 2, y1 + 2);
    ctx.lineTo(x2 + 2, y2 + 2);
    ctx.stroke();
  }

  // Paper grain tooth
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const v = Math.max(0, Math.min(255, d[i] + (rand() - 0.5) * 30));
    d[i] = v;
    d[i + 1] = v;
    d[i + 2] = v;
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

/**
 * Generates an ANTIQUE SEPIA-INK ENGRAVED & TEA-STAINED PARCHMENT texture for any cardstock piece:
 * Warm parchment grain + muted medieval pigment wash + delicate hand-drawn sepia cross-hatching!
 */
function createAntiqueCardstockTexture(
  hex: string,
  style: "engraved" | "parchment" | "timber" = "engraved"
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  let hash = 0;
  for (let i = 0; i < hex.length; i++) hash = (hash * 31 + hex.charCodeAt(i)) | 0;
  const rand = makeRand(Math.abs(hash) + 317);

  const darker = tintHex(hex, -0.15, 0.04);
  const lighter = tintHex(hex, 0.08, -0.06);

  // 1. Tea-stained vellum base
  ctx.fillStyle = "#E6D5B4";
  ctx.fillRect(0, 0, size, size);

  // 2. Watercolor pigment wash
  ctx.fillStyle = hex;
  ctx.globalAlpha = style === "parchment" ? 0.65 : 0.85;
  ctx.fillRect(0, 0, size, size);
  ctx.globalAlpha = 1;

  // 3. Organic tea-stain aging blotches
  for (let i = 0; i < 16; i++) {
    const bx = rand() * size;
    const by = rand() * size;
    const br = 22 + rand() * 58;
    const g = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    g.addColorStop(0, rand() > 0.45 ? "rgba(110,72,34,0.13)" : "rgba(252,244,224,0.14)");
    g.addColorStop(1, "rgba(110,72,34,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Fine woodcut / copperplate sepia pen hatching strokes!
  const lineCount = style === "parchment" ? 95 : 190;
  for (let i = 0; i < lineCount; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 18 + rand() * 62;
    const ang = style === "timber" ? (rand() - 0.5) * 0.08 : -0.42 + (rand() - 0.5) * 0.28;
    ctx.strokeStyle = rand() < 0.5 ? "#2B1E12" : rand() < 0.8 ? darker : lighter;
    ctx.globalAlpha = rand() < 0.5 ? 0.16 : 0.22;
    ctx.lineWidth = 1.0 + rand() * 1.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }

  // 5. Antique sepia ink edge frame hint & paper speckles
  ctx.globalAlpha = 1;
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,248,230,0.15)" : "rgba(42,26,12,0.11)";
    ctx.fillRect(rand() * size, rand() * size, 1.8, 1.8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/**
 * Generates the FULL 2048px MEDIEVAL CARTOGRAPHY MAP CANVAS (just like the reference image!)
 * with:
 * - Checkered sepia & ivory nautical border framing all 4 sides
 * - Swirling copperplate-engraved dusty-teal antique ocean waves
 * - Tea-stained parchment island coastlines with burnt-umber coastal shadows
 * - Rhumb lines radiating from an ornate 8-point faceted compass rose (bottom-left)
 * - Dashed red-sepia nautical shipping lanes & antique cartouche banner
 * - Vertical map-fold crease lines at the 1/3 and 2/3 fold hinges!
 *
 * Returns 3 cropped CanvasTextures (left panel, center panel, right panel) so the map
 * physically FOLDS and UNFOLDS along real 3D hinges with zero UV seam distortion!
 */
export function createTriFoldMedievalMapTextures(): {
  left: THREE.CanvasTexture;
  center: THREE.CanvasTexture;
  right: THREE.CanvasTexture;
  backCover: THREE.CanvasTexture;
} {
  const w = 2304; // Divisible cleanly by 3 (768px per fold panel!)
  const h = Math.round((BOOK_DEPTH / BOOK_WIDTH) * w);
  const full = document.createElement("canvas");
  full.width = w;
  full.height = h;
  const ctx = full.getContext("2d")!;
  const rand = makeRand(1492);

  const toX = (wx: number) => ((wx + BOOK_WIDTH / 2) / BOOK_WIDTH) * w;
  const toY = (wz: number) => ((wz + BOOK_DEPTH / 2) / BOOK_DEPTH) * h;

  // 1. Aged antique dusty slate-teal ocean base (matching the reference image!)
  const seaGrad = ctx.createLinearGradient(0, 0, 0, h);
  seaGrad.addColorStop(0, "#466870");
  seaGrad.addColorStop(0.5, "#3A5A63");
  seaGrad.addColorStop(1, "#33525B");
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, w, h);

  // Warm antique tea-wash mottling across the ocean
  for (let i = 0; i < 65; i++) {
    const rx = rand() * w;
    const ry = rand() * h;
    const rr = 80 + rand() * 220;
    const g = ctx.createRadialGradient(rx, ry, 10, rx, ry, rr);
    g.addColorStop(0, rand() > 0.5 ? "rgba(222,204,166,0.16)" : "rgba(24,42,48,0.2)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(rx, ry, rr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 2. Dense COPPERPLATE-ENGRAVED SWIRLING ANTIQUE SEA WAVES (just like the uploaded map!)
  for (let row = 0; row < 28; row++) {
    const baseY = 36 + (row / 28) * (h - 72);
    for (let swell = 0; swell < 14; swell++) {
      const sx = (swell / 14) * w + (row % 2) * 75 + (rand() - 0.5) * 40;
      const amp = 20 + rand() * 24;
      const span = 120 + rand() * 70;

      // Pale parchment wave-crest foam highlight
      ctx.strokeStyle = "rgba(238,226,198,0.44)";
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(sx - span * 0.45, baseY + 6);
      ctx.quadraticCurveTo(sx, baseY - amp, sx + span * 0.48, baseY + 8);
      ctx.stroke();

      // Parallel fine sepia-ink copperplate engraving lines following the swell
      for (let line = 0; line < 6; line++) {
        const dy = line * 5.2 - 8;
        ctx.strokeStyle = line % 2 === 0 ? "rgba(28,22,16,0.42)" : "rgba(232,220,192,0.3)";
        ctx.lineWidth = line === 0 ? 2.0 : 1.3;
        ctx.beginPath();
        ctx.moveTo(sx - span * 0.52, baseY + dy + 8);
        ctx.quadraticCurveTo(sx, baseY - amp + dy, sx + span * 0.52, baseY + dy + 10);
        ctx.stroke();
      }
    }
  }

  // 3. Medieval Nautical Rhumb Lines radiating from the Compass Rose
  const compX = 240;
  const compY = h - 220;
  ctx.save();
  ctx.strokeStyle = "rgba(42,28,16,0.22)";
  ctx.lineWidth = 1.4;
  for (let a = 0; a < 16; a++) {
    const ang = (a / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(compX, compY);
    ctx.lineTo(compX + Math.cos(ang) * w * 1.2, compY + Math.sin(ang) * w * 1.2);
    ctx.stroke();
  }
  ctx.restore();

  // 4. Painted Tea-Stained Parchment Island Coastlines beneath each 3D island (like Silverleaf & Sunfield!)
  WORLD_LANDMARKS.forEach((lm, idx) => {
    const cx = toX(lm.worldX);
    const cy = toY(lm.worldZ);
    const rx = 225;
    const ry = 172;
    const pts: Array<[number, number]> = [];
    const steps = 26;
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const j = 1 + Math.sin(a * 3 + idx * 1.7) * 0.12 + Math.cos(a * 7 - idx) * 0.06;
      pts.push([cx + Math.cos(a) * rx * j, cy + Math.sin(a) * ry * j]);
    }

    const traceCoast = (scale: number) => {
      ctx.beginPath();
      pts.forEach(([px, py], i) => {
        const sx = cx + (px - cx) * scale;
        const sy = cy + (py - cy) * scale;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      });
      ctx.closePath();
    };

    // Engraved coastal concentric ripple rings in the sea around each island
    for (let ring = 3; ring >= 1; ring--) {
      traceCoast(1 + ring * 0.055);
      ctx.strokeStyle = `rgba(28,22,16,${0.18 + (3 - ring) * 0.08})`;
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // Burnt-umber coastal shadow edge + aged vellum parchment fill
    traceCoast(1.0);
    ctx.fillStyle = "#E8D8B7";
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Darkened toasted-parchment shoreline rim
    ctx.strokeStyle = "rgba(105,72,40,0.45)";
    ctx.lineWidth = 24;
    traceCoast(1.0);
    ctx.stroke();
    ctx.restore();

    // Crisp hand-inked dark sepia coastline outline
    traceCoast(1.0);
    ctx.strokeStyle = "#2A1C10";
    ctx.lineWidth = 3.2;
    ctx.stroke();
  });

  // 5. Dashed Sepia & Vermilion Cartographic Sea Routes
  ctx.save();
  ctx.strokeStyle = "#2E1C10";
  ctx.lineWidth = 4.2;
  ctx.setLineDash([12, 12]);
  ctx.lineCap = "round";
  FLIGHT_ROUTES.forEach((rt) => {
    const a = WORLD_LANDMARKS.find((l) => l.id === rt.from);
    const b = WORLD_LANDMARKS.find((l) => l.id === rt.to);
    if (!a || !b) return;
    ctx.beginPath();
    ctx.moveTo(toX(a.worldX), toY(a.worldZ));
    ctx.quadraticCurveTo(toX(rt.cx), toY(rt.cz), toX(b.worldX), toY(b.worldZ));
    ctx.stroke();
  });
  ctx.restore();

  // 6. Ornate 8-Point Faceted Antique Compass Rose (Bottom-Left, identical style to reference!)
  ctx.save();
  ctx.translate(compX, compY);
  const drawStar = (points: number, outerR: number, innerR: number, rotOffset: number) => {
    for (let i = 0; i < points; i++) {
      const a0 = rotOffset + (i / points) * Math.PI * 2;
      const aMidL = a0 - Math.PI / points;
      const aMidR = a0 + Math.PI / points;
      // Left dark sepia facet
      ctx.fillStyle = "#24180E";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * outerR, Math.sin(a0) * outerR);
      ctx.lineTo(Math.cos(aMidL) * innerR, Math.sin(aMidL) * innerR);
      ctx.closePath();
      ctx.fill();
      // Right warm ivory facet
      ctx.fillStyle = "#EFE2C4";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a0) * outerR, Math.sin(a0) * outerR);
      ctx.lineTo(Math.cos(aMidR) * innerR, Math.sin(aMidR) * innerR);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#24180E";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  };
  drawStar(4, 110, 32, Math.PI / 4);
  drawStar(4, 148, 38, 0);
  ctx.fillStyle = "#9B2F23";
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#24180E";
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.restore();

  // 7. Open Center Sea (cartouche plaque removed so 3D Lighthouse & islets shine cleanly!)

  // 8. Aged Broken-White / Tea-Stained Parchment Margin Border (classic antique paper map edge)
  const border = 34;
  ctx.fillStyle = "#EAE0C8";
  ctx.fillRect(0, 0, w, border);
  ctx.fillRect(0, h - border, w, border);
  ctx.fillRect(0, 0, border, h);
  ctx.fillRect(w - border, 0, border, h);

  // Subtle tea-stained weathering along the outer broken-white margin
  for (let i = 0; i < 42; i++) {
    const edge = i % 4;
    const bx = edge === 2 ? rand() * border : edge === 3 ? w - rand() * border : rand() * w;
    const by = edge === 0 ? rand() * border : edge === 1 ? h - rand() * border : rand() * h;
    const br = 24 + rand() * 55;
    const g = ctx.createRadialGradient(bx, by, 2, bx, by, br);
    g.addColorStop(0, "rgba(118, 84, 46, 0.22)");
    g.addColorStop(1, "rgba(118, 84, 46, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Delicate double sepia ink neatline separating broken-white parchment rim from sea
  ctx.strokeStyle = "rgba(56, 38, 22, 0.42)";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  ctx.strokeStyle = "rgba(46, 31, 18, 0.72)";
  ctx.lineWidth = 3;
  ctx.strokeRect(border, border, w - border * 2, h - border * 2);
  ctx.strokeStyle = "rgba(46, 31, 18, 0.35)";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(border + 6, border + 6, w - (border + 6) * 2, h - (border + 6) * 2);

  // 9. Authentic Fold Crease Wear Lines at 1/3 and 2/3 map hinges!
  [w / 3, (w * 2) / 3].forEach((fx) => {
    const g = ctx.createLinearGradient(fx - 34, 0, fx + 34, 0);
    g.addColorStop(0, "rgba(32,20,10,0)");
    g.addColorStop(0.47, "rgba(32,20,10,0.28)");
    g.addColorStop(0.5, "rgba(246,236,214,0.34)");
    g.addColorStop(0.53, "rgba(32,20,10,0.24)");
    g.addColorStop(1, "rgba(32,20,10,0)");
    ctx.fillStyle = g;
    ctx.fillRect(fx - 34, 0, 68, h);
  });

  // 10. Overall parchment grain speckles
  for (let i = 0; i < 6000; i++) {
    ctx.fillStyle = rand() > 0.5 ? "rgba(255,248,230,0.12)" : "rgba(32,20,10,0.1)";
    ctx.fillRect(rand() * w, rand() * h, 2, 2);
  }

  // Slice cleanly into 3 separate 768 x h panel textures for the real 3D folding wings!
  const panelW = w / 3;
  const slicePanel = (index: number) => {
    const c = document.createElement("canvas");
    c.width = panelW;
    c.height = h;
    const pctx = c.getContext("2d")!;
    pctx.drawImage(full, index * panelW, 0, panelW, h, 0, 0, panelW, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  };

  // Exterior Back-Cover Texture (visible when the 3D medieval map is folded shut at the start!)
  const backCanvas = document.createElement("canvas");
  backCanvas.width = 768;
  backCanvas.height = h;
  const bctx = backCanvas.getContext("2d")!;
  bctx.fillStyle = "#D4BC93";
  bctx.fillRect(0, 0, 768, h);
  // Aged parchment blotches on exterior
  for (let i = 0; i < 40; i++) {
    const bx = rand() * 768;
    const by = rand() * h;
    const br = 50 + rand() * 140;
    const g = bctx.createRadialGradient(bx, by, 5, bx, by, br);
    g.addColorStop(0, "rgba(92,58,28,0.18)");
    g.addColorStop(1, "rgba(92,58,28,0)");
    bctx.fillStyle = g;
    bctx.beginPath();
    bctx.arc(bx, by, br, 0, Math.PI * 2);
    bctx.fill();
  }
  // Ornate sepia exterior double border
  bctx.strokeStyle = "#3A2616";
  bctx.lineWidth = 8;
  bctx.strokeRect(34, 34, 700, h - 68);
  bctx.lineWidth = 2.5;
  bctx.strokeRect(52, 52, 664, h - 104);

  // Exterior Title & Red Wax Seal Emblem (restored cleanly with centered textAlign!)
  bctx.fillStyle = "#22140A";
  bctx.font = "700 48px 'Palatino Linotype', 'Book Antiqua', Georgia, serif";
  bctx.textAlign = "center";
  bctx.fillText("CARTA MARINA", 384, h * 0.34);
  bctx.font = "600 26px 'Palatino Linotype', 'Book Antiqua', Georgia, serif";
  bctx.fillStyle = "#4D321B";
  bctx.fillText("Atlas of Edgar's Workshop", 384, h * 0.41);

  // Crimson Wax Seal Stamp in center of folded cover
  bctx.save();
  bctx.translate(384, h * 0.56);
  bctx.fillStyle = "#8C231D";
  bctx.beginPath();
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2;
    const r = 74 + Math.sin(i * 5) * 6;
    if (i === 0) bctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else bctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  bctx.closePath();
  bctx.fill();
  bctx.strokeStyle = "#5C1410";
  bctx.lineWidth = 5;
  bctx.stroke();
  bctx.beginPath();
  bctx.arc(0, 0, 56, 0, Math.PI * 2);
  bctx.strokeStyle = "#B8473D";
  bctx.lineWidth = 3;
  bctx.stroke();
  bctx.fillStyle = "#F0D8B4";
  bctx.font = "bold 30px Georgia, serif";
  bctx.fillText("IT-1030", 0, 10);
  bctx.restore();

  const backCover = new THREE.CanvasTexture(backCanvas);
  backCover.colorSpace = THREE.SRGBColorSpace;
  backCover.anisotropy = 4;

  return {
    left: slicePanel(0),
    center: slicePanel(1),
    right: slicePanel(2),
    backCover,
  };
}

/**
 * Medieval Engraved Cardstock Palette (every piece gets tea-stained parchment + sepia hatching!)
 */
export class CardstockPalette {
  private bumpMap: THREE.CanvasTexture;
  private matCache = new Map<string, THREE.MeshStandardMaterial>();
  private texCache: THREE.CanvasTexture[] = [];
  public readonly edgeMat: THREE.MeshStandardMaterial;

  constructor(bumpMap: THREE.CanvasTexture) {
    this.bumpMap = bumpMap;
    const edgeTex = createAntiqueCardstockTexture("#EAD9B7", "parchment");
    this.texCache.push(edgeTex);
    this.edgeMat = new THREE.MeshStandardMaterial({
      map: edgeTex,
      roughness: 0.95,
      metalness: 0.0,
      bumpMap,
      bumpScale: 0.05,
      side: THREE.DoubleSide,
    });
  }

  get(
    hex: string,
    roughness = 0.93,
    style: "engraved" | "parchment" | "timber" = "engraved"
  ): THREE.MeshStandardMaterial {
    const key = `${hex}_${roughness}_${style}`;
    let m = this.matCache.get(key);
    if (!m) {
      const tex = createAntiqueCardstockTexture(hex, style);
      this.texCache.push(tex);
      m = new THREE.MeshStandardMaterial({
        map: tex,
        roughness,
        metalness: 0.0,
        bumpMap: this.bumpMap,
        bumpScale: 0.07,
        side: THREE.DoubleSide,
      });
      this.matCache.set(key, m);
    }
    return m;
  }

  dispose() {
    this.matCache.forEach((m) => m.dispose());
    this.matCache.clear();
    this.texCache.forEach((t) => t.dispose());
    this.texCache = [];
    this.edgeMat.dispose();
  }
}

export function createCutoutSheet(
  shape: THREE.Shape,
  faceMat: THREE.Material,
  edgeMat: THREE.Material,
  thickness = 0.11,
  bevel = 0.014
): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 1,
    curveSegments: 14,
  });
  geo.translate(0, 0, -thickness / 2);
  const mesh = new THREE.Mesh(geo, [faceMat, edgeMat]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createCardstockIslandLayer(
  points: Array<[number, number]>,
  topMat: THREE.Material,
  edgeMat: THREE.Material,
  thickness = 0.18
): THREE.Mesh {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.028,
    bevelSegments: 1,
    curveSegments: 10,
  });
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, [topMat, edgeMat]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createFoldedBox(
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  edgeMat?: THREE.Material
): THREE.Mesh {
  const geo = new THREE.BoxGeometry(w, h, d);
  geo.translate(0, h / 2, 0);
  const materials = edgeMat ? [mat, mat, mat, edgeMat, mat, mat] : mat;
  const mesh = new THREE.Mesh(geo, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * =========================================================================
 * SCULPTED ANTIQUE POP-UP WAVE CLUSTER (Individual 2-Layer Woodcut Wave Cutout!)
 * =========================================================================
 * Instead of messy wall-to-wall strips, each wave cluster is an artisanal,
 * sharply sculpted curling woodcut wave crest (2 staggered cutout layers!)
 * placed strictly in open sea channels away from all islands.
 */
export interface WaveClusterRig {
  hingeGroup: THREE.Group;
  baseX: number;
  baseZ: number;
  phase: number;
  swayAmp: number;
  textures: THREE.CanvasTexture[];
}

export function createAntiqueWaveCluster(options: {
  x: number;
  z: number;
  scale?: number;
  flipX?: boolean;
  seed: number;
  shade: "deep" | "slate" | "verdigris";
  bumpMap: THREE.CanvasTexture;
}): WaveClusterRig {
  const { x, z, scale = 1, flipX = false, seed, shade, bumpMap } = options;

  const tones = {
    deep: { hi: "#A9BAB2", mid: "#4A7079", lo: "#223D46" },
    slate: { hi: "#B8C4BA", mid: "#567A82", lo: "#294650" },
    verdigris: { hi: "#BDC8BA", mid: "#547C76", lo: "#274645" },
  }[shade];

  const paintWaveCutout = (variant: "main" | "front") => {
    const cw = 384;
    const ch = 220;
    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d")!;

    ctx.save();
    if (flipX) {
      ctx.translate(cw, 0);
      ctx.scale(-1, 1);
    }

    const traceMainWave = (inset: number) => {
      const b = ch - 6;
      ctx.beginPath();
      if (variant === "main") {
        // Classic curling woodcut crest rising dramatically from left and breaking right with claws!
        ctx.moveTo(22 + inset, b);
        ctx.quadraticCurveTo(64, 152 + inset, 118, 108 + inset);
        ctx.quadraticCurveTo(164, 58 + inset, 224, 34 + inset);
        ctx.quadraticCurveTo(278, 22 + inset, 304, 66 + inset);
        // Curling breaking hook tip!
        ctx.quadraticCurveTo(314, 96 + inset, 282, 104 + inset);
        ctx.quadraticCurveTo(260, 88 + inset, 240, 102 + inset);
        ctx.quadraticCurveTo(216, 128 + inset, 266, 156 + inset);
        // Secondary smaller shoulder wave on the right
        ctx.quadraticCurveTo(312, 118 + inset, 348, 134 + inset);
        ctx.quadraticCurveTo(364, 158 + inset, 366 - inset, b);
      } else {
        // Lower foreground rolling crest & foam swirl
        ctx.moveTo(46 + inset, b);
        ctx.quadraticCurveTo(96, 132 + inset, 154, 112 + inset);
        ctx.quadraticCurveTo(192, 102 + inset, 206, 134 + inset);
        ctx.quadraticCurveTo(186, 146 + inset, 220, 158 + inset);
        ctx.quadraticCurveTo(268, 118 + inset, 316, 130 + inset);
        ctx.quadraticCurveTo(340, 150 + inset, 346 - inset, b);
      }
      ctx.closePath();
    };

    // 1. Crisp hand-cut tea-stained parchment outer margin
    traceMainWave(0);
    ctx.fillStyle = "#EDE0C4";
    ctx.fill();

    // Subtle dark cut-paper outline
    ctx.strokeStyle = "rgba(38,24,12,0.55)";
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // 2. Inner antique engraved sea body (inset ~10px so warm parchment rim frames the curl!)
    ctx.save();
    traceMainWave(10);
    ctx.clip();

    const grad = ctx.createLinearGradient(0, 36, 0, ch);
    grad.addColorStop(0, "#EDE2C8");
    grad.addColorStop(0.24, tones.hi);
    grad.addColorStop(0.58, tones.mid);
    grad.addColorStop(1, tones.lo);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, cw, ch);

    // Expressive copperplate sepia & ivory curving engraving lines following the wave swell
    const lineCount = variant === "main" ? 13 : 8;
    for (let i = 0; i < lineCount; i++) {
      const t = i / lineCount;
      const yStart = 90 + t * 126;
      ctx.strokeStyle = i % 3 === 0 ? "#1D130B" : i % 3 === 1 ? "#F1E5C8" : tones.lo;
      ctx.globalAlpha = i % 3 === 0 ? 0.7 : 0.52;
      ctx.lineWidth = i % 3 === 0 ? 2.2 : 2.6;
      ctx.beginPath();
      ctx.moveTo(16, yStart + 36);
      ctx.bezierCurveTo(
        125,
        yStart - 28,
        215,
        yStart - 54,
        variant === "main" ? 295 : 335,
        yStart + 18
      );
      ctx.stroke();
    }
    ctx.restore();

    // Crisp sepia ink contour along inner wave crest
    ctx.globalAlpha = 0.85;
    ctx.strokeStyle = "#22160D";
    ctx.lineWidth = 3.0;
    traceMainWave(10);
    ctx.stroke();

    // Cute hand-cut splash droplets near breaking crest (on main layer only)
    if (variant === "main") {
      const drops = [
        { dx: 326, dy: 52, r: 9 },
        { dx: 344, dy: 74, r: 7 },
        { dx: 312, dy: 30, r: 6 },
      ];
      drops.forEach((d) => {
        ctx.fillStyle = "#EDE0C4";
        ctx.beginPath();
        ctx.arc(d.dx, d.dy, d.r + 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = tones.hi;
        ctx.strokeStyle = "#22160D";
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(d.dx, d.dy, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.45,
      roughness: 0.94,
      metalness: 0.0,
      bumpMap,
      bumpScale: 0.06,
      side: THREE.DoubleSide,
    });

    const w = 3.8 * scale;
    const h = 2.15 * scale;
    const geo = new THREE.PlaneGeometry(w, h, 8, 2);
    geo.translate(0, h / 2, 0);
    // Subtle physical paper curve so sunlight catches the curling crest!
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const curveZ = Math.sin((vx / w) * Math.PI) * 0.14 + (vy / h) * 0.12;
      pos.setZ(i, curveZ);
    }
    geo.computeVertexNormals();

    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, tex };
  };

  const mainWave = paintWaveCutout("main");
  const frontWave = paintWaveCutout("front");
  frontWave.mesh.position.set(0.18 * scale, -0.04, 0.42 * scale);

  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(x, 0.03, z);
  hingeGroup.add(mainWave.mesh, frontWave.mesh);

  return {
    hingeGroup,
    baseX: x,
    baseZ: z,
    phase: seed * 1.37,
    swayAmp: 0.16 + (seed % 3) * 0.05,
    textures: [mainWave.tex, frontWave.tex],
  };
}

/**
 * =========================================================================
 * POP-UP ANTIQUE KRAKEN SEA MONSTER (Multi-Layered Hand-Inked Parchment Cutout!)
 * =========================================================================
 * Placed in the southern sea just like the reference image's iconic Kraken!
 * Built from 3 staggered depth layers (back tentacles, domed Kraken head + eyes,
 * foreground coiling tentacles + foam) so it looks truly 3D and writhes gently!
 */
export function createPopUpKraken(bumpMap: THREE.CanvasTexture): {
  hingeGroup: THREE.Group;
  tentaclesBack: THREE.Mesh;
  tentaclesFront: THREE.Mesh;
  textures: THREE.CanvasTexture[];
} {
  const makeKrakenLayer = (layer: "back" | "head" | "front") => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext("2d")!;

    const drawTentacle = (
      x0: number,
      y0: number,
      cx1: number,
      cy1: number,
      cx2: number,
      cy2: number,
      tx: number,
      ty: number,
      thick: number
    ) => {
      // Raw parchment hand-cut silhouette margin
      ctx.strokeStyle = "#EAD9B8";
      ctx.lineWidth = thick + 18;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, tx, ty);
      ctx.stroke();

      // Dark sepia ink outline
      ctx.strokeStyle = "#1E140C";
      ctx.lineWidth = thick + 6;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, tx, ty);
      ctx.stroke();

      // Aged umber/umber-bronze ink body
      ctx.strokeStyle = "#6C4C35";
      ctx.lineWidth = thick;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, tx, ty);
      ctx.stroke();

      // Lighter highlight & woodcut suction-cup ridge along inner curve
      ctx.strokeStyle = "#B89772";
      ctx.lineWidth = Math.max(3, thick * 0.28);
      ctx.setLineDash([7, 9]);
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(cx1, cy1, cx2, cy2, tx, ty);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    if (layer === "back") {
      // Tall dramatic curling rear tentacles rising high out of the sea!
      drawTentacle(220, 355, 110, 290, 56, 150, 128, 86, 26);
      drawTentacle(285, 355, 390, 270, 445, 155, 376, 82, 26);
      drawTentacle(252, 355, 180, 210, 230, 88, 286, 48, 22);
    } else if (layer === "head") {
      // Parchment cutout halo
      ctx.fillStyle = "#EAD9B8";
      ctx.beginPath();
      ctx.ellipse(256, 245, 72, 92, 0, 0, Math.PI * 2);
      ctx.fill();

      // Main Kraken bulbous mantle
      ctx.fillStyle = "#664630";
      ctx.strokeStyle = "#1D130B";
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(196, 345);
      ctx.quadraticCurveTo(188, 170, 256, 158);
      ctx.quadraticCurveTo(324, 170, 316, 345);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Woodcut sepia cross-hatching on Kraken dome
      ctx.strokeStyle = "rgba(28,18,10,0.5)";
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 12; i++) {
        const y = 178 + i * 13;
        ctx.beginPath();
        ctx.moveTo(205, y);
        ctx.quadraticCurveTo(256, y - 10, 307, y);
        ctx.stroke();
      }

      // Menacing antique pale-amber eyes
      [230, 282].forEach((ex) => {
        ctx.fillStyle = "#F0DFB8";
        ctx.strokeStyle = "#1D130B";
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.ellipse(ex, 265, 13, 9, ex < 256 ? 0.25 : -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#1D130B";
        ctx.beginPath();
        ctx.arc(ex, 265, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });
    } else {
      // Foreground curling tentacles & sea foam splashes
      drawTentacle(212, 360, 128, 355, 84, 290, 114, 232, 22);
      drawTentacle(300, 360, 392, 355, 434, 286, 396, 228, 22);
      // Sepia engraved water splash base
      ctx.fillStyle = "#E8D8B8";
      ctx.strokeStyle = "#1F150C";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(95, 370);
      ctx.quadraticCurveTo(160, 330, 210, 355);
      ctx.quadraticCurveTo(256, 326, 306, 354);
      ctx.quadraticCurveTo(356, 328, 418, 370);
      ctx.lineTo(418, 384);
      ctx.lineTo(95, 384);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.45,
      roughness: 0.94,
      bumpMap,
      bumpScale: 0.06,
      side: THREE.DoubleSide,
    });
    const geo = new THREE.PlaneGeometry(4.4, 3.3);
    geo.translate(0, 1.65, 0);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, tex };
  };

  const back = makeKrakenLayer("back");
  back.mesh.position.z = -0.34;
  const head = makeKrakenLayer("head");
  head.mesh.position.z = 0;
  const front = makeKrakenLayer("front");
  front.mesh.position.z = 0.34;

  const hingeGroup = new THREE.Group();
  hingeGroup.add(back.mesh, head.mesh, front.mesh);

  return {
    hingeGroup,
    tentaclesBack: back.mesh,
    tentaclesFront: front.mesh,
    textures: [back.tex, head.tex, front.tex],
  };
}

/**
 * =========================================================================
 * POP-UP MEDIEVAL GALLEON / CARAVEL SHIP (Woodcut Ink + Billowing Parchment Sails!)
 * =========================================================================
 */
export function createPopUpGalleon(
  bumpMap: THREE.CanvasTexture,
  facingRight = true
): {
  hingeGroup: THREE.Group;
  texture: THREE.CanvasTexture;
} {
  const canvas = document.createElement("canvas");
  canvas.width = 384;
  canvas.height = 384;
  const ctx = canvas.getContext("2d")!;

  ctx.save();
  if (!facingRight) {
    ctx.translate(384, 0);
    ctx.scale(-1, 1);
  }

  // Raw cream hand-cut paper silhouette behind the whole ship
  ctx.fillStyle = "#EDE0C4";
  ctx.beginPath();
  ctx.moveTo(58, 290);
  ctx.lineTo(100, 115);
  ctx.lineTo(192, 52);
  ctx.lineTo(295, 115);
  ctx.lineTo(334, 255);
  ctx.lineTo(292, 344);
  ctx.lineTo(92, 344);
  ctx.closePath();
  ctx.fill();

  const ink = "#22160D";

  // Wooden ship masts & rigging lines
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(148, 278);
  ctx.lineTo(148, 112);
  ctx.moveTo(222, 278);
  ctx.lineTo(222, 74);
  ctx.stroke();

  // Crimson medieval pennants at mastheads (just like the reference image!)
  ctx.fillStyle = "#A83328";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 3;
  [
    [148, 112],
    [222, 74],
  ].forEach(([mx, my]) => {
    ctx.beginPath();
    ctx.moveTo(mx, my);
    ctx.lineTo(mx + 42, my + 8);
    ctx.lineTo(mx, my + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  });

  // Billowing woodcut cream square sails with sepia rib shading
  const drawSail = (x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = "#F5EBD4";
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x + w / 2, y);
    ctx.quadraticCurveTo(x + w * 0.68, y + h * 0.5, x + w / 2, y + h);
    ctx.lineTo(x - w / 2, y + h);
    ctx.quadraticCurveTo(x - w * 0.34, y + h * 0.5, x - w / 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Subtle woodcut hatch shading along left crease of sail
    ctx.strokeStyle = "rgba(38,24,12,0.35)";
    ctx.lineWidth = 2;
    for (let s = 1; s <= 4; s++) {
      ctx.beginPath();
      ctx.moveTo(x - w * 0.42, y + (s / 5) * h);
      ctx.lineTo(x - w * 0.1, y + (s / 5) * h);
      ctx.stroke();
    }
  };
  drawSail(152, 134, 72, 68);
  drawSail(228, 98, 86, 76);
  drawSail(234, 182, 98, 72);

  // Carved dark timber galleon hull with plank hatching & portholes
  ctx.fillStyle = "#6B4A31";
  ctx.strokeStyle = ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(74, 260);
  ctx.lineTo(118, 272);
  ctx.lineTo(256, 272);
  ctx.lineTo(318, 248);
  ctx.lineTo(286, 330);
  ctx.lineTo(106, 330);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Horizontal hull plank lines
  ctx.lineWidth = 2.4;
  for (let py = 286; py <= 318; py += 12) {
    ctx.beginPath();
    ctx.moveTo(92, py);
    ctx.lineTo(298, py);
    ctx.stroke();
  }
  // Tiny cannon portholes
  ctx.fillStyle = "#1E140B";
  for (let px = 134; px <= 254; px += 30) {
    ctx.fillRect(px, 288, 10, 10);
  }

  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({
    map: texture,
    alphaTest: 0.45,
    roughness: 0.94,
    bumpMap,
    bumpScale: 0.055,
    side: THREE.DoubleSide,
  });

  const geo = new THREE.PlaneGeometry(3.0, 3.0);
  geo.translate(0, 1.45, 0);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const hingeGroup = new THREE.Group();
  hingeGroup.add(mesh);
  return { hingeGroup, texture };
}

/**
 * Vintage Engraved Parchment Cloud Cutout (2 stacked sepia-hatched layers!)
 */
export function createPopUpCloud(palette: CardstockPalette, scale = 1): THREE.Group {
  const group = new THREE.Group();
  const s = scale;

  const shape = new THREE.Shape();
  shape.moveTo(-1.5 * s, 0);
  shape.lineTo(1.5 * s, 0);
  shape.quadraticCurveTo(1.7 * s, 0.45 * s, 1.25 * s, 0.72 * s);
  shape.quadraticCurveTo(1.15 * s, 1.25 * s, 0.58 * s, 1.22 * s);
  shape.quadraticCurveTo(0.2 * s, 1.65 * s, -0.36 * s, 1.28 * s);
  shape.quadraticCurveTo(-0.98 * s, 1.38 * s, -1.18 * s, 0.82 * s);
  shape.quadraticCurveTo(-1.68 * s, 0.62 * s, -1.5 * s, 0);
  shape.closePath();

  const front = createCutoutSheet(
    shape,
    palette.get("#EFE2C6", 0.95, "parchment"),
    palette.edgeMat,
    0.09,
    0.01
  );
  const back = createCutoutSheet(
    shape,
    palette.get("#D4C19D", 0.95, "engraved"),
    palette.edgeMat,
    0.08,
    0.01
  );
  back.scale.set(0.86, 0.86, 1);
  back.position.set(0.3 * s, 0.08 * s, -0.26 * s);

  group.add(back, front);
  return group;
}

/** Slotted-cross antique olive woodcut pine tree */
export function createSlottedPaperTree(
  palette: CardstockPalette,
  height = 1.65,
  color = "#5E734B"
): THREE.Group {
  const group = new THREE.Group();
  const shape = new THREE.Shape();
  const s = height / 1.65;
  shape.moveTo(-0.1 * s, 0);
  shape.lineTo(0.1 * s, 0);
  shape.lineTo(0.1 * s, 0.34 * s);
  shape.lineTo(0.56 * s, 0.34 * s);
  shape.lineTo(0.24 * s, 0.78 * s);
  shape.lineTo(0.46 * s, 0.78 * s);
  shape.lineTo(0.18 * s, 1.18 * s);
  shape.lineTo(0.34 * s, 1.18 * s);
  shape.lineTo(0, 1.65 * s);
  shape.lineTo(-0.34 * s, 1.18 * s);
  shape.lineTo(-0.18 * s, 1.18 * s);
  shape.lineTo(-0.46 * s, 0.78 * s);
  shape.lineTo(-0.24 * s, 0.78 * s);
  shape.lineTo(-0.56 * s, 0.34 * s);
  shape.lineTo(-0.1 * s, 0.34 * s);
  shape.closePath();

  const mat = palette.get(color, 0.94, "engraved");
  const a = createCutoutSheet(shape, mat, palette.edgeMat, 0.08, 0.01);
  const b = createCutoutSheet(shape, mat, palette.edgeMat, 0.08, 0.01);
  b.rotation.y = Math.PI / 2;

  const tab = createFoldedBox(0.34 * s, 0.03, 0.34 * s, palette.edgeMat);
  group.add(tab, a, b);
  return group;
}

/**
 * 3D Papercraft Tropical Palm Tree (Pohon Kelapa):
 * - Gracefully curving segmented timber cardstock trunk
 * - Cluster of 3 coconuts tucked beneath the crown
 * - 6–7 hand-cut arching cardstock palm fronds with pale deckle paper rims!
 */
export function createPapercraftPalmTree(
  palette: CardstockPalette,
  options?: {
    height?: number;
    lean?: number;
    yaw?: number;
    leafColor?: string;
    leafHighlight?: string;
  }
): THREE.Group {
  const height = options?.height ?? 2.05;
  const lean = options?.lean ?? 0.36;
  const yaw = options?.yaw ?? 0;
  const leafColor = options?.leafColor ?? "#547743";
  const leafHighlight = options?.leafHighlight ?? "#6D9153";

  const s = height / 2.05;
  const group = new THREE.Group();
  group.rotation.y = yaw;

  const trunkMat = palette.get("#85603E", 0.94, "timber");
  const trunkRingMat = palette.get("#6B4B2E", 0.94, "timber");
  const coconutMat = palette.get("#573820", 0.92, "engraved");
  const frondMatA = palette.get(leafColor, 0.92, "engraved");
  const frondMatB = palette.get(leafHighlight, 0.92, "engraved");

  // Small parchment paper mounting tab at base
  const baseTab = createFoldedBox(0.32 * s, 0.03, 0.32 * s, palette.edgeMat);
  group.add(baseTab);

  // Curved segmented trunk rising gracefully to the crown
  const segCount = 6;
  const segH = (1.82 * s) / segCount;
  let curX = 0;
  let curY = 0;
  for (let i = 0; i < segCount; i++) {
    const t = i / (segCount - 1);
    const rBot = (0.145 - t * 0.055) * s;
    const rTop = (0.132 - t * 0.052) * s;
    const tilt = lean * (0.35 + t * 0.85);

    const segGeo = new THREE.CylinderGeometry(rTop, rBot, segH * 1.12, 7);
    segGeo.translate(0, segH * 0.5, 0);
    const seg = new THREE.Mesh(segGeo, i % 2 === 0 ? trunkMat : trunkRingMat);
    seg.position.set(curX, curY, 0);
    seg.rotation.z = -tilt;
    seg.castShadow = true;
    seg.receiveShadow = true;
    group.add(seg);

    curX += Math.sin(tilt) * segH;
    curY += Math.cos(tilt) * segH;
  }

  // Crown group anchored right at the top of the curved trunk
  const crown = new THREE.Group();
  crown.position.set(curX, curY, 0);
  crown.rotation.z = -lean * 0.35;

  // 3 tiny papercraft coconuts nestled under the fronds
  const cocoGeo = new THREE.SphereGeometry(0.115 * s, 8, 7);
  [
    [0.1 * s, -0.06 * s, 0.08 * s],
    [-0.1 * s, -0.08 * s, 0.05 * s],
    [0.01 * s, -0.07 * s, -0.11 * s],
  ].forEach(([cx, cy, cz]) => {
    const coco = new THREE.Mesh(cocoGeo, coconutMat);
    coco.position.set(cx, cy, cz);
    coco.castShadow = true;
    crown.add(coco);
  });

  // Hand-cut serrated arching cardstock palm frond silhouette
  const frondShape = new THREE.Shape();
  frondShape.moveTo(0, 0);
  frondShape.quadraticCurveTo(0.28 * s, 0.36 * s, 0.62 * s, 0.34 * s);
  frondShape.lineTo(0.56 * s, 0.23 * s);
  frondShape.lineTo(0.84 * s, 0.25 * s);
  frondShape.lineTo(0.76 * s, 0.14 * s);
  frondShape.lineTo(1.12 * s, 0.04 * s);
  frondShape.quadraticCurveTo(1.26 * s, -0.09 * s, 1.32 * s, -0.24 * s);
  frondShape.quadraticCurveTo(1.06 * s, -0.16 * s, 0.84 * s, -0.06 * s);
  frondShape.lineTo(0.78 * s, -0.12 * s);
  frondShape.lineTo(0.55 * s, 0.01 * s);
  frondShape.lineTo(0.44 * s, -0.04 * s);
  frondShape.quadraticCurveTo(0.2 * s, 0.08 * s, 0, -0.04 * s);
  frondShape.closePath();

  const frondCount = 7;
  for (let f = 0; f < frondCount; f++) {
    const angleY = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.14;
    const frondWrap = new THREE.Group();
    frondWrap.rotation.y = angleY;
    frondWrap.rotation.z = f % 2 === 0 ? 0.12 : -0.08;

    const frond = createCutoutSheet(
      frondShape,
      f % 2 === 0 ? frondMatA : frondMatB,
      palette.edgeMat,
      0.045 * s,
      0.006 * s
    );
    // Slightly twist each frond so it catches warm golden sunlight cleanly from every angle!
    frond.rotation.x = 0.22;
    frondWrap.add(frond);
    crown.add(frondWrap);
  }

  group.add(crown);
  return group;
}

/** Slotted-cross antique etched desert cactus */
export function createSlottedPaperCactus(
  palette: CardstockPalette,
  height = 1.6,
  color = "#5C754A"
): THREE.Group {
  const group = new THREE.Group();
  const s = height / 1.6;
  const shape = new THREE.Shape();
  shape.moveTo(-0.14 * s, 0);
  shape.lineTo(0.14 * s, 0);
  shape.lineTo(0.14 * s, 0.62 * s);
  shape.lineTo(0.34 * s, 0.62 * s);
  shape.lineTo(0.42 * s, 0.7 * s);
  shape.lineTo(0.42 * s, 1.14 * s);
  shape.lineTo(0.28 * s, 1.18 * s);
  shape.lineTo(0.24 * s, 0.78 * s);
  shape.lineTo(0.14 * s, 0.78 * s);
  shape.lineTo(0.14 * s, 1.54 * s);
  shape.lineTo(0, 1.62 * s);
  shape.lineTo(-0.14 * s, 1.54 * s);
  shape.lineTo(-0.14 * s, 0.96 * s);
  shape.lineTo(-0.26 * s, 0.96 * s);
  shape.lineTo(-0.28 * s, 1.28 * s);
  shape.lineTo(-0.42 * s, 1.24 * s);
  shape.lineTo(-0.42 * s, 0.84 * s);
  shape.lineTo(-0.32 * s, 0.78 * s);
  shape.lineTo(-0.14 * s, 0.78 * s);
  shape.closePath();

  const mat = palette.get(color, 0.94, "engraved");
  const a = createCutoutSheet(shape, mat, palette.edgeMat, 0.085, 0.01);
  const b = createCutoutSheet(shape, mat, palette.edgeMat, 0.085, 0.01);
  b.rotation.y = Math.PI / 2;

  const tab = createFoldedBox(0.32 * s, 0.03, 0.32 * s, palette.edgeMat);
  group.add(tab, a, b);
  return group;
}

/**
 * Medieval Italic Serif Parchment Banner Signpost (like Silverleaf / Eldermist labels!)
 */
export function createPrintedSignpost(
  text: string,
  accentHex: string,
  palette: CardstockPalette
): THREE.Group {
  const group = new THREE.Group();

  const postL = createFoldedBox(0.08, 0.82, 0.08, palette.get("#5A422B", 0.94, "timber"));
  postL.position.set(-0.98, 0, 0);
  const postR = createFoldedBox(0.08, 0.82, 0.08, palette.get("#5A422B", 0.94, "timber"));
  postR.position.set(0.98, 0, 0);

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#EFE1C4";
  ctx.fillRect(0, 0, 512, 160);

  // Double antique sepia ink cartouche frame
  ctx.strokeStyle = "#2A1C10";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 144);
  ctx.lineWidth = 2;
  ctx.strokeRect(18, 18, 476, 124);

  // Left wax-color ribbon
  ctx.fillStyle = accentHex;
  ctx.fillRect(18, 18, 22, 124);

  // Clean centered upright engraved serif title (no Live/Soon badge clutter!)
  ctx.fillStyle = "#1B1007";
  ctx.font = "700 40px 'Palatino Linotype', 'Book Antiqua', Georgia, serif";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 56, 82);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const frontMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.94,
    metalness: 0.0,
  });
  const backMat = palette.get("#DECBA6", 0.95, "parchment");

  const boardGeo = new THREE.BoxGeometry(3.15, 0.96, 0.11);
  const board = new THREE.Mesh(boardGeo, [
    palette.edgeMat,
    palette.edgeMat,
    palette.edgeMat,
    palette.edgeMat,
    frontMat,
    backMat,
  ]);
  board.position.set(0, 0.95, 0);
  board.castShadow = true;
  board.receiveShadow = true;

  const baseTab = createFoldedBox(2.25, 0.035, 0.45, palette.edgeMat);
  group.add(baseTab, postL, postR, board);
  return group;
}

/**
 * Folded Tea-Stained Vellum Origami Paper Airplane with crimson wax-seal wing stripe!
 */
export function createOrigamiPaperPlane(palette: CardstockPalette): THREE.Group {
  const group = new THREE.Group();

  const makeFacet = (pts: number[], mat: THREE.Material) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    const uvs: number[] = [];
    for (let i = 0; i < pts.length; i += 3) {
      uvs.push((pts[i] + 1) * 0.5, (pts[i + 2] + 1.25) * 0.45);
    }
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  const vellumTop = palette.get("#F3E6C8", 0.92, "parchment");
  const vellumInner = palette.get("#D8C39C", 0.94, "parchment");
  const waxRed = palette.get("#9E2E26", 0.92, "engraved");

  group.add(
    makeFacet([0, 0.06, -1.25, -0.96, 0.17, 0.88, -0.17, 0.06, 0.64], vellumTop),
    makeFacet([0, 0.06, -1.25, 0.17, 0.06, 0.64, 0.96, 0.17, 0.88], vellumTop),
    makeFacet([0, 0.06, -1.25, -0.17, 0.06, 0.64, 0, -0.34, 0.5], vellumInner),
    makeFacet([0, 0.06, -1.25, 0, -0.34, 0.5, 0.17, 0.06, 0.64], vellumInner),
    makeFacet([0.04, 0.075, -1.05, 0.22, 0.075, 0.64, 0.42, 0.105, 0.72], waxRed)
  );

  return group;
}
