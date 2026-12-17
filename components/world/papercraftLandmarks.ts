import * as THREE from "three";
import type { WorldLandmark } from "@/data/world-landmarks";
import {
  CardstockPalette,
  createCardstockIslandLayer,
  createCutoutSheet,
  createFoldedBox,
  createPapercraftPalmTree,
  createPrintedSignpost,
  createSlottedPaperCactus,
  createSlottedPaperTree,
} from "./papercraftUtils";

export interface BuiltLandmarkRig {
  landmark: WorldLandmark;
  root: THREE.Group;
  /** Hinged pop-up group that unfolds from flat (-PI/2) to upright (0) */
  hingeGroup: THREE.Group;
  /** Optional signpost hinge that tilts gently on approach */
  signGroup: THREE.Group;
  /** Animated sub-parts (e.g. PDF mill wheel, steam ribbon) */
  spinners: THREE.Object3D[];
  /** Selection paper ring on ground that pops when plane approaches */
  ringMesh: THREE.Mesh;
  /** Invisible hitbox cylinder for effortless Raycaster clicking */
  hitMesh: THREE.Mesh;
}

/** Organic polygon generator for stacked cardstock island terraces */
function makeIslandPoly(rx: number, rz: number, seed: number, steps = 14): Array<[number, number]> {
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const jitter =
      1 +
      Math.sin(a * 3 + seed) * 0.1 +
      Math.cos(a * 5 - seed * 1.4) * 0.06;
    pts.push([Math.cos(a) * rx * jitter, Math.sin(a) * rz * jitter]);
  }
  return pts;
}

/** Small canvas texture with horizontal typed lines (for typewriter sheet & diner receipt) */
function createPrintedPaperSheetMat(
  lines: number,
  bgHex: string,
  inkHex: string,
  headerColor?: string
): THREE.MeshStandardMaterial {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 256, 320);

  if (headerColor) {
    ctx.fillStyle = headerColor;
    ctx.fillRect(24, 24, 208, 28);
  }

  ctx.fillStyle = inkHex;
  const startY = headerColor ? 74 : 38;
  for (let i = 0; i < lines; i++) {
    const y = startY + i * 24;
    if (y > 290) break;
    const w = i % 3 === 2 ? 120 : 185 - (i % 2) * 28;
    ctx.fillRect(28, y, w, 7);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
}

/** 1. TYPE-O-MATIC ISLE: 3D Folded Olive Typewriter + Standing Typed Page + Pine Trees */
function buildTypewriterModel(palette: CardstockPalette): THREE.Group {
  const g = new THREE.Group();

  const oliveDark = palette.get("#465D40");
  const oliveMid = palette.get("#5B7753");
  const oliveLight = palette.get("#749169");
  const charcoal = palette.get("#2E312E");
  const cream = palette.get("#FAF5E8");

  // Main folded trapezoidal typewriter body (layered stepped cardstock)
  const baseBody = createFoldedBox(2.5, 0.72, 2.05, oliveDark, palette.edgeMat);
  g.add(baseBody);

  const upperBack = createFoldedBox(2.35, 0.65, 1.05, oliveMid, palette.edgeMat);
  upperBack.position.set(0, 0.68, -0.45);
  g.add(upperBack);

  // Sloped front keyboard deck
  const keyDeck = createFoldedBox(2.2, 0.14, 1.02, charcoal);
  keyDeck.position.set(0, 0.64, 0.42);
  keyDeck.rotation.x = 0.24;
  g.add(keyDeck);

  // 3 rows of tiny round cardstock keys
  const keyGeo = new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10);
  for (let row = 0; row < 3; row++) {
    const cols = row === 2 ? 6 : 7;
    for (let c = 0; c < cols; c++) {
      const key = new THREE.Mesh(keyGeo, cream);
      key.position.set(
        (c - (cols - 1) / 2) * 0.27,
        0.78 - row * 0.06,
        0.16 + row * 0.27
      );
      key.castShadow = true;
      g.add(key);
    }
  }
  // Spacebar
  const spacebar = createFoldedBox(1.1, 0.08, 0.16, charcoal);
  spacebar.position.set(0, 0.56, 0.96);
  g.add(spacebar);

  // Cylindrical paper roller platen + side knobs
  const platenGeo = new THREE.CylinderGeometry(0.24, 0.24, 2.55, 14);
  platenGeo.rotateZ(Math.PI / 2);
  const platen = new THREE.Mesh(platenGeo, charcoal);
  platen.position.set(0, 1.48, -0.45);
  platen.castShadow = true;
  g.add(platen);

  const knobGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.18, 12);
  knobGeo.rotateZ(Math.PI / 2);
  const knobL = new THREE.Mesh(knobGeo, oliveLight);
  knobL.position.set(-1.38, 1.48, -0.45);
  const knobR = new THREE.Mesh(knobGeo, oliveLight);
  knobR.position.set(1.38, 1.48, -0.45);
  g.add(knobL, knobR);

  // Standing printed sheet of paper rising out of the roller (bent slightly forward like real paper!)
  const pageMat = createPrintedPaperSheetMat(7, "#FBF7EC", "#3A4238", "#5B7753");
  const pageGeo = new THREE.BoxGeometry(1.62, 1.85, 0.045);
  pageGeo.translate(0, 0.92, 0);
  const page = new THREE.Mesh(pageGeo, [
    palette.edgeMat,
    palette.edgeMat,
    palette.edgeMat,
    palette.edgeMat,
    pageMat,
    cream,
  ]);
  page.position.set(0, 1.5, -0.52);
  page.rotation.x = -0.18;
  page.castShadow = true;
  page.receiveShadow = true;
  g.add(page);

  // Decorative brass/cream paper return lever
  const lever = createFoldedBox(0.55, 0.06, 0.08, cream);
  lever.position.set(-1.28, 1.72, -0.25);
  lever.rotation.z = 0.22;
  g.add(lever);

  // Surrounding slotted-cross cardstock pine trees
  const t1 = createSlottedPaperTree(palette, 1.6, "#4E7147");
  t1.position.set(-2.3, 0, -1.1);
  const t2 = createSlottedPaperTree(palette, 1.25, "#678B5B");
  t2.position.set(2.25, 0, -0.9);
  const t3 = createSlottedPaperTree(palette, 1.05, "#3E5D39");
  t3.position.set(-2.05, 0, 1.05);
  g.add(t1, t2, t3);

  return g;
}

