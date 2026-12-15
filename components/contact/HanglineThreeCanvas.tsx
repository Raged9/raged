"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import type { HanglineItem } from "@/data/hangline-items";

// Honed 1:1 Framer Hangline camera & canvas geometry
const HANGLINE_FOV = 87;
const HANGLINE_YAW_DEG = -27;
const HANGLINE_ROLL_DEG = 3.0;

interface HanglineThreeCanvasProps {
  items: HanglineItem[];
  targetPosRef: React.MutableRefObject<number>;
  currentPosRef: React.MutableRefObject<number>;
  selectedIndex: number | null;
  reducedMotion: boolean;
  breezeSignal: number;
  viewport: "mobile" | "tablet" | "desktop";
  onHoverChange: (index: number | null) => void;
  onActiveIndexChange: (index: number) => void;
  onSelectIndex: (index: number) => void;
  onCloseSelected: () => void;
  dragMovedRef: React.MutableRefObject<number>;
}

/** Smooth cubic ease for 3D print detach & flight */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

/**
 * Procedural Framer-exact bottom-heavy gallery drop shadow:
 * - Clean pure white above the top edge (zero smudge leaking upward!)
 * - Rich, deep, diffused dark shadow concentrated below the certificate!
 */
function createSoftDropShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, size, size);

  // Layer 1: Wide downward atmospheric bloom (clean top, deep bottom spread!)
  ctx.save();
  ctx.filter = "blur(44px)";
  ctx.fillStyle = "rgba(0, 0, 0, 0.34)";
  ctx.fillRect(88, 175, size - 176, size - 270);
  ctx.restore();

  // Layer 2: Rich dense shadow concentrated right under the lower half & bottom edge
  ctx.save();
  ctx.filter = "blur(24px)";
  ctx.fillStyle = "rgba(0, 0, 0, 0.42)";
  ctx.fillRect(96, 230, size - 192, size - 315);
  ctx.restore();

  // Layer 3: Grounding contact shadow hugging the bottom edge of the certificate
  ctx.save();
  ctx.filter = "blur(12px)";
  ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
  ctx.fillRect(102, 315, size - 204, 72);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural 45° mitered foamcore rim texture: sunlit bright cream top vs shaded warm beige right edge for crisp 3D depth! */
function createFoamRimTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;

  // Shaded right/bottom edge base
  ctx.fillStyle = "#CEC6B4";
  ctx.fillRect(0, 0, size, size);

  // Sunlit lighter ivory-cream top edge with crisp 45° miter meeting the right edge at top-right corner!
  ctx.fillStyle = "#F7F4EC";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(size, 0);
  ctx.lineTo(size - 48, 48);
  ctx.lineTo(0, 48);
  ctx.closePath();
  ctx.fill();

  // Subtle soft highlight line along the left edge
  ctx.fillStyle = "#EFECE2";
  ctx.fillRect(0, 0, 14, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Procedural pale blonde birch wood-grain texture matching Framer Hangline wooden clothespins */
function createBirchWoodTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#D6C8AC";
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 2) {
    const wave = Math.sin(x * 0.19) * 0.5 + Math.cos(x * 0.43) * 0.5;
    ctx.fillStyle =
      wave > 0 ? "rgba(255, 250, 238, 0.16)" : "rgba(118, 95, 64, 0.13)";
    ctx.fillRect(x, 0, 2, 256);
  }
  for (let y = 0; y < 256; y += 6) {
    ctx.fillStyle =
      y % 12 === 0 ? "rgba(102, 80, 50, 0.06)" : "rgba(255, 252, 245, 0.07)";
    ctx.fillRect(0, y, 256, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Soft editorial color-wash placeholder texture (soft blue, olive, sage, oat, slate — zero portrait repetition!) */
function createEditorialFallbackTexture(item: HanglineItem): THREE.CanvasTexture {
  const w = 1024;
  const h = 680;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // Curated calm pastel gallery color washes (powder blue, olive green, warm oat, muted slate, eucalyptus, soft clay)
  const palettes: [string, string, string][] = [
    ["#C8DCEB", "#AFCADB", "#2B4152"], // Soft powder blue
    ["#CDD6C2", "#B3C0A5", "#34422D"], // Soft olive / sage green
    ["#E5DCCD", "#D3C5B1", "#4A4033"], // Warm oat / linen
    ["#CED4E2", "#B5BED2", "#31394D"], // Soft dusty slate blue
    ["#C6DAD4", "#ABC7BE", "#2B443E"], // Soft eucalyptus
    ["#E2D2C9", "#CEB9AD", "#4D3B32"], // Soft muted clay
    ["#D7D1E2", "#C1B8D1", "#3D354D"], // Soft lavender mist
    ["#D3E2EC", "#BBD1E0", "#2C4252"], // Soft sky mist
  ];
  const idx = Math.max(0, (parseInt(item.number, 10) || 1) - 1) % palettes.length;
  const [c1, c2, ink] = palettes[idx];

  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, c1);
  grad.addColorStop(1, c2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle soft organic radial glow for fine-art paper depth
  const rad = ctx.createRadialGradient(w * 0.28, h * 0.25, 40, w * 0.5, h * 0.5, w * 0.8);
  rad.addColorStop(0, "rgba(255, 255, 255, 0.26)");
  rad.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, w, h);

  // Clean minimalist hairline frame & calm editorial typography
  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, w - 84, h - 84);

  ctx.fillStyle = ink;
  ctx.globalAlpha = 0.55;
  ctx.font = "600 20px monospace";
  ctx.fillText(`PRINT #${item.number}  ·  ${item.category.toUpperCase()}`, 76, 112);

  ctx.globalAlpha = 0.88;
  ctx.font = "600 48px system-ui, -apple-system, sans-serif";
  const words = item.title.split(" ");
  let line = "";
  let ty = 265;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w - 160 && line) {
      ctx.fillText(line, 76, ty);
      line = word;
      ty += 60;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, 76, ty);

  ctx.globalAlpha = 0.6;
  ctx.font = "500 22px monospace";
  ctx.fillText(item.subtitle || "", 76, ty + 58);

  if (item.issuer) {
    ctx.globalAlpha = 0.45;
    ctx.font = "500 18px monospace";
    ctx.fillText(item.issuer.toUpperCase(), 76, h - 82);
  }
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Shared extruded 3D wooden clothespin geometries matching Framer close-up reference */
interface ClothespinGeometries {
  frontJawGeo: THREE.ExtrudeGeometry;
  backJawGeo: THREE.ExtrudeGeometry;
  coilGeo: THREE.TorusGeometry;
  stemGeo: THREE.CylinderGeometry;
  rivetGeo: THREE.CylinderGeometry;
  sideLoopGeo: THREE.TorusGeometry;
  dispose: () => void;
}