/** 2. SPLIT BILL DINER: 3D Folded Café Striped Awning + Coffee Cup + Accordion Receipt */
function buildSplitBillModel(palette: CardstockPalette): THREE.Group {
  const g = new THREE.Group();

  const cream = palette.get("#FAF3E3");
  const coral = palette.get("#D45F41");
  const mustard = palette.get("#E2A84B");
  const espresso = palette.get("#3B2C24");
  const wood = palette.get("#9E6B47");

  // Folded café counter booth
  const booth = createFoldedBox(2.6, 1.35, 1.75, cream, palette.edgeMat);
  booth.position.set(-0.35, 0, -0.4);
  g.add(booth);

  // Recessed service window cutout
  const win = createFoldedBox(1.8, 0.68, 0.14, espresso);
  win.position.set(-0.35, 0.48, 0.44);
  g.add(win);

  // Wooden folded counter ledge
  const ledge = createFoldedBox(2.2, 0.1, 0.44, wood);
  ledge.position.set(-0.35, 0.44, 0.56);
  g.add(ledge);

  // Pleated red-and-cream striped cardstock awning!
  const awningGroup = new THREE.Group();
  awningGroup.position.set(-0.35, 1.44, 0.25);
  awningGroup.rotation.x = 0.36;
  for (let i = 0; i < 6; i++) {
    const stripe = createFoldedBox(0.45, 0.08, 1.1, i % 2 === 0 ? coral : cream);
    stripe.position.set((i - 2.5) * 0.45, 0, 0.35);
    awningGroup.add(stripe);
  }
  g.add(awningGroup);

  // Oversized 3D folded paper coffee cup sitting on the roof / side
  const cupGroup = new THREE.Group();
  cupGroup.position.set(-0.35, 1.38, -0.45);
  const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.54, 0.08, 14), cream);
  saucer.castShadow = true;
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.38, 0.72, 12), mustard);
  cup.position.y = 0.4;
  cup.castShadow = true;
  const coffeeTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 12), espresso);
  coffeeTop.position.y = 0.75;
  // Folded cardstock curly steam cutout rising from the cup
  const steamShape = new THREE.Shape();
  steamShape.moveTo(-0.06, 0);
  steamShape.quadraticCurveTo(0.2, 0.32, -0.06, 0.62);
  steamShape.quadraticCurveTo(-0.24, 0.92, 0.04, 1.2);
  steamShape.lineTo(0.14, 1.12);
  steamShape.quadraticCurveTo(-0.08, 0.88, 0.08, 0.62);
  steamShape.quadraticCurveTo(0.32, 0.32, 0.06, 0);
  steamShape.closePath();
  const steam = createCutoutSheet(steamShape, cream, palette.edgeMat, 0.06, 0.006);
  steam.position.set(0, 0.8, 0);
  cupGroup.add(saucer, cup, coffeeTop, steam);
  g.add(cupGroup);

  // Accordion zig-zag folded paper diner receipt standing beside the café!
  const receiptMat = createPrintedPaperSheetMat(8, "#FBF8F0", "#4A423B", "#D45F41");
  const receiptGroup = new THREE.Group();
  receiptGroup.position.set(1.75, 0, 0.15);
  receiptGroup.rotation.y = -0.35;
  for (let seg = 0; seg < 3; seg++) {
    const fold = new THREE.Mesh(
      new THREE.BoxGeometry(1.05, 0.72, 0.045),
      [palette.edgeMat, palette.edgeMat, palette.edgeMat, palette.edgeMat, receiptMat, cream]
    );
    fold.position.set(0, 0.36 + seg * 0.64, seg % 2 === 0 ? 0.08 : -0.08);
    fold.rotation.x = seg % 2 === 0 ? -0.22 : 0.22;
    fold.castShadow = true;
    fold.receiveShadow = true;
    receiptGroup.add(fold);
  }
  g.add(receiptGroup);

  // Small slotted olive bushes
  const b1 = createSlottedPaperTree(palette, 1.0, "#75925B");
  b1.position.set(-2.25, 0, 0.4);
  g.add(b1);

  return g;
}

/** Crisp printed PDF document front-face texture with bold crimson PDF banner & sepia lines */
function createPdfDocumentFaceMat(): THREE.MeshStandardMaterial {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 320;
  const ctx = canvas.getContext("2d")!;

  // Warm parchment paper sheet
  ctx.fillStyle = "#F5ECDA";
  ctx.fillRect(0, 0, 256, 320);

  // Subtle inner sepia border
  ctx.strokeStyle = "rgba(44, 28, 14, 0.35)";
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 236, 300);

  // Dog-ear top-right fold triangle shadow
  ctx.fillStyle = "#D8C5A2";
  ctx.beginPath();
  ctx.moveTo(192, 0);
  ctx.lineTo(256, 64);
  ctx.lineTo(192, 64);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#3A2616";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Bold Venetian Crimson PDF Banner Badge
  ctx.fillStyle = "#A92D26";
  ctx.fillRect(20, 82, 216, 78);
  ctx.strokeStyle = "#2E1912";
  ctx.lineWidth = 3;
  ctx.strokeRect(20, 82, 216, 78);

  ctx.fillStyle = "#FAF2DF";
  ctx.font = "900 54px 'Palatino Linotype', Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("PDF", 128, 123);

  // Printed document text lines below the PDF ribbon
  ctx.fillStyle = "#3A2B1D";
  const widths = [176, 152, 184, 136, 168];
  widths.forEach((w, i) => {
    ctx.fillRect(34, 184 + i * 22, w, 7);
  });

  // Small crimson wax seal dot in bottom right
  ctx.fillStyle = "#A92D26";
  ctx.beginPath();
  ctx.arc(204, 282, 14, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });
}

/** 3. PAPERPRESS PDF MILL: 3D Gutenberg Screw Paper Press + Giant Folded PDF Document + Rubber Stamp */
function buildPdfMillModel(palette: CardstockPalette, spinners: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();

  const crimson = palette.get("#A92D26", 0.92, "engraved");
  const cream = palette.get("#F3E8D2", 0.94, "parchment");
  const iron = palette.get("#323438", 0.9, "engraved");
  const timber = palette.get("#6B4A2E", 0.93, "timber");
  const brass = palette.get("#C29547", 0.88, "engraved");

  // --- A. 3D MECHANICAL SCREW PAPER PRESS (Left-Center) ---
  const pressGroup = new THREE.Group();
  pressGroup.position.set(-0.78, 0, -0.18);
  pressGroup.rotation.y = 0.16;

  // Heavy press bed table
  const pressBed = createFoldedBox(2.25, 0.42, 1.55, timber, palette.edgeMat);
  pressGroup.add(pressBed);

  // Freshly pressed stack of parchment sheets sitting on the press bed
  for (let i = 0; i < 4; i++) {
    const ream = createFoldedBox(1.38, 0.09, 1.12, cream, palette.edgeMat);
    ream.position.set(0, 0.42 + i * 0.095, 0.04);
    ream.rotation.y = (i - 1.5) * 0.04;
    pressGroup.add(ream);
  }

  // Two vertical iron/timber press frame pillars + heavy top crossbeam
  const postL = createFoldedBox(0.24, 2.25, 0.28, iron, palette.edgeMat);
  postL.position.set(-0.92, 0.4, 0);
  const postR = createFoldedBox(0.24, 2.25, 0.28, iron, palette.edgeMat);
  postR.position.set(0.92, 0.4, 0);
  const topBeam = createFoldedBox(2.3, 0.3, 0.4, timber, palette.edgeMat);
  topBeam.position.set(0, 2.48, 0);
  pressGroup.add(postL, postR, topBeam);

  // Crimson pressing platen plate hovering directly onto the paper stack
  const platenPlate = createFoldedBox(1.5, 0.18, 1.18, crimson, palette.edgeMat);
  platenPlate.position.set(0, 1.05, 0.04);
  pressGroup.add(platenPlate);

  // Vertical threaded brass press screw shaft
  const screwShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.85, 12), brass);
  screwShaft.position.set(0, 2.1, 0.02);
  screwShaft.castShadow = true;
  pressGroup.add(screwShaft);

  // Spinning horizontal press flywheel / cross-handle bar on top of the screw!
  // Wrapped with rotation.x = PI/2 so animating sp.rotation.z spins the wheel horizontally!
  const wheelTiltWrap = new THREE.Group();
  wheelTiltWrap.position.set(0, 3.02, 0.02);
  wheelTiltWrap.rotation.x = Math.PI / 2;

  const wheelSpinner = new THREE.Group();
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.075, 8, 20), crimson);
  wheelRim.castShadow = true;
  const barA = createFoldedBox(1.65, 0.1, 0.1, iron);
  barA.position.y = -0.05;
  const barB = createFoldedBox(0.1, 1.65, 0.1, iron);
  barB.position.y = -0.825;
  const knobGeo = new THREE.SphereGeometry(0.14, 10, 10);
  [
    [0.86, 0, 0],
    [-0.86, 0, 0],
    [0, 0.86, 0],
    [0, -0.86, 0],
  ].forEach(([kx, ky, kz]) => {
    const k = new THREE.Mesh(knobGeo, brass);
    k.position.set(kx, ky, kz);
    k.castShadow = true;
    wheelSpinner.add(k);
  });
  wheelSpinner.add(wheelRim, barA, barB);
  spinners.push(wheelSpinner);
  wheelTiltWrap.add(wheelSpinner);
  pressGroup.add(wheelTiltWrap);

  g.add(pressGroup);

  // --- B. GIANT STANDING FOLDED "PDF" DOCUMENT STANDEE (Right-Center) ---
  const pdfDocGroup = new THREE.Group();
  pdfDocGroup.position.set(1.38, 0, 0.15);
  pdfDocGroup.rotation.y = -0.26;

  // Back backing sheets fanned behind the main PDF page for stacked depth
  const backSheet = createFoldedBox(1.42, 1.88, 0.06, cream, palette.edgeMat);
  backSheet.position.set(0.16, 0, -0.14);
  backSheet.rotation.z = -0.08;
  pdfDocGroup.add(backSheet);

  // Main printed PDF front standee
  const pdfMat = createPdfDocumentFaceMat();
  const pdfBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 2.02, 0.09),
    [palette.edgeMat, palette.edgeMat, palette.edgeMat, palette.edgeMat, pdfMat, cream]
  );
  pdfBoard.position.set(0, 1.02, 0);
  pdfBoard.rotation.x = -0.1; // tilted gently up toward camera so "PDF" reads crystal clear!
  pdfBoard.castShadow = true;
  pdfBoard.receiveShadow = true;
  pdfDocGroup.add(pdfBoard);

  // Bold crimson binder clip clamped at top of PDF page
  const clip = createFoldedBox(0.38, 0.24, 0.18, iron);
  clip.position.set(-0.22, 1.98, -0.1);
  pdfDocGroup.add(clip);

  g.add(pdfDocGroup);

  // --- C. CLASSIC WOODEN RUBBER STAMP (Front-Left) ---
  const stampGroup = new THREE.Group();
  stampGroup.position.set(-2.05, 0, 0.88);
  stampGroup.rotation.y = 0.4;
  const stampPad = createFoldedBox(0.72, 0.12, 0.46, crimson);
  const stampBlock = createFoldedBox(0.76, 0.18, 0.5, timber, palette.edgeMat);
  stampBlock.position.y = 0.12;
  const stampNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.42, 10), timber);
  stampNeck.position.y = 0.5;
  stampNeck.castShadow = true;
  const stampKnob = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), timber);
  stampKnob.position.y = 0.78;
  stampKnob.castShadow = true;
  stampGroup.add(stampPad, stampBlock, stampNeck, stampKnob);
  g.add(stampGroup);

  // --- D. ALPINE SLOTTED-CROSS PAPERCRAFT PINE TREES (Pohon Pinus framing PaperPress Mill) ---
  const pine1 = createSlottedPaperTree(palette, 1.85, "#466741");
  pine1.position.set(-2.3, 0, -0.95);
  const pine2 = createSlottedPaperTree(palette, 1.48, "#5D8052");
  pine2.position.set(0.45, 0, -1.4);
  const pine3 = createSlottedPaperTree(palette, 1.68, "#3B5A37");
  pine3.position.set(2.38, 0, -0.72);
  const pine4 = createSlottedPaperTree(palette, 1.18, "#6A8C5B");
  pine4.position.set(2.35, 0, 0.85);
  g.add(pine1, pine2, pine3, pine4);

  return g;
}

/** 4. CUTOUT STUDIO: 3D Folded Easel + Pop-Up Cutout Frame + Giant Crossed Craft Scissors */
function buildCutoutStudioModel(palette: CardstockPalette): THREE.Group {
  const g = new THREE.Group();

  const cobalt = palette.get("#356E96");
  const cyan = palette.get("#74B3C4");
  const cream = palette.get("#FAF5E8");
  const kraft = palette.get("#C69968");
  const steel = palette.get("#525B63");
  const coral = palette.get("#D96B4A");

  // Folded A-frame artist easel holding a layered pop-up photo frame
  const easel = new THREE.Group();
  easel.position.set(-0.55, 0, -0.3);
  easel.rotation.y = 0.22;

  const legL = createFoldedBox(0.12, 2.25, 0.12, kraft);
  legL.position.set(-0.62, 0, 0.15);
  legL.rotation.z = -0.12;
  legL.rotation.x = -0.14;
  const legR = createFoldedBox(0.12, 2.25, 0.12, kraft);
  legR.position.set(0.62, 0, 0.15);
  legR.rotation.z = 0.12;
  legR.rotation.x = -0.14;
  const legBack = createFoldedBox(0.12, 2.05, 0.12, kraft);
  legBack.position.set(0, 0, -0.68);
  legBack.rotation.x = 0.34;
  const tray = createFoldedBox(1.85, 0.12, 0.26, kraft);
  tray.position.set(0, 0.68, 0.2);

  // Polaroid cutout frame with checkered transparency canvas + layered pop-up silhouette
  const checkCanvas = document.createElement("canvas");
  checkCanvas.width = 256;
  checkCanvas.height = 256;
  const ctx = checkCanvas.getContext("2d")!;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#EFECE4" : "#D3DCE0";
      ctx.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  ctx.strokeStyle = "#356E96";
  ctx.lineWidth = 10;
  ctx.setLineDash([14, 10]);
  ctx.strokeRect(36, 36, 184, 184);
  const checkTex = new THREE.CanvasTexture(checkCanvas);
  checkTex.colorSpace = THREE.SRGBColorSpace;
  const checkMat = new THREE.MeshStandardMaterial({ map: checkTex, roughness: 0.92 });

  const frameBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.72, 1.95, 0.1),
    [palette.edgeMat, palette.edgeMat, palette.edgeMat, palette.edgeMat, checkMat, cream]
  );
  frameBoard.position.set(0, 1.64, 0.08);
  frameBoard.rotation.x = -0.14;
  frameBoard.castShadow = true;

  // Pop-out geometric portrait cutout lifted forward in front of the checkerboard!
  const starShape = new THREE.Shape();
  starShape.moveTo(0, 0.52);
  starShape.lineTo(0.16, 0.16);
  starShape.lineTo(0.54, 0.12);
  starShape.lineTo(0.24, -0.14);
  starShape.lineTo(0.34, -0.52);
  starShape.lineTo(0, -0.3);
  starShape.lineTo(-0.34, -0.52);
  starShape.lineTo(-0.24, -0.14);
  starShape.lineTo(-0.54, 0.12);
  starShape.lineTo(-0.16, 0.16);
  starShape.closePath();
  const popStar = createCutoutSheet(starShape, coral, palette.edgeMat, 0.12, 0.015);
  popStar.position.set(0, 1.66, 0.34);
  popStar.rotation.x = -0.14;

  easel.add(legL, legR, legBack, tray, frameBoard, popStar);
  g.add(easel);

  // Oversized 3D cardstock craft scissors standing upright next to easel!
  const scissorsGroup = new THREE.Group();
  scissorsGroup.position.set(1.5, 0, 0.35);
  scissorsGroup.rotation.y = -0.45;
  const blade1 = createFoldedBox(0.18, 1.85, 0.06, steel, palette.edgeMat);
  blade1.position.set(-0.08, 0.25, 0);
  blade1.rotation.z = -0.22;
  const blade2 = createFoldedBox(0.18, 1.85, 0.06, steel, palette.edgeMat);
  blade2.position.set(0.08, 0.25, 0.07);
  blade2.rotation.z = 0.22;

  const ringGeo = new THREE.TorusGeometry(0.24, 0.065, 8, 16);
  const handle1 = new THREE.Mesh(ringGeo, cobalt);
  handle1.position.set(-0.32, 0.26, 0);
  handle1.castShadow = true;
  const handle2 = new THREE.Mesh(ringGeo, cobalt);
  handle2.position.set(0.32, 0.26, 0.07);
  handle2.castShadow = true;

  scissorsGroup.add(blade1, blade2, handle1, handle2);
  g.add(scissorsGroup);

  // Folded cardstock camera block in front-left
  const camBody = createFoldedBox(0.95, 0.62, 0.52, cobalt, palette.edgeMat);
  camBody.position.set(-1.95, 0, 0.85);
  camBody.rotation.y = 0.45;
  const camLens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.26, 12).rotateX(Math.PI / 2),
    steel
  );
  camLens.position.set(0, 0.31, 0.32);
  camBody.add(camLens);
  const camFlash = createFoldedBox(0.3, 0.16, 0.26, cyan);
  camFlash.position.set(0, 0.62, 0);
  camBody.add(camFlash);
  g.add(camBody);

  // Coastal papercraft palm trees (Pohon Kelapa) framing Cutout Atelier cleanly
  const palmRight = createPapercraftPalmTree(palette, {
    height: 2.25,
    lean: 0.34,
    yaw: -0.65,
    leafColor: "#4E7442",
    leafHighlight: "#699053",
  });
  palmRight.position.set(2.08, 0, -0.95);

  const palmLeft = createPapercraftPalmTree(palette, {
    height: 1.85,
    lean: 0.36,
    yaw: 2.45,
    leafColor: "#587D47",
    leafHighlight: "#73995B",
  });
  palmLeft.position.set(-2.15, 0, -0.75);

  g.add(palmRight, palmLeft);

  return g;
}