function createClothespinGeometries(printThick: number): ClothespinGeometries {
  const prongW = 0.165;
  const halfT = printThick * 0.5;

  const makeJawShape = (sign: 1 | -1) => {
    const s = new THREE.Shape();
    const outerBottom = sign * (halfT + 0.052);
    const outerMid = sign * (halfT + 0.072);
    const outerTop = sign * (halfT + 0.088);
    const innerGrip = sign * (halfT + 0.002);
    const innerNotch = sign * (halfT + 0.036);
    const innerTop = sign * (halfT + 0.022);

    if (sign === 1) {
      s.moveTo(innerGrip, -0.44);
      s.lineTo(outerBottom, -0.42);
      s.lineTo(outerMid, 0.01);
      s.lineTo(outerTop, 0.42);
      s.lineTo(innerTop, 0.43);
      s.lineTo(innerTop + 0.004, 0.08);
      s.quadraticCurveTo(innerNotch, 0.02, innerGrip + 0.004, -0.045);
      s.lineTo(innerGrip, -0.44);
    } else {
      s.moveTo(innerGrip, -0.44);
      s.lineTo(innerGrip - 0.004, -0.045);
      s.quadraticCurveTo(innerNotch, 0.02, innerTop - 0.004, 0.08);
      s.lineTo(innerTop, 0.43);
      s.lineTo(outerTop, 0.42);
      s.lineTo(outerMid, 0.01);
      s.lineTo(outerBottom, -0.42);
      s.lineTo(innerGrip, -0.44);
    }
    return s;
  };

  const extrudeOpts: THREE.ExtrudeGeometryOptions = {
    depth: prongW,
    bevelEnabled: true,
    bevelThickness: 0.009,
    bevelSize: 0.007,
    bevelSegments: 2,
  };

  const buildJawGeo = (sign: 1 | -1) => {
    const geo = new THREE.ExtrudeGeometry(makeJawShape(sign), extrudeOpts);
    geo.translate(0, 0, -prongW * 0.5);
    geo.rotateY(-Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  };

  const frontJawGeo = buildJawGeo(1);
  const backJawGeo = buildJawGeo(-1);
  const coilGeo = new THREE.TorusGeometry(0.062, 0.013, 8, 20);
  const stemGeo = new THREE.CylinderGeometry(0.0085, 0.0085, 0.34, 8);
  const rivetGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.014, 16);
  rivetGeo.rotateX(Math.PI / 2);
  const sideLoopGeo = new THREE.TorusGeometry(0.044, 0.009, 8, 16);

  return {
    frontJawGeo,
    backJawGeo,
    coilGeo,
    stemGeo,
    rivetGeo,
    sideLoopGeo,
    dispose: () => {
      frontJawGeo.dispose();
      backJawGeo.dispose();
      coilGeo.dispose();
      stemGeo.dispose();
      rivetGeo.dispose();
      sideLoopGeo.dispose();
    },
  };
}

interface ClothespinRig {
  group: THREE.Group;
  frontJawPivot: THREE.Group;
  backJawPivot: THREE.Group;
}

function buildWoodenClothespin3D(
  geos: ClothespinGeometries,
  woodMat: THREE.MeshStandardMaterial,
  woodSideMat: THREE.MeshStandardMaterial,
  metalMat: THREE.MeshStandardMaterial,
  printThick: number
): ClothespinRig {
  const group = new THREE.Group();
  const halfT = printThick * 0.5;
  const frontOuterZ = halfT + 0.082;

  // Front jaw pivots around waist (0, 0.02, 0) so jaws can visibly squeeze open when releasing a print!
  const frontJawPivot = new THREE.Group();
  frontJawPivot.position.set(0, 0.02, 0);
  const frontJaw = new THREE.Mesh(geos.frontJawGeo, [woodSideMat, woodMat]);
  frontJaw.position.set(0, -0.02, 0);
  frontJaw.castShadow = true;
  frontJaw.receiveShadow = true;

  const frontStem = new THREE.Mesh(geos.stemGeo, metalMat);
  frontStem.position.set(0, 0.17, frontOuterZ + 0.005);
  frontStem.rotation.x = -0.04;

  const frontRivet = new THREE.Mesh(geos.rivetGeo, metalMat);
  frontRivet.position.set(0, -0.005, frontOuterZ - 0.002);

  frontJawPivot.add(frontJaw, frontStem, frontRivet);

  // Back jaw pivot
  const backJawPivot = new THREE.Group();
  backJawPivot.position.set(0, 0.02, 0);
  const backJaw = new THREE.Mesh(geos.backJawGeo, [woodSideMat, woodMat]);
  backJaw.position.set(0, -0.02, 0);
  backJaw.castShadow = true;
  backJaw.receiveShadow = true;
  backJawPivot.add(backJaw);

  // Center metallic silver torsion coils seated right in the waist (cable passes straight through!)
  const coilA = new THREE.Mesh(geos.coilGeo, metalMat);
  coilA.rotation.y = Math.PI / 2;
  coilA.position.set(-0.024, 0.02, 0);

  const coilB = new THREE.Mesh(geos.coilGeo, metalMat);
  coilB.rotation.y = Math.PI / 2;
  coilB.position.set(0.024, 0.02, 0);

  const rightLoop = new THREE.Mesh(geos.sideLoopGeo, metalMat);
  rightLoop.rotation.y = Math.PI / 2;
  rightLoop.position.set(0.088, 0.02, 0);

  const leftLoop = new THREE.Mesh(geos.sideLoopGeo, metalMat);
  leftLoop.rotation.y = Math.PI / 2;
  leftLoop.position.set(-0.088, 0.02, 0);

  group.add(frontJawPivot, backJawPivot, coilA, coilB, rightLoop, leftLoop);
  return { group, frontJawPivot, backJawPivot };
}