/** 5. DINO ARCADE DUNES: 3D Layered-Cutout Origami T-Rex + Folded Sand Pyramids + Slotted Cacti */
function buildDinoDesertModel(palette: CardstockPalette): THREE.Group {
  const g = new THREE.Group();

  const dinoGreen = palette.get("#527A4E");
  const dinoLight = palette.get("#749B68");
  const duneWarm = palette.get("#DFB572");
  const duneLight = palette.get("#EED198");
  const darkEye = palette.get("#1E241E");

  // Two folded triangular cardstock sand-dune ridges behind the T-Rex
  const dune1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 1.35, 4), duneWarm);
  dune1.position.set(-1.6, 0.67, -1.15);
  dune1.rotation.y = Math.PI / 4 + 0.2;
  dune1.castShadow = true;
  dune1.receiveShadow = true;

  const dune2 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.95, 4), duneLight);
  dune2.position.set(1.55, 0.47, -1.25);
  dune2.rotation.y = Math.PI / 4 - 0.3;
  dune2.castShadow = true;
  dune2.receiveShadow = true;
  g.add(dune1, dune2);

  // Iconic 3D Cutout Cardstock T-Rex Standee (thick layered silhouette with pale cut edges!)
  const trexShape = new THREE.Shape();
  trexShape.moveTo(-0.35, 0);
  trexShape.lineTo(-0.08, 0);
  trexShape.lineTo(-0.08, 0.56);
  trexShape.lineTo(0.24, 0.56);
  trexShape.lineTo(0.24, 0);
  trexShape.lineTo(0.52, 0);
  trexShape.lineTo(0.52, 0.84);
  trexShape.lineTo(0.76, 1.05);
  trexShape.lineTo(0.96, 1.05);
  trexShape.lineTo(0.96, 1.24);
  trexShape.lineTo(0.68, 1.28);
  trexShape.lineTo(0.68, 1.66);
  trexShape.lineTo(1.28, 1.66);
  trexShape.lineTo(1.28, 1.88);
  trexShape.lineTo(0.92, 1.9);
  trexShape.lineTo(1.34, 1.96);
  trexShape.lineTo(1.34, 2.38);
  trexShape.lineTo(0.45, 2.38);
  trexShape.lineTo(0.32, 2.2);
  trexShape.lineTo(0.32, 1.56);
  trexShape.lineTo(-0.22, 1.18);
  trexShape.lineTo(-1.18, 1.12);
  trexShape.lineTo(-1.26, 1.38);
  trexShape.lineTo(-1.44, 1.38);
  trexShape.lineTo(-1.32, 0.88);
  trexShape.lineTo(-0.62, 0.58);
  trexShape.lineTo(-0.35, 0.45);
  trexShape.closePath();

  const trexGroup = new THREE.Group();
  trexGroup.position.set(-0.25, 0, 0.05);
  trexGroup.rotation.y = -0.18;

  const trexMain = createCutoutSheet(trexShape, dinoGreen, palette.edgeMat, 0.24, 0.02);
  // Secondary layered side panel for extra pop-up cardstock relief!
  const trexRelief = createCutoutSheet(trexShape, dinoLight, palette.edgeMat, 0.08, 0.01);
  trexRelief.scale.set(0.84, 0.84, 1);
  trexRelief.position.set(0.05, 0.14, 0.15);

  // Cute square cardstock eye
  const eye = createFoldedBox(0.14, 0.14, 0.34, darkEye);
  eye.position.set(0.66, 2.12, 0);

  // Folded triangular paper kickstand prop behind the standee!
  const strut = createFoldedBox(0.14, 1.05, 0.06, palette.edgeMat);
  strut.position.set(0.1, 0, -0.32);
  strut.rotation.x = 0.34;

  trexGroup.add(trexMain, trexRelief, eye, strut);
  g.add(trexGroup);

  // 3 Slotted-Cross Cardstock Saguaro Cacti!
  const c1 = createSlottedPaperCactus(palette, 1.55, "#5A844F");
  c1.position.set(1.85, 0, 0.35);
  const c2 = createSlottedPaperCactus(palette, 1.12, "#6E995F");
  c2.position.set(-2.05, 0, 0.55);
  const c3 = createSlottedPaperCactus(palette, 0.88, "#4D7344");
  c3.position.set(2.35, 0, -0.45);
  g.add(c1, c2, c3);

  return g;
}

/**
 * Builds a complete interactive 3D Pop-Up Book Landmark Rig:
 * - 3 stacked layered cardstock island terraces with pale cut rims
 * - Hinged pop-up 3D diorama model (folds up out of the flat page on mount!)
 * - Hinged printed cardstock signpost
 * - Subtle ground selection ring + raycast hitbox
 */
export function buildPapercraftLandmark(
  landmark: WorldLandmark,
  palette: CardstockPalette,
  seedIndex: number
): BuiltLandmarkRig {
  const root = new THREE.Group();
  root.position.set(landmark.worldX, 0.02, landmark.worldZ);

  // 4 Layered Tea-Stained Parchment Island Terraces (with burnt-umber rim & pale deckle cut edge!)
  const layerFoam = createCardstockIslandLayer(
    makeIslandPoly(4.45, 3.5, seedIndex * 1.7 + 0.25, 18),
    palette.get("#8B6D4B", 0.96, "parchment"),
    palette.edgeMat,
    0.1
  );
  const layer0 = createCardstockIslandLayer(
    makeIslandPoly(4.0, 3.15, seedIndex * 1.7),
    palette.get("#DFCCA6", 0.95, "parchment"),
    palette.edgeMat,
    0.14
  );
  layer0.position.y = 0.1;

  const layer1 = createCardstockIslandLayer(
    makeIslandPoly(3.45, 2.7, seedIndex * 1.7 + 0.6),
    palette.get(landmark.terraceLight, 0.94, "parchment"),
    palette.edgeMat,
    0.16
  );
  layer1.position.y = 0.24;

  const layer2 = createCardstockIslandLayer(
    makeIslandPoly(2.85, 2.25, seedIndex * 1.7 + 1.2),
    palette.get(landmark.terraceMid, 0.94, "engraved"),
    palette.edgeMat,
    0.18
  );
  layer2.position.y = 0.4;

  root.add(layerFoam, layer0, layer1, layer2);

  // Hinged 3D Diorama Model seated right on top of terrace layer 2 (y = 0.58)
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(0, 0.58, -0.15);

  // Hand-inked antique parchment hillside silhouette flats standing behind each settlement!
  const hillBackShape = new THREE.Shape();
  hillBackShape.moveTo(-2.5, 0);
  hillBackShape.quadraticCurveTo(-1.4, 1.35, -0.35, 0.72);
  hillBackShape.quadraticCurveTo(0.75, 1.55, 1.65, 0.68);
  hillBackShape.quadraticCurveTo(2.15, 0.95, 2.5, 0);
  hillBackShape.closePath();
  const hillBack = createCutoutSheet(
    hillBackShape,
    palette.get("#CBB792", 0.95, "engraved"),
    palette.edgeMat,
    0.09,
    0.012
  );
  hillBack.position.set(0, 0, -1.65);

  const hillMidShape = new THREE.Shape();
  hillMidShape.moveTo(-2.2, 0);
  hillMidShape.quadraticCurveTo(-1.1, 0.95, 0.1, 0.48);
  hillMidShape.quadraticCurveTo(1.2, 1.05, 2.2, 0);
  hillMidShape.closePath();
  const hillMid = createCutoutSheet(
    hillMidShape,
    palette.get("#A39A72", 0.95, "engraved"),
    palette.edgeMat,
    0.09,
    0.012
  );
  hillMid.position.set(0.15, 0, -1.22);
  hingeGroup.add(hillBack, hillMid);

  const spinners: THREE.Object3D[] = [];
  let model: THREE.Group;
  switch (landmark.id) {
    case "typewriter":
      model = buildTypewriterModel(palette);
      break;
    case "split-bill":
      model = buildSplitBillModel(palette);
      break;
    case "pdf-mill":
      model = buildPdfMillModel(palette, spinners);
      break;
    case "bg-remover":
      model = buildCutoutStudioModel(palette);
      break;
    case "dino-desert":
    default:
      model = buildDinoDesertModel(palette);
      break;
  }
  hingeGroup.add(model);
  root.add(hingeGroup);

  // Printed Cardstock Signpost at front edge of island (also hinged!)
  const signGroup = createPrintedSignpost(landmark.name, landmark.accent, palette);
  signGroup.position.set(0, 0.48, 2.42);
  signGroup.rotation.x = -0.16; // tilted slightly up toward the macro camera for crisp readability!
  root.add(signGroup);

  // Paper selection halo ring around the island base (lights up when plane approaches/hovers)
  const ringGeo = new THREE.RingGeometry(4.25, 4.55, 36);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: "#FFFDF7",
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.06;
  root.add(ringMesh);

  // Generous invisible cylinder hitbox for reliable clicking on the 3D island
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(4.2, 4.2, 3.4, 16),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hitMesh.position.y = 1.7;
  hitMesh.userData.landmarkId = landmark.id;
  root.add(hitMesh);

  return {
    landmark,
    root,
    hingeGroup,
    signGroup,
    spinners,
    ringMesh,
    hitMesh,
  };
}

/**
 * Builds the hinged backdrop cross-hatched paper mountain range + 3 subtle layered parchment
 * coastal landmass shelves grounding the northern mountains along the top edge of the chart.
 */