/**
 * Zero-GC Dynamic 3D Tube Mesh for a Physically Consistent Continuous Catenary Clothesline.
 * Samples ONE unified 3D catenary curve in true perspective (zero angle kinks or stretched tails!)
 * with subtle local weight micro-sag between adjacent wooden clothespins.
 */
class DynamicCableMesh {
  public readonly mesh: THREE.Mesh;
  public readonly material: THREE.MeshStandardMaterial;
  private readonly geometry: THREE.BufferGeometry;
  private readonly pathSegments: number;
  private readonly radialSegments: number;
  private readonly radius: number;

  private readonly tangent = new THREE.Vector3();
  private readonly normal = new THREE.Vector3();
  private readonly binormal = new THREE.Vector3();
  private readonly upVec = new THREE.Vector3(0, 1, 0);
  private readonly altUp = new THREE.Vector3(1, 0, 0);
  private readonly cur = new THREE.Vector3();
  private readonly prev = new THREE.Vector3();
  private readonly next = new THREE.Vector3();

  constructor(pathSegments = 220, radialSegments = 6, radius = 0.0115) {
    this.pathSegments = pathSegments;
    this.radialSegments = radialSegments;
    this.radius = radius;

    const vertCount = (pathSegments + 1) * (radialSegments + 1);
    const positions = new Float32Array(vertCount * 3);
    const indices: number[] = [];

    for (let i = 0; i < pathSegments; i++) {
      for (let j = 0; j < radialSegments; j++) {
        const a = i * (radialSegments + 1) + j;
        const b = (i + 1) * (radialSegments + 1) + j;
        const c = (i + 1) * (radialSegments + 1) + (j + 1);
        const d = i * (radialSegments + 1) + (j + 1);
        indices.push(a, b, d, b, c, d);
      }
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    this.geometry.setIndex(indices);

    this.material = new THREE.MeshStandardMaterial({
      color: "#2B2A28",
      roughness: 0.7,
      metalness: 0.25,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.castShadow = false;
    this.mesh.frustumCulled = false;
  }

  /** Rebuilds tube vertices continuously along a unified parametric 3D catenary sampler `evalPt(s, out)` */
  updateParametric(
    sStart: number,
    sEnd: number,
    evalPt: (s: number, out: THREE.Vector3) => void
  ) {
    const posAttr = this.geometry.attributes.position as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const totalSpan = Math.max(0.001, sEnd - sStart);
    const eps = totalSpan * 0.0025;

    for (let i = 0; i <= this.pathSegments; i++) {
      const t = i / this.pathSegments;
      const s = sStart + t * totalSpan;
      evalPt(s, this.cur);
      evalPt(Math.max(sStart, s - eps), this.prev);
      evalPt(Math.min(sEnd, s + eps), this.next);

      this.tangent.subVectors(this.next, this.prev).normalize();
      const refUp = Math.abs(this.tangent.y) > 0.92 ? this.altUp : this.upVec;
      this.normal.crossVectors(this.tangent, refUp).normalize();
      this.binormal.crossVectors(this.tangent, this.normal).normalize();

      for (let j = 0; j <= this.radialSegments; j++) {
        const ang = (j / this.radialSegments) * Math.PI * 2;
        const cosA = Math.cos(ang) * this.radius;
        const sinA = Math.sin(ang) * this.radius;

        const vIdx = (i * (this.radialSegments + 1) + j) * 3;
        arr[vIdx] = this.cur.x + this.normal.x * cosA + this.binormal.x * sinA;
        arr[vIdx + 1] = this.cur.y + this.normal.y * cosA + this.binormal.y * sinA;
        arr[vIdx + 2] = this.cur.z + this.normal.z * cosA + this.binormal.z * sinA;
      }
    }

    posAttr.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}

interface CardRig {
  index: number;
  anchorGroup: THREE.Group; // Positioned at exact clothespin waist on the 3D wire
  pendulumGroup: THREE.Group; // Swings cleanly from pin waist
  hangSlot: THREE.Object3D; // Exact world target for the print center while hanging
  pinRig: ClothespinRig; // Wooden peg stays on wire and opens/recoils when releasing print!
  printGroup: THREE.Group; // Centered foamcore print + photo (lives in `scene` when hanging, `overlayScene` when flying!)
  boardMesh: THREE.Mesh;
  photoMesh: THREE.Mesh;
  photoShadowReceiver: THREE.Mesh;
  shadowMesh: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  frontMat: THREE.MeshBasicMaterial;
  fallbackTex: THREE.CanvasTexture;
  loadedTex: THREE.Texture | null;
  naturalAspect: number;
  coverRepeat: { x: number; y: number };
  coverOffset: { x: number; y: number };
  // Pendulum physics
  swayZ: number;
  velZ: number;
  swayX: number;
  velX: number;
  hoverLift: number;
  baseTilt: number;
  phase: number;
  // Framer 3D detach-and-fly-to-fullscreen animation progress (0 = hanging on peg, 1 = flat fullscreen)
  flyT: number;
  inOverlay: boolean;
}

export default function HanglineThreeCanvas({
  items,
  targetPosRef,
  currentPosRef,
  selectedIndex,
  reducedMotion,
  breezeSignal,
  viewport,
  onHoverChange,
  onActiveIndexChange,
  onSelectIndex,
  onCloseSelected,
  dragMovedRef,
}: HanglineThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement>(null);

  const selectedRef = useRef<number | null>(selectedIndex);
  selectedRef.current = selectedIndex;
  const reducedRef = useRef(reducedMotion);
  reducedRef.current = reducedMotion;
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const callbacksRef = useRef({
    onHoverChange,
    onActiveIndexChange,
    onSelectIndex,
    onCloseSelected,
  });
  callbacksRef.current = {
    onHoverChange,
    onActiveIndexChange,
    onSelectIndex,
    onCloseSelected,
  };

  const breezeImpulseRef = useRef<{ startTime: number; active: boolean }>({
    startTime: 0,
    active: false,
  });

  useEffect(() => {
    if (breezeSignal > 0 && !reducedMotion) {
      breezeImpulseRef.current = { startTime: performance.now(), active: true };
    }
  }, [breezeSignal, reducedMotion]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // 1. Transparent WebGL Renderer (manual two-pass autoClear for flawless flying print layering!)
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, Math.max(1, container.clientHeight));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // Pure sRGB with NoToneMapping so pure #FFFFFF and certificate colors stay 100% crisp & un-greyed!
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setClearColor(0x000000, 0);
    renderer.autoClear = false;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const overlayScene = new THREE.Scene();

    const initAspect = container.clientWidth / Math.max(1, container.clientHeight);
    const camera = new THREE.PerspectiveCamera(56, initAspect, 0.1, 140);

    // 2. Neutral Pure-White Gallery Lighting (zero yellow cast on pegs, foamcore edges, or shadows!)
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0xf2f0ec, 1.35);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.15);
    keyLight.position.set(-5.5, 8.5, 9.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 42;
    const shD = 14;
    keyLight.shadow.camera.left = -shD;
    keyLight.shadow.camera.right = shD;
    keyLight.shadow.camera.top = shD;
    keyLight.shadow.camera.bottom = -shD;
    keyLight.shadow.bias = -0.00045;
    keyLight.shadow.radius = 3.2;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xffffff, 0.35);
    rimLight.position.set(10, 5, -5);
    scene.add(rimLight);

    const overlayHemi = new THREE.HemisphereLight(0xffffff, 0xffffff, 1.4);
    overlayScene.add(overlayHemi);
    const overlayKey = new THREE.DirectionalLight(0xffffff, 0.65);
    overlayKey.position.set(-3, 5, 10);
    overlayScene.add(overlayKey);

    // 3. Pure Crystal-Clear Backdrop Veil (`toneMapped: false` guarantees true #FFFFFF / #111113!)
    const veilGeo = new THREE.PlaneGeometry(45, 45);
    const veilMat = new THREE.MeshBasicMaterial({
      color: "#FFFFFF",
      transparent: true,
      opacity: 0,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const veilMesh = new THREE.Mesh(veilGeo, veilMat);
    veilMesh.renderOrder = 900;
    veilMesh.visible = false;
    scene.add(veilMesh);

    // 4. Shared Archival Materials
    const shadowTex = createSoftDropShadowTexture();
    const foamRimTex = createFoamRimTexture();
    const woodTex = createBirchWoodTexture();
    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      roughness: 0.76,
      metalness: 0.0,
    });
    const woodSideMat = new THREE.MeshStandardMaterial({
      color: "#C4B392",
      roughness: 0.82,
      metalness: 0.0,
    });
    const metalMat = new THREE.MeshStandardMaterial({
      color: "#D9DCE2",
      roughness: 0.25,
      metalness: 0.88,
    });
    const foamTopMat = new THREE.MeshStandardMaterial({
      color: "#FAF8F2", // Bright sunlit ivory top edge for crisp 3D depth illusion
      roughness: 0.65,
      metalness: 0.0,
    });
    const foamRightMat = new THREE.MeshStandardMaterial({
      color: "#CCC4B2", // Contrasting shaded warm beige right thickness edge
      roughness: 0.86,
      metalness: 0.0,
    });
    const foamFrontRimMat = new THREE.MeshBasicMaterial({
      map: foamRimTex, // Crisp 45° mitered light-top / shaded-right corner illusion!
      toneMapped: false,
    });
    const backPaperMat = new THREE.MeshStandardMaterial({
      color: "#DDD7C8",
      roughness: 0.9,
      metalness: 0.0,
    });

    // 5. Build Centered Print Geometries & Clothespin Geometries
    const printW = 3.45;
    const printH = 2.28; // 1.51:1 gallery ratio while hanging
    const printThick = 0.072;
    const pinLocalX = -printW * 0.415; // Pin clips ~8.5% from left edge

    const boardGeo = new THREE.BoxGeometry(printW, printH, printThick);

    const trimTop = 0.042;
    const trimRight = 0.052;
    const trimLeft = 0.012;
    const trimBottom = 0.012;
    const photoW = printW - trimLeft - trimRight;
    const photoH = printH - trimTop - trimBottom;
    const photoOffsetX = (trimLeft - trimRight) * 0.5;
    const photoOffsetY = (trimBottom - trimTop) * 0.5;
    const photoGeo = new THREE.PlaneGeometry(photoW, photoH);
    const shadowGeo = new THREE.PlaneGeometry(printW * 1.48, printH * 1.56);
    const hangShadowMat = new THREE.ShadowMaterial({
      opacity: 0.14,
      depthWrite: false,
    });

    const pinGeos = createClothespinGeometries(printThick);

    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin("anonymous");

    const sceneRoot = new THREE.Group();
    scene.add(sceneRoot);

    let disposed = false;

    const cardRigs: CardRig[] = items.map((item, idx) => {
      const fallbackTex = createEditorialFallbackTexture(item);
      // Unlit true-color MeshBasicMaterial so certificates & photos render 100% crisp without yellow/grey dulling!
      const frontMat = new THREE.MeshBasicMaterial({
        map: fallbackTex,
        toneMapped: false,
      });

      const anchorGroup = new THREE.Group();
      const pendulumGroup = new THREE.Group();

      // Exact local offset of print geometric center relative to clothespin waist (0, 0, 0)
      const hangSlot = new THREE.Object3D();
      hangSlot.position.set(-pinLocalX, -printH * 0.5 - 0.015, 0);
      pendulumGroup.add(hangSlot);

      const pinRig = buildWoodenClothespin3D(
        pinGeos,
        woodMat,
        woodSideMat,
        metalMat,
        printThick
      );
      // Clothespin hangs cleanly at the waist pivot (stays on wire when print detaches!)
      anchorGroup.add(pinRig.group, pendulumGroup);
      sceneRoot.add(anchorGroup);

      // Centered print group (lives in `scene` while hanging, swaps seamlessly into `overlayScene` during flight!)
      const printGroup = new THREE.Group();
      const boardMesh = new THREE.Mesh(boardGeo, [
        foamRightMat,
        foamRightMat,
        foamTopMat,
        foamRightMat,
        foamFrontRimMat,
        backPaperMat,
      ]);
      boardMesh.castShadow = true;
      boardMesh.receiveShadow = true;
      boardMesh.userData.cardIndex = idx;

      const photoMesh = new THREE.Mesh(photoGeo, frontMat);
      photoMesh.position.set(photoOffsetX, photoOffsetY, printThick * 0.5 + 0.0025);
      photoMesh.userData.cardIndex = idx;

      // Delicate transparent shadow receiver on top of photoMesh while hanging (casts subtle inter-card depth without dulling whites!)
      const photoShadowReceiver = new THREE.Mesh(photoGeo, hangShadowMat);
      photoShadowReceiver.position.set(
        photoOffsetX,
        photoOffsetY,
        printThick * 0.5 + 0.004
      );
      photoShadowReceiver.receiveShadow = true;

      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
      });
      // Positioned noticeably below the certificate so shadow pools richly underneath (1:1 Framer!)
      const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
      shadowMesh.position.set(-0.04, -0.32, -0.09);
      shadowMesh.visible = false;

      printGroup.add(shadowMesh, boardMesh, photoMesh, photoShadowReceiver);
      scene.add(printGroup);

      const rig: CardRig = {
        index: idx,
        anchorGroup,
        pendulumGroup,
        hangSlot,
        pinRig,
        printGroup,
        boardMesh,
        photoMesh,
        photoShadowReceiver,
        shadowMesh,
        shadowMat,
        frontMat,
        fallbackTex,
        loadedTex: null,
        naturalAspect: photoW / photoH,
        coverRepeat: { x: 1, y: 1 },
        coverOffset: { x: 0, y: 0 },
        swayZ: 0,
        velZ: 0,
        swayX: 0,
        velX: 0,
        hoverLift: 0,
        baseTilt: (((idx * 37) % 9) - 4) * 0.0055,
        phase: idx * 1.19,
        flyT: 0,
        inOverlay: false,
      };

      const imgSrc = item.image;
      if (imgSrc) {
        textureLoader.load(
          imgSrc,
          (tex) => {
            if (disposed) {
              tex.dispose();
              return;
            }
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            const img = tex.image as HTMLImageElement | undefined;
            if (img && img.width && img.height) {
              const imgAspect = img.width / img.height;
              rig.naturalAspect = imgAspect;
              const cardAspect = photoW / photoH;
              if (imgAspect > cardAspect) {
                const ratio = cardAspect / imgAspect;
                rig.coverRepeat = { x: ratio, y: 1 };
                rig.coverOffset = { x: (1 - ratio) / 2, y: 0 };
              } else {
                const ratio = imgAspect / cardAspect;
                rig.coverRepeat = { x: 1, y: ratio };
                rig.coverOffset = { x: 0, y: (1 - ratio) / 2 };
              }
              tex.repeat.set(rig.coverRepeat.x, rig.coverRepeat.y);
              tex.offset.set(rig.coverOffset.x, rig.coverOffset.y);
            }
            rig.loadedTex = tex;
            rig.frontMat.map = tex;
            rig.frontMat.needsUpdate = true;
          },
          undefined,
          () => {}
        );
      }

      return rig;
    });