export function buildBookDecorations(palette: CardstockPalette): {
  horizonHinge: THREE.Group;
  northCoastGroup: THREE.Group;
} {
  // Organic wavy medieval northern coastline (bold headlands, coves & tapered ends — never a rectangle!)
  const northCoastGroup = new THREE.Group();
  northCoastGroup.position.set(0, 0.01, 0);

  // Hand-crafted organic northern coastline profile [x, seawardZ] with natural capes, fjords & bays
  // Guaranteed clear of Split Bill Tavern (0,-7.4), Typewriter (-13.2,-5.4), PDF Mill (13.4,-5.0) & waves!
  const BASE_COAST_PROFILE: Array<[number, number]> = [
    [-21.2, -13.45],
    [-20.6, -11.4],
    [-19.2, -10.3], // West cape headland
    [-17.4, -10.85],
    [-15.8, -11.95], // Deep cove north-west of Typewriter
    [-14.1, -11.55],
    [-12.4, -10.55], // Rocky spur
    [-10.6, -11.45],
    [-8.9, -12.15], // Wide fjord bay
    [-7.1, -11.05], // Central-west headland
    [-5.3, -10.65],
    [-3.6, -11.75], // Deep bay behind Split Bill Tavern
    [-1.8, -12.35],
    [0.0, -12.15],
    [2.1, -12.45],
    [3.9, -11.55],
    [5.8, -10.55], // Central-east cape
    [7.7, -11.15],
    [9.4, -12.25], // Eastern cove
    [11.3, -11.4],
    [13.1, -10.45], // Jutting headland
    [15.0, -11.35],
    [16.8, -11.95],
    [18.7, -10.55], // Far-east cape
    [20.4, -11.2],
    [21.2, -13.45],
  ];

  const makeOrganicCoastLayer = (
    insetZ: number,
    insetX: number,
    jitterSeed: number
  ): Array<[number, number]> => {
    const backZ = -13.65;
    const pts: Array<[number, number]> = [];
    // Back northern edge tucked neatly under the map margin
    pts.push([-21.2 + insetX, -backZ]);
    pts.push([21.2 - insetX, -backZ]);
    // Traverse southern wavy coastline right -> left with crisp organic crags
    for (let i = BASE_COAST_PROFILE.length - 1; i >= 0; i--) {
      const [bx, bz] = BASE_COAST_PROFILE[i];
      const clampedX = Math.max(-21.2 + insetX, Math.min(21.2 - insetX, bx));
      const crag =
        Math.sin(i * 1.9 + jitterSeed) * 0.16 + Math.cos(i * 3.1 - jitterSeed) * 0.09;
      // Pull coastline slightly north (more negative Z) for upper terrace layers
      const z = Math.max(backZ + 0.18, bz - insetZ + crag);
      pts.push([clampedX, -z]);
    }
    return pts;
  };

  const coastRim = createCardstockIslandLayer(
    makeOrganicCoastLayer(0.0, 0.0, 0.3),
    palette.get("#8B6D4B", 0.96, "parchment"),
    palette.edgeMat,
    0.09
  );
  const coastParchment = createCardstockIslandLayer(
    makeOrganicCoastLayer(0.45, 0.35, 1.4),
    palette.get("#DFCCA6", 0.95, "parchment"),
    palette.edgeMat,
    0.13
  );
  coastParchment.position.y = 0.09;

  const coastFoothill = createCardstockIslandLayer(
    makeOrganicCoastLayer(0.92, 0.75, 2.6),
    palette.get("#C8B790", 0.95, "engraved"),
    palette.edgeMat,
    0.12
  );
  coastFoothill.position.y = 0.22;

  northCoastGroup.add(coastRim, coastParchment, coastFoothill);

  const horizonHinge = new THREE.Group();
  horizonHinge.position.set(0, 0.34, -13.2);

  // 3 Staggered Depth Rows of Antique Cross-Hatched Medieval Mountain Ranges!
  const rows = [
    {
      z: -0.45,
      peaks: [
        { x: -17.5, w: 6.2, h: 3.9, col: "#B9A685" },
        { x: -11.4, w: 5.8, h: 3.2, col: "#C5B392" },
        { x: -4.8, w: 6.0, h: 3.6, col: "#B5A180" },
        { x: 5.4, w: 6.2, h: 3.7, col: "#BDA988" },
        { x: 11.8, w: 5.6, h: 3.1, col: "#C6B595" },
        { x: 17.6, w: 6.0, h: 4.0, col: "#B39F7E" },
      ],
    },
    {
      z: 0.45,
      peaks: [
        { x: -15.0, w: 5.0, h: 2.5, col: "#CEBD9D" },
        { x: -8.6, w: 5.2, h: 2.3, col: "#C4B18F" },
        { x: 0.2, w: 5.4, h: 2.4, col: "#CCB997" },
        { x: 8.8, w: 5.0, h: 2.5, col: "#C6B392" },
        { x: 15.2, w: 5.2, h: 2.6, col: "#D0BF9E" },
      ],
    },
    {
      z: 1.25,
      peaks: [
        { x: -18.2, w: 4.2, h: 1.5, col: "#74865C" },
        { x: -12.6, w: 4.0, h: 1.4, col: "#819268" },
        { x: -6.2, w: 4.4, h: 1.6, col: "#6E8058" },
        { x: 6.4, w: 4.4, h: 1.5, col: "#7C8D64" },
        { x: 13.0, w: 4.2, h: 1.6, col: "#74865C" },
        { x: 18.2, w: 4.0, h: 1.4, col: "#84956A" },
      ],
    },
  ];

  rows.forEach((row, rIdx) => {
    row.peaks.forEach((pk) => {
      const shape = new THREE.Shape();
      shape.moveTo(-pk.w / 2, 0);
      shape.lineTo(0, pk.h);
      shape.lineTo(pk.w / 2, 0);
      shape.closePath();

      const mtn = createCutoutSheet(
        shape,
        palette.get(pk.col, 0.95, "engraved"),
        palette.edgeMat,
        0.13,
        0.015
      );
      mtn.position.set(pk.x, 0, row.z);
      horizonHinge.add(mtn);

      // Parchment snow-crest highlight on tall back rows
      if (rIdx < 2) {
        const capShape = new THREE.Shape();
        capShape.moveTo(-pk.w * 0.17, pk.h * 0.66);
        capShape.lineTo(0, pk.h);
        capShape.lineTo(pk.w * 0.17, pk.h * 0.66);
        capShape.lineTo(0.12, pk.h * 0.59);
        capShape.lineTo(-0.12, pk.h * 0.62);
        capShape.closePath();
        const cap = createCutoutSheet(
          capShape,
          palette.get("#EFE2C6", 0.95, "parchment"),
          palette.edgeMat,
          0.06,
          0.008
        );
        cap.position.set(pk.x, 0, row.z + 0.09);
        horizonHinge.add(cap);
      }
    });
  });

  return { horizonHinge, northCoastGroup };
}

/**
 * Ultra-smooth feathered 2D light-fan texture for volumetric rotating lighthouse beams:
 * - Zero hard edges along the top, bottom, or sides of the light cone
 * - Gentle cubic axial fade from warm honey gold near the lens to pure transparent mist!
 */
function createBeaconBeamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  const img = ctx.createImageData(w, h);
  const d = img.data;

  for (let y = 0; y < h; y++) {
    // Normalized vertical coordinate (-1..+1), where beam widens gently from x=0 -> x=1
    const vNorm = (y / (h - 1)) * 2 - 1;
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1); // 0 = lantern lens, 1 = far open sea
      // Expanding cone half-width profile along u (narrow at lens, fans out softly!)
      const halfSpan = 0.1 + u * 0.9;
      const crossDist = Math.abs(vNorm) / halfSpan;

      let alpha = 0;
      if (crossDist < 1) {
        // Wide, silky cosine-bell transverse feathering (zero sharp cone borders!)
        const crossFade = Math.pow(Math.cos(crossDist * Math.PI * 0.5), 1.65);
        // Smooth axial falloff dissolving naturally into open sea mist
        const entryFade = Math.min(1, u * 16);
        const axialFade = Math.pow(1 - u, 1.95);
        alpha = crossFade * axialFade * entryFade * 0.42;
      }

      const idx = (y * w + x) * 4;
      d[idx] = 255;
      d[idx + 1] = 212;
      d[idx + 2] = 74;
      d[idx + 3] = Math.round(Math.max(0, Math.min(255, alpha * 255)));
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface LighthouseRig {
  root: THREE.Group;
  hingeGroup: THREE.Group;
  beaconRotor: THREE.Group;
  lanternLight: THREE.PointLight;
  beamTexture: THREE.CanvasTexture;
}

/**
 * 3D Papercraft Medieval Coastal Lighthouse (Mercusuar) with Smooth Rotating Twin Light Beams!
 * Positioned southward at (0.4, 2.35) so its spire stays completely clear of Split Bill Tavern.
 */
export function buildPapercraftLighthouse(palette: CardstockPalette): LighthouseRig {
  const root = new THREE.Group();
  root.position.set(0.4, 0.02, 2.35);

  // 3-layer rocky papercraft islet foundation
  const rockRim = createCardstockIslandLayer(
    makeIslandPoly(2.45, 1.95, 9.2, 14),
    palette.get("#7B654B", 0.96, "parchment"),
    palette.edgeMat,
    0.09
  );
  const sandShelf = createCardstockIslandLayer(
    makeIslandPoly(2.05, 1.65, 9.7, 14),
    palette.get("#DFCCA6", 0.95, "parchment"),
    palette.edgeMat,
    0.13
  );
  sandShelf.position.y = 0.09;

  const cliffTop = createCardstockIslandLayer(
    makeIslandPoly(1.55, 1.25, 10.3, 12),
    palette.get("#B5A385", 0.95, "engraved"),
    palette.edgeMat,
    0.15
  );
  cliffTop.position.y = 0.22;
  root.add(rockRim, sandShelf, cliffTop);

  // Hinged pop-up group (unfolds upright right after the tri-fold map opens!)
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(0, 0.37, 0);

  const creamMat = palette.get("#F3E6CA", 0.92, "parchment");
  const crimsonMat = palette.get("#9E2E26", 0.92, "engraved");
  const stoneMat = palette.get("#857561", 0.94, "engraved");
  const timberMat = palette.get("#6B492D", 0.93, "timber");
  const ironMat = palette.get("#2E2A26", 0.88, "engraved");
  const verdigrisMat = palette.get("#466D62", 0.9, "engraved");

  // Sculpted jagged folded sea-rocks flanking the reef
  const rockA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 0), stoneMat);
  rockA.position.set(-1.3, 0.14, 0.52);
  rockA.scale.set(1.2, 0.72, 0.9);
  rockA.castShadow = true;
  const rockB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), stoneMat);
  rockB.position.set(1.22, 0.1, -0.52);
  rockB.scale.set(1.0, 0.8, 1.15);
  rockB.castShadow = true;
  hingeGroup.add(rockA, rockB);

  // Miniature weathered wooden jetty dock jutting out toward the front-left sea channel
  const jetty = new THREE.Group();
  jetty.position.set(-1.3, -0.1, 1.0);
  jetty.rotation.y = 0.52;
  const deck = createFoldedBox(0.54, 0.07, 1.2, timberMat, palette.edgeMat);
  deck.position.set(0, 0.12, 0.3);
  const p1 = createFoldedBox(0.08, 0.28, 0.08, timberMat);
  p1.position.set(-0.22, -0.04, 0.78);
  const p2 = createFoldedBox(0.08, 0.28, 0.08, timberMat);
  p2.position.set(0.22, -0.04, 0.78);
  jetty.add(deck, p1, p2);
  hingeGroup.add(jetty);

  // Cozy lighthouse keeper's stone cottage tucked beside the tower base
  const cottage = new THREE.Group();
  cottage.position.set(0.74, 0, 0.22);
  cottage.rotation.y = -0.22;
  const cottageWalls = createFoldedBox(0.84, 0.65, 0.7, creamMat, palette.edgeMat);
  const roofGeo = new THREE.ConeGeometry(0.66, 0.42, 4);
  roofGeo.rotateY(Math.PI / 4);
  const cottageRoof = new THREE.Mesh(roofGeo, crimsonMat);
  cottageRoof.position.y = 0.86;
  cottageRoof.castShadow = true;
  const cottageWin = createFoldedBox(0.18, 0.2, 0.05, new THREE.MeshBasicMaterial({ color: "#F7DC94" }));
  cottageWin.position.set(0, 0.28, 0.35);
  cottage.add(cottageWalls, cottageRoof, cottageWin);
  hingeGroup.add(cottage);

  // Tapered Octagonal Striped Medieval Lighthouse Tower (slightly trimmer height for clean sightlines!)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(-0.16, 0, -0.06);
  towerGroup.scale.setScalar(0.9);

  // Stone foundation plinth
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.76, 0.42, 8), stoneMat);
  plinth.position.y = 0.21;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  towerGroup.add(plinth);

  // 4 Alternating Cream & Venetian Crimson Tapered Tower Bands
  const bands: Array<{ y: number; h: number; rBot: number; rTop: number; mat: THREE.Material }> = [
    { y: 0.42, h: 0.68, rBot: 0.63, rTop: 0.56, mat: creamMat },
    { y: 1.1, h: 0.64, rBot: 0.56, rTop: 0.5, mat: crimsonMat },
    { y: 1.74, h: 0.62, rBot: 0.5, rTop: 0.44, mat: creamMat },
    { y: 2.36, h: 0.56, rBot: 0.44, rTop: 0.39, mat: crimsonMat },
  ];
  bands.forEach((b) => {
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(b.rTop, b.rBot, b.h, 8), b.mat);
    seg.position.y = b.y + b.h / 2;
    seg.castShadow = true;
    seg.receiveShadow = true;
    towerGroup.add(seg);
  });

  // Arched wooden entrance door + two small slit windows
  const door = createFoldedBox(0.24, 0.42, 0.08, timberMat);
  door.position.set(0, 0.42, 0.59);
  const winGlowMat = new THREE.MeshBasicMaterial({ color: "#F7DC94" });
  const win1 = createFoldedBox(0.11, 0.2, 0.06, winGlowMat);
  win1.position.set(0, 1.32, 0.52);
  const win2 = createFoldedBox(0.1, 0.18, 0.06, winGlowMat);
  win2.position.set(0, 2.0, 0.46);
  towerGroup.add(door, win1, win2);

  // Corbeled Stone Gallery Deck & Iron Balcony Railing
  const deckRim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.42, 0.16, 8), stoneMat);
  deckRim.position.y = 3.0;
  deckRim.castShadow = true;
  const railRing = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.025, 6, 16), ironMat);
  railRing.rotation.x = Math.PI / 2;
  railRing.position.y = 3.24;
  towerGroup.add(deckRim, railRing);

  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const post = createFoldedBox(0.035, 0.18, 0.035, ironMat);
    post.position.set(Math.cos(a) * 0.51, 3.08, Math.sin(a) * 0.51);
    towerGroup.add(post);
  }

  // Soft Glowing Warm Golden-Yellow Glass Lantern Room + Iron Mullions
  const lanternY = 3.42;
  const glassCoreMat = new THREE.MeshBasicMaterial({ color: "#FFE47A" });
  const glassCore = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.5, 12), glassCoreMat);
  glassCore.position.y = lanternY;
  towerGroup.add(glassCore);

  // Gentle soft warm yellow halo around lantern glass
  const haloMat = new THREE.MeshBasicMaterial({
    color: "#FFC947",
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const haloSphere = new THREE.Mesh(new THREE.SphereGeometry(0.52, 14, 12), haloMat);
  haloSphere.position.y = lanternY;
  towerGroup.add(haloSphere);

  // 4 vertical iron lantern mullions
  for (let m = 0; m < 4; m++) {
    const a = (m / 4) * Math.PI * 2 + Math.PI / 4;
    const mullion = createFoldedBox(0.032, 0.56, 0.032, ironMat);
    mullion.position.set(Math.cos(a) * 0.31, lanternY - 0.28, Math.sin(a) * 0.31);
    towerGroup.add(mullion);
  }

  // Conical Antique Verdigris Copper Roof Cap + Brass Finial Spire
  const capRoof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.52, 8), verdigrisMat);
  capRoof.position.y = lanternY + 0.52;
  capRoof.castShadow = true;
  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 8, 8),
    palette.get("#D4A548", 0.65, "engraved")
  );
  finial.position.y = lanternY + 0.8;
  towerGroup.add(capRoof, finial);

  // --- SMOOTH ETHEREAL ROTATING TWIN-BEAM LIGHTHOUSE BEACON (Zero Hard Edges!) ---
  const beamTexture = createBeaconBeamTexture();
  const beaconRotor = new THREE.Group();
  beaconRotor.position.set(0, lanternY, 0);

  const beamFanMat = new THREE.MeshBasicMaterial({
    map: beamTexture,
    transparent: true,
    opacity: 0.72,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const makeSmoothLightBeam = (dirSign: 1 | -1) => {
    const arm = new THREE.Group();
    const beamLen = 9.0;
    const beamSpread = 4.6;

    // 3 crossed feathered light planes around the beam axis -> wide silky 360° golden beam!
    const planeGeo = new THREE.PlaneGeometry(beamLen, beamSpread);
    planeGeo.translate(beamLen / 2, 0, 0);

    [0, Math.PI / 3, (Math.PI * 2) / 3].forEach((roll) => {
      const fan = new THREE.Mesh(planeGeo, beamFanMat);
      fan.rotation.x = roll;
      arm.add(fan);
    });

    if (dirSign === -1) {
      arm.rotation.y = Math.PI;
    }
    // Gently tilted down toward the sea so the soft wide beam glides over the waves
    arm.rotation.z = dirSign === 1 ? -0.14 : 0.14;
    return arm;
  };

  beaconRotor.add(makeSmoothLightBeam(1), makeSmoothLightBeam(-1));

  // Warm golden-yellow point light on the lighthouse rocks
  const lanternLight = new THREE.PointLight(0xffc43d, 2.15, 12.5, 1.65);
  lanternLight.position.set(0, lanternY + 0.05, 0);

  towerGroup.add(beaconRotor, lanternLight);
  hingeGroup.add(towerGroup);
  root.add(hingeGroup);

  return { root, hingeGroup, beaconRotor, lanternLight, beamTexture };
}

export interface DecorativeIsletRig {
  root: THREE.Group;
  hingeGroup: THREE.Group;
  phase: number;
}

/**
 * Builds 4 clean, airy organic small papercraft islets crowned with 3D palm trees (pohon kelapa),
 * scattered strictly in open-sea edges (clear of Kraken, PaperPress Mill, and all main landmarks!).
 */
export function buildDecorativePalmIslets(palette: CardstockPalette): DecorativeIsletRig[] {
  const configs: Array<{
    x: number;
    z: number;
    rx: number;
    rz: number;
    seed: number;
    palms: Array<{ dx: number; dz: number; height: number; lean: number; yaw: number }>;
    hasRock?: boolean;
  }> = [
    {
      // Far West Lagoon Cay
      x: -18.8,
      z: 3.4,
      rx: 1.65,
      rz: 1.28,
      seed: 11.4,
      palms: [
        { dx: -0.24, dz: -0.08, height: 1.98, lean: 0.38, yaw: 0.45 },
        { dx: 0.38, dz: 0.16, height: 1.42, lean: 0.34, yaw: -2.1 },
      ],
      hasRock: true,
    },
    {
      // East Sea Palm Cay
      x: 18.8,
      z: 3.2,
      rx: 1.55,
      rz: 1.22,
      seed: 17.8,
      palms: [
        { dx: 0.08, dz: -0.06, height: 1.95, lean: 0.36, yaw: 2.6 },
      ],
      hasRock: true,
    },
    {
      // North-West Tiny Sandbar Atoll
      x: -7.6,
      z: -5.2,
      rx: 1.32,
      rz: 1.02,
      seed: 21.3,
      palms: [
        { dx: -0.06, dz: -0.04, height: 1.72, lean: 0.4, yaw: -1.1 },
      ],
      hasRock: true,
    },
    {
      // South-East Coral Islet
      x: 15.6,
      z: 11.4,
      rx: 1.58,
      rz: 1.2,
      seed: 29.6,
      palms: [
        { dx: -0.22, dz: -0.06, height: 1.85, lean: 0.38, yaw: 1.8 },
        { dx: 0.36, dz: 0.14, height: 1.34, lean: 0.34, yaw: -0.5 },
      ],
      hasRock: true,
    },
  ];

  const rimMat = palette.get("#8B6D4B", 0.96, "parchment");
  const sandMat = palette.get("#E2CFA9", 0.95, "parchment");
  const grassMat = palette.get("#C7BA8E", 0.94, "engraved");
  const rockMat = palette.get("#8B7D68", 0.94, "engraved");

  return configs.map((cfg, idx) => {
    const root = new THREE.Group();
    root.position.set(cfg.x, 0.02, cfg.z);

    const rim = createCardstockIslandLayer(
      makeIslandPoly(cfg.rx, cfg.rz, cfg.seed, 12),
      rimMat,
      palette.edgeMat,
      0.08
    );
    const sand = createCardstockIslandLayer(
      makeIslandPoly(cfg.rx * 0.82, cfg.rz * 0.82, cfg.seed + 0.5, 12),
      sandMat,
      palette.edgeMat,
      0.12
    );
    sand.position.y = 0.08;

    const top = createCardstockIslandLayer(
      makeIslandPoly(cfg.rx * 0.58, cfg.rz * 0.58, cfg.seed + 1.1, 10),
      grassMat,
      palette.edgeMat,
      0.1
    );
    top.position.y = 0.2;

    root.add(rim, sand, top);

    const hingeGroup = new THREE.Group();
    hingeGroup.position.set(0, 0.3, 0);

    cfg.palms.forEach((p, pIdx) => {
      const palm = createPapercraftPalmTree(palette, {
        height: p.height,
        lean: p.lean,
        yaw: p.yaw,
        leafColor: pIdx % 2 === 0 ? "#4F7542" : "#5D834B",
        leafHighlight: pIdx % 2 === 0 ? "#6C9356" : "#7AA060",
      });
      palm.position.set(p.dx, 0, p.dz);
      hingeGroup.add(palm);
    });

    if (cfg.hasRock) {
      const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.24, 0), rockMat);
      pebble.position.set(cfg.rx * 0.34, 0.08, cfg.rz * 0.28);
      pebble.scale.set(1.25, 0.65, 1.0);
      pebble.castShadow = true;
      hingeGroup.add(pebble);
    }

    root.add(hingeGroup);
    return { root, hingeGroup, phase: idx * 1.35 + 0.6 };
  });
}