    // 6. Edge-to-Edge Continuous Sagging Clothesline Wire (adapts to Light & Dark theme!)
    const cable = new DynamicCableMesh(220, 6, 0.0115);
    sceneRoot.add(cable.mesh);

    let isDarkTheme = false;
    const syncThemeColors = () => {
      isDarkTheme = document.documentElement.classList.contains("dark");
      cable.material.color.set(isDarkTheme ? "#9CA3AF" : "#2B2A28");
      veilMat.color.set(isDarkTheme ? "#111113" : "#FFFFFF");
      hemiLight.intensity = isDarkTheme ? 1.15 : 1.35;
      keyLight.intensity = isDarkTheme ? 1.05 : 1.15;
    };
    syncThemeColors();
    const themeObs = new MutationObserver(syncThemeColors);
    themeObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });

    // 7. Pointer Raycasting for Hover Breeze, Click-to-Detach, & Click-Backdrop-to-Return
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2(-10, -10);
    let pointerInside = false;
    let hoveredIdx: number | null = null;
    const hoverLocalUV = { x: 0, y: 0 };
    const hitMeshes: THREE.Object3D[] = [];
    cardRigs.forEach((r) => {
      hitMeshes.push(r.photoMesh, r.boardMesh);
    });

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      pointerInside = true;
      updateNdc(e.clientX, e.clientY);
      if (selectedRef.current !== null) {
        renderer.domElement.style.cursor = "default";
      }
    };

    const onPointerLeave = () => {
      pointerInside = false;
      if (hoveredIdx !== null) {
        hoveredIdx = null;
        callbacksRef.current.onHoverChange(null);
      }
      renderer.domElement.style.cursor = selectedRef.current !== null ? "default" : "grab";
    };

    const onClick = (e: MouseEvent) => {
      if (dragMovedRef.current > 8) return;
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      // If currently inspecting a fullscreen print: clicking outside the print smoothly returns it to the wire!
      if (selectedRef.current !== null) {
        const activeRig = cardRigs[selectedRef.current];
        if (activeRig) {
          const hitActive = raycaster.intersectObjects(
            [activeRig.photoMesh, activeRig.boardMesh],
            false
          );
          if (hitActive.length === 0) {
            callbacksRef.current.onCloseSelected();
          }
        }
        return;
      }

      const hits = raycaster.intersectObjects(hitMeshes, false);
      if (hits.length > 0) {
        const idx = hits[0].object.userData.cardIndex as number;
        if (typeof idx === "number") {
          callbacksRef.current.onSelectIndex(idx);
        }
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerleave", onPointerLeave);
    renderer.domElement.addEventListener("click", onClick);

    // 8. Responsive Resize Observer
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(container);

    // 9. Main 60fps Physics, Unified 3D Catenary Wire & Detach-to-Fullscreen Render Loop
    let rafId = 0;
    let lastTime = performance.now();
    let lastReportedActive = -1;

    // Reusable array storing each clothespin's parametric coordinate `s` along the unified 3D catenary
    const pinCoordsS: number[] = new Array(cardRigs.length).fill(0);

    // Scratch math objects (zero GC in animation loop)
    const hangPos = new THREE.Vector3();
    const hangQuat = new THREE.Quaternion();
    const hangScale = new THREE.Vector3();
    const camForward = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();
    const fullTargetPos = new THREE.Vector3();
    const veilPos = new THREE.Vector3();

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const isMobile = viewportRef.current === "mobile";
      const isTablet = viewportRef.current === "tablet";
      const reduced = reducedRef.current;
      const selIdx = selectedRef.current;

      // A. Smooth clothesline scroll tracking
      const target = targetPosRef.current;
      const prevPos = currentPosRef.current;
      const diff = target - prevPos;
      if (Math.abs(diff) < 0.0005) {
        currentPosRef.current = target;
      } else {
        currentPosRef.current += diff * Math.min(1, dt * 8.5);
      }
      const scrollVel = (currentPosRef.current - prevPos) / Math.max(0.004, dt);

      const nearestActive = Math.max(
        0,
        Math.min(Math.max(0, cardRigs.length - 1), Math.round(currentPosRef.current))
      );
      if (nearestActive !== lastReportedActive) {
        lastReportedActive = nearestActive;
        callbacksRef.current.onActiveIndexChange(nearestActive);
      }

      // B. 1:1 Framer Wide-Angle Zoomed Camera Rig (closer, bolder prints with authentic diagonal perspective slope!)
      const aspect = Math.max(0.5, camera.aspect);
      const targetVFov = isMobile
        ? Math.max(48, Math.min(76, HANGLINE_FOV * 0.72))
        : THREE.MathUtils.radToDeg(
            2 *
              Math.atan(
                Math.tan(THREE.MathUtils.degToRad(HANGLINE_FOV) * 0.5) /
                  Math.min(1.55, Math.max(1.1, aspect * 0.88))
              )
          );
      if (Math.abs(camera.fov - targetVFov) > 0.05) {
        camera.fov = targetVFov;
        camera.updateProjectionMatrix();
      }

      // Closer zoom & high architectural eye-level so foreground cards bleed off bottom & slope steep down-right
      const camX = isMobile ? -0.15 : -0.68;
      const camY = isMobile ? 1.28 : 1.58;
      const camZ = isMobile ? 5.65 : isTablet ? 4.85 : 4.35;

      camera.position.set(camX, camY, camZ);
      camera.lookAt(camX + (isMobile ? 0.18 : 0.42), camY - 0.22, camZ - 10);
      camera.updateMatrixWorld();

      const sizeScale = isMobile ? 0.82 : isTablet ? 0.94 : 1.06;
      sceneRoot.scale.setScalar(sizeScale);
      sceneRoot.rotation.set(0, 0, -THREE.MathUtils.degToRad(HANGLINE_ROLL_DEG));

      // C. Raycast for hover breeze (disabled while a print is open fullscreen)
      if (pointerInside && selIdx === null && dragMovedRef.current < 6) {
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(hitMeshes, false);
        const nextHov =
          hits.length > 0 ? (hits[0].object.userData.cardIndex as number) : null;
        if (hits.length > 0 && hits[0].uv) {
          hoverLocalUV.x = (hits[0].uv.x - 0.5) * 2;
          hoverLocalUV.y = (hits[0].uv.y - 0.5) * 2;
        }
        if (nextHov !== hoveredIdx) {
          hoveredIdx = nextHov;
          callbacksRef.current.onHoverChange(nextHov);
          renderer.domElement.style.cursor = nextHov !== null ? "pointer" : "grab";
        }
      } else if (selIdx !== null && hoveredIdx !== null) {
        hoveredIdx = null;
        callbacksRef.current.onHoverChange(null);
      }

      // D. Responsive Density & Balanced Centering (wider spacing for fewer prints, normal Framer cadence for 7+ prints!)
      const count = cardRigs.length;
      const rawDensity =
        count <= 2
          ? 1.65
          : count === 3
            ? 1.5
            : count === 4
              ? 1.38
              : count === 5
                ? 1.22
                : count === 6
                  ? 1.1
                  : 1.0;
      const densityBoost = isMobile ? 1 + (rawDensity - 1) * 0.65 : rawDensity;

      let effectiveCenter = currentPosRef.current;
      if (count <= 1) {
        effectiveCenter = 0;
      } else if (count <= 5) {
        effectiveCenter = currentPosRef.current * 0.66;
      } else {
        effectiveCenter =
          0.15 + (currentPosRef.current / (count - 1)) * (count - 2.1);
      }

      // Unified 3D perspective direction aimed straight into the exact top-right corner (+1, +1)!
      const stepX = (isMobile ? 0.98 : 1.48) * densityBoost;
      const stepY = (isMobile ? 0.62 : 0.66) * densityBoost;
      const stepZ = (isMobile ? -1.04 : -1.1) * densityBoost;

      // Gently counter-shift anchor when spacing widens so 3–4 prints stay evenly framed across the canvas
      const spreadShift = Math.max(0, rawDensity - 1);
      const anchorX = (isMobile ? -0.78 : -0.46) - spreadShift * (isMobile ? 0.25 : 0.68);
      const anchorY = (isMobile ? 0.56 : 0.78) - spreadShift * (isMobile ? 0.22 : 0.55);
      const anchorZ = 0.05;

      // Unified physical global catenary curve (concave-up natural hanging cable aimed cleanly to top-right corner!)
      const catenaryGravity = 0.0068;
      const evalGlobalCatenary = (s: number, out: THREE.Vector3) => {
        const worldArc = s * densityBoost;
        out.set(
          anchorX + s * stepX,
          anchorY + s * stepY + catenaryGravity * worldArc * worldArc,
          anchorZ + s * stepZ
        );
      };

      let breezeElapsed = -1;
      if (breezeImpulseRef.current.active) {
        breezeElapsed = (now - breezeImpulseRef.current.startTime) / 1000;
        if (breezeElapsed > 3.2) breezeImpulseRef.current.active = false;
      }

      // Precompute camera basis for bold Framer-scale right-half showcase aligned flush with HANGLINE top!
      camForward.set(0, 0, -1).applyQuaternion(camera.quaternion).normalize();
      camRight.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
      camUp.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize();

      const distFull = isMobile ? 3.5 : 3.1;
      const visH = 2 * distFull * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
      const visW = visH * aspect;

      // Clean white gap below the 04 — 04 pill while staying level with the top of HANGLINE!
      const maxFitW = visW * (isMobile ? 0.92 : isTablet ? 0.52 : 0.545);
      const maxFitH = visH * (isMobile ? 0.46 : 0.68);

      fullTargetPos
        .copy(camera.position)
        .addScaledVector(camForward, distFull)
        .addScaledVector(camRight, isMobile ? 0 : visW * (isTablet ? 0.21 : 0.205))
        .addScaledVector(camUp, isMobile ? -visH * 0.18 : visH * 0.005);

      // Update world matrix of sceneRoot before reading hangSlots
      sceneRoot.updateMatrixWorld(true);

      let maxFlyT = 0;
      const pinPosScratch = new THREE.Vector3();

      cardRigs.forEach((rig, i) => {
        const rel = i - effectiveCenter;
        pinCoordsS[i] = rel;
        evalGlobalCatenary(rel, pinPosScratch);

        rig.anchorGroup.position.copy(pinPosScratch);

        const isHov = selIdx === null && hoveredIdx === i;
        const isSelected = selIdx === i;

        // Smoothly drive Framer 3D detach-and-fly progress (`flyT: 0 -> 1` on click, `1 -> 0` on close)
        const targetFly = isSelected ? 1 : 0;
        const prevFly = rig.flyT;
        if (reduced) {
          rig.flyT = targetFly;
        } else {
          const speed = isSelected ? 2.45 : 2.85;
          if (rig.flyT < targetFly) {
            rig.flyT = Math.min(1, rig.flyT + dt * speed);
          } else if (rig.flyT > targetFly) {
            rig.flyT = Math.max(0, rig.flyT - dt * speed);
          }
        }
        if (rig.flyT > maxFlyT) maxFlyT = rig.flyT;

        // Give a crisp physical spring recoil wobble the moment a returning print re-clips into its peg!
        if (prevFly > 0.02 && rig.flyT <= 0.02 && !reduced) {
          rig.velZ += 0.9;
          rig.velX += 0.7;
        }

        // Pendulum spring physics
        if (!reduced) {
          let breezeForceX = 0;
          let breezeForceZ = 0;
          if (breezeElapsed >= 0) {
            const localT = breezeElapsed - i * 0.13;
            if (localT > 0 && localT < 2.2) {
              const env = Math.exp(-localT * 1.9);
              breezeForceZ = Math.sin(localT * 5.0) * env * 0.18;
              breezeForceX = Math.sin(localT * 4.0) * env * 0.24;
            }
          }

          const ambientZ = Math.sin(now * 0.0012 + rig.phase) * 0.011;
          const ambientX = Math.cos(now * 0.001 + rig.phase * 1.3) * 0.016;
          const inertiaZ = Math.max(-0.2, Math.min(0.2, scrollVel * 0.026));
          const hoverZ = isHov ? -hoverLocalUV.x * 0.055 : 0;
          const hoverX = isHov ? hoverLocalUV.y * 0.07 + 0.04 : 0;

          const targetZ = ambientZ + breezeForceZ + inertiaZ + hoverZ;
          const targetX = ambientX + breezeForceX + hoverX;

          const stiffness = 24;
          const damping = 5.4;
          rig.velZ += ((targetZ - rig.swayZ) * stiffness - rig.velZ * damping) * dt;
          rig.swayZ += rig.velZ * dt;

          rig.velX += ((targetX - rig.swayX) * stiffness - rig.velX * damping) * dt;
          rig.swayX += rig.velX * dt;

          const targetLift = isHov ? 0.11 : 0;
          rig.hoverLift += (targetLift - rig.hoverLift) * Math.min(1, dt * 10);
        } else {
          rig.swayZ = 0;
          rig.swayX = 0;
          rig.hoverLift = isHov ? 0.06 : 0;
        }

        const cardYaw =
          THREE.MathUtils.degToRad(HANGLINE_YAW_DEG) +
          (isHov ? hoverLocalUV.x * 0.075 : 0);

        // Animate wooden clothespin: stays on wire, squeezes open & recoils upward when letting go of the print!
        const releasePulse = Math.sin(Math.min(1, rig.flyT * 2.2) * Math.PI);
        const jawOpenAngle = releasePulse * 0.24; // front & back jaws pinch open at top, release grip at bottom!
        rig.pinRig.frontJawPivot.rotation.x = jawOpenAngle;
        rig.pinRig.backJawPivot.rotation.x = -jawOpenAngle;
        rig.pinRig.group.rotation.set(
          rig.swayX * 0.65 - releasePulse * 0.12,
          cardYaw,
          rig.baseTilt + rig.swayZ * 0.65
        );
        rig.pinRig.group.position.set(
          0,
          rig.hoverLift * 0.3 + releasePulse * 0.04,
          rig.hoverLift
        );

        // Update hanging slot transform
        rig.pendulumGroup.rotation.set(rig.swayX, cardYaw, rig.baseTilt + rig.swayZ);
        rig.pendulumGroup.position.set(0, rig.hoverLift * 0.3, rig.hoverLift);
        rig.anchorGroup.updateMatrixWorld(true);
        rig.hangSlot.matrixWorld.decompose(hangPos, hangQuat, hangScale);

        // Swap print seamlessly between main scene (clipped in peg) & overlayScene (flying fullscreen!)
        const shouldOverlay = rig.flyT > 0.01;
        if (shouldOverlay !== rig.inOverlay) {
          rig.inOverlay = shouldOverlay;
          if (shouldOverlay) {
            scene.remove(rig.printGroup);
            overlayScene.add(rig.printGroup);
          } else {
            overlayScene.remove(rig.printGroup);
            scene.add(rig.printGroup);
          }
        }

        if (rig.flyT <= 0.001) {
          rig.printGroup.position.copy(hangPos);
          rig.printGroup.quaternion.copy(hangQuat);
          rig.printGroup.scale.copy(hangScale);
          rig.boardMesh.scale.set(1, 1, 1);
          rig.photoMesh.scale.set(1, 1, 1);
          rig.photoMesh.position.set(photoOffsetX, photoOffsetY, printThick * 0.5 + 0.0025);
          rig.photoShadowReceiver.visible = true;
          rig.shadowMesh.visible = false;
          rig.shadowMat.opacity = 0;
          if (rig.loadedTex) {
            rig.loadedTex.repeat.set(rig.coverRepeat.x, rig.coverRepeat.y);
            rig.loadedTex.offset.set(rig.coverOffset.x, rig.coverOffset.y);
          }
        } else {
          const e = easeInOutCubic(rig.flyT);
          // Slight downward slip out of the wooden peg jaws during early detach!
          const slipDown =
            Math.sin(Math.min(1, rig.flyT * 1.9) * Math.PI) * (1 - rig.flyT) * 0.22;

          rig.printGroup.position.lerpVectors(hangPos, fullTargetPos, e);
          rig.printGroup.position.y -= slipDown;
          rig.printGroup.quaternion.slerpQuaternions(hangQuat, camera.quaternion, e);

          // Fit exact uncropped natural aspect ratio of the certificate/photo on the right half!
          const imgAspect = Math.max(0.55, Math.min(2.4, rig.naturalAspect));
          const fitH = Math.min(maxFitH, maxFitW / imgAspect);
          const fitW = fitH * imgAspect;
          const targetSX = fitW / printW;
          const targetSY = fitH / printH;
          const targetSZ = 0.08;

          rig.printGroup.scale.set(
            THREE.MathUtils.lerp(hangScale.x, targetSX, e),
            THREE.MathUtils.lerp(hangScale.y, targetSY, e),
            THREE.MathUtils.lerp(hangScale.z, targetSZ, e)
          );

          // Melt cream foamcore rim seamlessly into a full-bleed sharp-corner print (exact Framer --edgeA: 0!)
          rig.boardMesh.scale.set(
            THREE.MathUtils.lerp(1, 0.992, e),
            THREE.MathUtils.lerp(1, 0.992, e),
            THREE.MathUtils.lerp(1, 0.05, e)
          );
          rig.photoMesh.scale.set(
            THREE.MathUtils.lerp(1, printW / photoW, e),
            THREE.MathUtils.lerp(1, printH / photoH, e),
            1
          );
          rig.photoMesh.position.set(
            THREE.MathUtils.lerp(photoOffsetX, 0, e),
            THREE.MathUtils.lerp(photoOffsetY, 0, e),
            printThick * 0.5 + 0.0025
          );

          // Rich bottom-heavy Framer gallery shadow fades in smoothly beneath the floating print!
          rig.photoShadowReceiver.visible = false;
          rig.shadowMesh.visible = e > 0.08;
          rig.shadowMat.opacity =
            Math.max(0, (e - 0.12) / 0.88) * (isDarkTheme ? 0.72 : 0.96);

          // Smoothly un-crop cover UVs to 100% full image so zero certificate text is clipped!
          if (rig.loadedTex) {
            rig.loadedTex.repeat.set(
              THREE.MathUtils.lerp(rig.coverRepeat.x, 1, e),
              THREE.MathUtils.lerp(rig.coverRepeat.y, 1, e)
            );
            rig.loadedTex.offset.set(
              THREE.MathUtils.lerp(rig.coverOffset.x, 0, e),
              THREE.MathUtils.lerp(rig.coverOffset.y, 0, e)
            );
          }
        }
      });

      // E. Unified Physically Consistent 3D Catenary Clothesline (ZERO perspective break, ZERO stretched tail!)
      if (cardRigs.length > 0) {
        const firstS = pinCoordsS[0];
        const lastS = pinCoordsS[cardRigs.length - 1];

        // Start smoothly past the bottom-left viewport edge while staying safely in front of the camera near plane
        const maxLocalZ = (camZ - 0.85) / Math.max(0.5, sizeScale);
        const minSafeS = (maxLocalZ - anchorZ) / stepZ; // negative since stepZ < 0
        const sStart = Math.max(firstS - 3.6, minSafeS);

        // End naturally along the EXACT same 3D catenary right through the top-right corner (zero kink!)
        const sEnd = Math.max(lastS + 14.5, 17.5 / densityBoost);

        // Subtle, taut-yet-natural weight micro-sag ONLY between adjacent wooden clothespins
        const localMicroSag = 0.052 * Math.min(1.25, densityBoost);

        cable.updateParametric(sStart, sEnd, (s, out) => {
          evalGlobalCatenary(s, out);
          out.y += 0.02; // Align dead-center through the metal spring coil inside every clothespin waist!

          if (cardRigs.length > 1 && s > firstS && s < lastS) {
            // Find enclosing pin span (pins are strictly increasing by 1.0 in `s`)
            const spanIdx = Math.min(
              cardRigs.length - 2,
              Math.max(0, Math.floor(s - firstS))
            );
            const localT = s - (firstS + spanIdx);
            out.y -= localMicroSag * 4 * localT * (1 - localT);
          }
        });
      }

      // F. Solid Clean Studio Canvas Veil (fades clothesline & other prints cleanly to pure canvas!)
      const veilEase = easeInOutCubic(maxFlyT);
      if (veilEase > 0.005) {
        veilMesh.visible = true;
        veilMat.opacity = Math.min(1, veilEase * 1.04);
        veilPos.copy(camera.position).addScaledVector(camForward, distFull + 2.5);
        veilMesh.position.copy(veilPos);
        veilMesh.quaternion.copy(camera.quaternion);
      } else {
        veilMesh.visible = false;
      }

      // G. Two-Pass WebGL Render (Pass 1: clothesline + veil; Pass 2: crisp flying fullscreen print!)
      renderer.clear();
      renderer.render(scene, camera);
      if (maxFlyT > 0.01) {
        renderer.clearDepth();
        renderer.render(overlayScene, camera);
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      themeObs.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("click", onClick);

      cardRigs.forEach((rig) => {
        rig.frontMat.dispose();
        rig.shadowMat.dispose();
        rig.fallbackTex.dispose();
        rig.loadedTex?.dispose();
      });
      boardGeo.dispose();
      photoGeo.dispose();
      hangShadowMat.dispose();
      shadowGeo.dispose();
      shadowTex.dispose();
      foamRimTex.dispose();
      pinGeos.dispose();
      veilGeo.dispose();
      veilMat.dispose();
      cable.dispose();
      woodTex.dispose();
      woodMat.dispose();
      woodSideMat.dispose();
      metalMat.dispose();
      foamTopMat.dispose();
      foamRightMat.dispose();
      foamFrontRimMat.dispose();
      backPaperMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [items, targetPosRef, currentPosRef, dragMovedRef]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full z-10"
      aria-label="Interactive 3D Hangline Clothesline Gallery"
    />
  );
}