export interface SeaBuoyRig {
  group: THREE.Group;
  baseY: number;
  phase: number;
}

/** Pair of charming antique crimson-and-cream papercraft bell buoys bobbing in open sea channels */
export function buildDecorativeSeaBuoys(palette: CardstockPalette): SeaBuoyRig[] {
  const spots = [
    { x: -8.6, z: 0.5, phase: 0.4 },
    { x: 8.6, z: -0.4, phase: 2.3 },
  ];

  const crimson = palette.get("#9E2E26", 0.9, "engraved");
  const cream = palette.get("#F3E6CA", 0.92, "parchment");
  const iron = palette.get("#352F2A", 0.88, "engraved");
  const brass = palette.get("#D4A548", 0.72, "engraved");

  return spots.map((s) => {
    const group = new THREE.Group();
    group.position.set(s.x, 0.06, s.z);

    const floatBase = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.22, 8), crimson);
    floatBase.position.y = 0.11;
    floatBase.castShadow = true;

    const stripeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.14, 8), cream);
    stripeRing.position.y = 0.28;
    stripeRing.castShadow = true;

    const frameTop = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.52, 4), iron);
    frameTop.position.y = 0.6;
    frameTop.castShadow = true;

    const bellBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), brass);
    bellBeacon.position.y = 0.9;

    group.add(floatBase, stripeRing, frameTop, bellBeacon);
    return { group, baseY: 0.06, phase: s.phase };
  });
}
