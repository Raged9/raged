"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as THREE from "three";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Volume2,
  VolumeX,
  CheckCircle2,
  X,
  Navigation,
  RotateCcw,
} from "lucide-react";
import {
  WORLD_LANDMARKS,
  BOOK_WIDTH,
  BOOK_DEPTH,
  type WorldLandmark,
} from "@/data/world-landmarks";
import { triggerCloudTransition } from "@/components/boarding-pass";
import {
  CardstockPalette,
  createAntiqueWaveCluster,
  createOrigamiPaperPlane,
  createPaperFiberTexture,
  createPopUpCloud,
  createPopUpGalleon,
  createPopUpKraken,
  createTriFoldMedievalMapTextures,
  type WaveClusterRig,
} from "./papercraftUtils";
import {
  buildBookDecorations,
  buildDecorativePalmIslets,
  buildDecorativeSeaBuoys,
  buildPapercraftLandmark,
  buildPapercraftLighthouse,
  type BuiltLandmarkRig,
} from "./papercraftLandmarks";

const LANDING_RADIUS = 4.65;

/** Smooth cubic ease-in-out for physical parchment wing unfolding */
function easeInOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

/** Underdamped spring curve for authentic pop-up book cardstock springing upright */
function popUpSpring(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return 1 - Math.exp(-5.2 * t) * Math.cos(10.8 * t);
}

/** Procedural antique parchment & woodcut foley audio */
function playParchmentFoley(
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
  muted: boolean,
  type: "unfold" | "swoosh" | "land"
) {
  if (muted || typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!audioCtxRef.current) {
      audioCtxRef.current = new AudioCtx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    const now = ctx.currentTime;

    if (type === "land") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(420, now);
      osc.frequency.exponentialRampToValueAtTime(680, now + 0.09);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.14);
      return;
    }

    const dur = type === "unfold" ? 0.55 : 0.16;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.sin((i / data.length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * (type === "unfold" ? 0.05 : 0.055);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = type === "unfold" ? 1.1 : 1.9;
    filter.frequency.setValueAtTime(type === "unfold" ? 1150 : 940, now);
    filter.frequency.exponentialRampToValueAtTime(type === "unfold" ? 440 : 390, now + dur);
    src.connect(filter);
    filter.connect(ctx.destination);
    src.start(now);
  } catch {
    // Ignore browser autoplay restrictions
  }
}

export default function PaperWorldLobby() {
  const router = useRouter();
  const reduceMotion = Boolean(useReducedMotion());

  const mountRef = useRef<HTMLDivElement>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [nearbyLandmark, setNearbyLandmark] = useState<WorldLandmark | null>(null);
  const [blueprintModal, setBlueprintModal] = useState<WorldLandmark | null>(null);
  const [muted, setMuted] = useState(false);
  const [isLaunching, setIsLaunching] = useState(false);
  const [mapReady, setMapReady] = useState(reduceMotion);

  const mutedRef = useRef(false);
  mutedRef.current = muted;
  const nearbyRef = useRef<WorldLandmark | null>(null);
  const modalOpenRef = useRef(false);
  modalOpenRef.current = Boolean(blueprintModal);

  const simRef = useRef({
    x: -2.8,
    z: 2.2,
    vx: 0,
    vz: 0,
    heading: -Math.PI * 0.2,
    bank: 0,
    pitch: 0,
    autopilot: null as { x: number; z: number } | null,
    camTargetX: 0,
    camTargetZ: 0.6,
    keys: new Set<string>(),
    hoveredLandmarkId: null as string | null,
    sequenceStart: 0,
    replayTrigger: false,
    rippleRequest: null as { x: number; z: number } | null,
    notifiedReady: reduceMotion,
  });

  const handleLandOnLandmark = useCallback(
    (landmark: WorldLandmark) => {
      if (isLaunching) return;
      playParchmentFoley(audioCtxRef, mutedRef.current, "land");

      if (landmark.status === "live" && landmark.route) {
        setIsLaunching(true);
        const dest = landmark.route;
        router.prefetch(dest);
        triggerCloudTransition({
          onMidpoint: () => {
            router.push(dest);
          },
          onComplete: () => {
            setIsLaunching(false);
          },
        });
      } else {
        setBlueprintModal(landmark);
      }
    },
    [router, isLaunching]
  );

  const flyToLandmark = useCallback(
    (landmark: WorldLandmark, autoLandIfClose = true) => {
      const sim = simRef.current;
      const dist = Math.hypot(sim.x - landmark.worldX, sim.z - landmark.worldZ);
      if (autoLandIfClose && dist < LANDING_RADIUS * 0.9) {
        handleLandOnLandmark(landmark);
        return;
      }
      playParchmentFoley(audioCtxRef, mutedRef.current, "swoosh");
      sim.autopilot = { x: landmark.worldX, z: landmark.worldZ + 1.25 };
      sim.rippleRequest = { x: landmark.worldX, z: landmark.worldZ + 1.25 };
    },
    [handleLandOnLandmark]
  );

  // Replay the full Folded-Map -> Unfold Wings -> Pop-Up Rise spectacle!
  const handleReplayMapFold = useCallback(() => {
    playParchmentFoley(audioCtxRef, mutedRef.current, "unfold");
    simRef.current.replayTrigger = true;
    simRef.current.notifiedReady = false;
    setMapReady(false);
  }, []);

  useEffect(() => {
    router.prefetch("/typewriter");
    router.prefetch("/split-bill");
    router.prefetch("/dino");
    router.prefetch("/");
  }, [router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBlueprintModal(null);
        return;
      }
      if (modalOpenRef.current) return;

      const key = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(key)) {
        e.preventDefault();
        simRef.current.keys.add(key);
        simRef.current.autopilot = null;
      } else if ((e.key === "Enter" || e.key === " ") && nearbyRef.current) {
        e.preventDefault();
        handleLandOnLandmark(nearbyRef.current);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.keys.delete(e.key.toLowerCase());
    };

    const onBlur = () => {
      simRef.current.keys.clear();
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [handleLandOnLandmark]);

  // =========================================================================
  // THREE.JS 3D FOLDING MEDIEVAL CARTOGRAPHY POP-UP WORLD
  // =========================================================================
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Warm dark aged-oak cartographer's study table backdrop
    const deskBgHex = 0x221912;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(deskBgHex);
    scene.fog = new THREE.FogExp2(deskBgHex, 0.011);

    const camera = new THREE.PerspectiveCamera(
      32,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.5,
      190
    );
    camera.position.set(0, 18, 20);
    camera.lookAt(0, 0.5, 0);

    // Warm antique lantern / golden sunlit library lighting
    const hemiLight = new THREE.HemisphereLight(0xfff1d6, 0x3b2a1c, 1.02);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe9c2, 1.85);
    sunLight.position.set(17, 30, 15);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 6;
    sunLight.shadow.camera.far = 92;
    const sd = 27;
    sunLight.shadow.camera.left = -sd;
    sunLight.shadow.camera.right = sd;
    sunLight.shadow.camera.top = sd;
    sunLight.shadow.camera.bottom = -sd;
    sunLight.shadow.bias = -0.00045;
    sunLight.shadow.radius = 3.0;
    scene.add(sunLight);

    const coolFill = new THREE.DirectionalLight(0xa3bfca, 0.36);
    coolFill.position.set(-22, 14, -14);
    scene.add(coolFill);

    // Shared parchment bump & engraved palette
    const fiberBump = createPaperFiberTexture();
    const palette = new CardstockPalette(fiberBump);

    // Aged dark-oak cartographer's desk surface
    const deskTex = (() => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext("2d")!;
      ctx.fillStyle = "#2A1F16";
      ctx.fillRect(0, 0, 512, 512);
      for (let y = 0; y < 512; y += 3) {
        ctx.fillStyle = y % 6 === 0 ? "rgba(18,12,7,0.32)" : "rgba(74,52,32,0.16)";
        ctx.fillRect(0, y, 512, 2);
      }
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(6, 5);
      return t;
    })();
    const deskMat = new THREE.MeshStandardMaterial({
      map: deskTex,
      roughness: 0.9,
      metalness: 0.02,
      bumpMap: fiberBump,
      bumpScale: 0.02,
    });
    const deskMesh = new THREE.Mesh(new THREE.PlaneGeometry(190, 150), deskMat);
    deskMesh.rotation.x = -Math.PI / 2;
    deskMesh.position.y = -0.35;
    deskMesh.receiveShadow = true;
    scene.add(deskMesh);

    // =========================================================================
    // 1. REAL 3-PANEL GATEFOLD ANTIQUE PARCHMENT MAP (Starts Folded Shut!)
    // =========================================================================
    const mapTex = createTriFoldMedievalMapTextures();
    const panelW = BOOK_WIDTH / 3;
    const panelThick = 0.16;

    // Un-mirrored exterior cover texture for the folded right flap (so "CARTA MARINA • IT-1030" reads cleanly!)
    const rightBackTex = mapTex.backCover.clone();
    rightBackTex.needsUpdate = true;
    rightBackTex.wrapS = THREE.RepeatWrapping;
    rightBackTex.repeat.x = -1;
    rightBackTex.offset.x = 1;

    const parchmentEdgeMat = palette.edgeMat;
    const plainBackMat = palette.get("#CDB489", 0.95, "parchment");
    const sealCoverMat = new THREE.MeshStandardMaterial({
      map: rightBackTex,
      roughness: 0.94,
      metalness: 0.0,
      bumpMap: fiberBump,
      bumpScale: 0.04,
    });

    const makePanelMaterials = (topTex: THREE.CanvasTexture, bottomMat: THREE.Material) => {
      const topMat = new THREE.MeshStandardMaterial({
        map: topTex,
        roughness: 0.94,
        metalness: 0.0,
        bumpMap: fiberBump,
        bumpScale: 0.03,
      });
      return [
        parchmentEdgeMat,
        parchmentEdgeMat,
        topMat, // +Y face (printed medieval map inside!)
        bottomMat, // -Y face (exterior cover visible when folded shut!)
        parchmentEdgeMat,
        parchmentEdgeMat,
      ];
    };

    // Center stationary map panel (y spans -panelThick..0.00)
    const centerGeo = new THREE.BoxGeometry(panelW - 0.02, panelThick, BOOK_DEPTH);
    const centerPanel = new THREE.Mesh(centerGeo, makePanelMaterials(mapTex.center, plainBackMat));
    centerPanel.position.set(0, -panelThick / 2, 0);
    centerPanel.castShadow = true;
    centerPanel.receiveShadow = true;
    scene.add(centerPanel);

    // Left folding wing (hinged at x = -panelW / 2)
    // When closed at rotation.z = -PI EXACTLY (zero tilt!), inverted panel spans y = +0.03..+0.19 -> ZERO clipping!
    const leftWingPivot = new THREE.Group();
    leftWingPivot.position.set(-panelW / 2, 0.0, 0);
    const leftGeo = new THREE.BoxGeometry(panelW - 0.02, panelThick, BOOK_DEPTH);
    leftGeo.translate(-panelW / 2, -panelThick / 2, 0);
    const leftPanel = new THREE.Mesh(leftGeo, makePanelMaterials(mapTex.left, plainBackMat));
    leftPanel.castShadow = true;
    leftPanel.receiveShadow = true;
    leftWingPivot.add(leftPanel);
    scene.add(leftWingPivot);

    // Right folding wing (hinged at x = +panelW / 2) — carries the Wax Seal cover on top!
    // When closed at rotation.z = +PI EXACTLY (zero tilt!), inverted panel spans y = +0.23..+0.39 -> ZERO clipping!
    const rightWingPivot = new THREE.Group();
    rightWingPivot.position.set(panelW / 2, 0.0, 0);
    const rightGeo = new THREE.BoxGeometry(panelW - 0.02, panelThick, BOOK_DEPTH);
    rightGeo.translate(panelW / 2, -panelThick / 2, 0);
    const rightPanel = new THREE.Mesh(rightGeo, makePanelMaterials(mapTex.right, sealCoverMat));
    rightPanel.castShadow = true;
    rightPanel.receiveShadow = true;
    rightWingPivot.add(rightPanel);
    scene.add(rightWingPivot);

    // Start physically FOLDED SHUT perfectly parallel (zero tilt -> zero edge clipping!)
    if (!reduceMotion) {
      leftWingPivot.rotation.z = -Math.PI;
      rightWingPivot.rotation.z = Math.PI;
      leftWingPivot.position.y = 0.035;
      rightWingPivot.position.y = 0.235;
    }

    // =========================================================================
    // 2. ALL POP-UP BOOK ELEMENTS (Emerge AFTER the 3-Panel Map Unfolds!)
    // =========================================================================
    const landmarkRigs: BuiltLandmarkRig[] = WORLD_LANDMARKS.map((lm, idx) => {
      const rig = buildPapercraftLandmark(lm, palette, idx);
      if (!reduceMotion) {
        rig.root.visible = false;
        rig.hingeGroup.rotation.x = -Math.PI / 2;
        rig.signGroup.rotation.x = -Math.PI / 2;
      }
      scene.add(rig.root);
      return rig;
    });

    // 10 Sculpted 2-Layer Woodcut Wave Clusters scattered ONLY in open sea channels (guaranteed clear of all islands!)
    const waveSpots: Array<{
      x: number;
      z: number;
      scale: number;
      flipX?: boolean;
      shade: "deep" | "slate" | "verdigris";
    }> = [
      { x: -6.8, z: -8.8, scale: 0.92, shade: "slate" },
      { x: 7.0, z: -8.6, scale: 0.9, flipX: true, shade: "verdigris" },
      { x: -6.2, z: -2.0, scale: 1.0, shade: "deep" },
      { x: 6.4, z: -1.8, scale: 0.98, flipX: true, shade: "slate" },
      { x: -1.6, z: 5.8, scale: 1.0, shade: "verdigris" },
      { x: -5.4, z: 4.4, scale: 0.9, flipX: true, shade: "deep" },
      { x: 6.2, z: 4.2, scale: 0.92, shade: "slate" },
      { x: -3.2, z: 9.8, scale: 1.02, shade: "deep" },
      { x: -18.2, z: 7.6, scale: 0.88, flipX: true, shade: "verdigris" },
      { x: 18.2, z: 7.8, scale: 0.9, shade: "slate" },
    ];
    const waveClusters: WaveClusterRig[] = waveSpots.map((cfg, idx) => {
      const rig = createAntiqueWaveCluster({
        x: cfg.x,
        z: cfg.z,
        scale: cfg.scale,
        flipX: cfg.flipX,
        seed: idx + 1,
        shade: cfg.shade,
        bumpMap: fiberBump,
      });
      if (!reduceMotion) {
        rig.hingeGroup.visible = false;
        rig.hingeGroup.rotation.x = -Math.PI / 2;
      }
      scene.add(rig.hingeGroup);
      return rig;
    });

    // POP-UP SEA MONSTER KRAKEN (South-East Sea, just like the uploaded reference!)
    const kraken = createPopUpKraken(fiberBump);
    kraken.hingeGroup.position.set(3.4, 0.04, 8.8);
    if (!reduceMotion) {
      kraken.hingeGroup.visible = false;
      kraken.hingeGroup.rotation.x = -Math.PI / 2;
    }
    scene.add(kraken.hingeGroup);

    // 2 POP-UP 2D WOODCUT MEDIEVAL GALLEON SHIPS (Western & Eastern sea passages!)
    const shipWest = createPopUpGalleon(fiberBump, true);
    shipWest.hingeGroup.position.set(-16.2, 0.05, 0.4);
    const shipEast = createPopUpGalleon(fiberBump, false);
    shipEast.hingeGroup.position.set(16.0, 0.05, 0.6);
    const ships = [
      { rig: shipWest, baseX: -16.2, baseZ: 0.4, phase: 0.3 },
      { rig: shipEast, baseX: 16.0, baseZ: 0.6, phase: 2.4 },
    ];
    ships.forEach((s) => {
      if (!reduceMotion) {
        s.rig.hingeGroup.visible = false;
        s.rig.hingeGroup.rotation.x = -Math.PI / 2;
      }
      scene.add(s.rig.hingeGroup);
    });

    // Rear 3-row Cross-Hatched Medieval Mountains + 3-Layer Northern Parchment Coastline
    const { horizonHinge, northCoastGroup } = buildBookDecorations(palette);
    if (!reduceMotion) {
      northCoastGroup.visible = false;
      horizonHinge.visible = false;
      horizonHinge.rotation.x = -Math.PI / 2;
    }
    scene.add(northCoastGroup, horizonHinge);

    // 3D Papercraft Coastal Lighthouse (Mercusuar) with continuously rotating twin light beams!
    const lighthouse = buildPapercraftLighthouse(palette);
    if (!reduceMotion) {
      lighthouse.root.visible = false;
      lighthouse.hingeGroup.rotation.x = -Math.PI / 2;
    }
    scene.add(lighthouse.root);

    // 6 Small Organic Palm Islets scattered across open sea channels + 2 bobbing coastal buoys
    const palmIslets = buildDecorativePalmIslets(palette);
    palmIslets.forEach((isl) => {
      if (!reduceMotion) {
        isl.root.visible = false;
        isl.hingeGroup.rotation.x = -Math.PI / 2;
      }
      scene.add(isl.root);
    });

    const seaBuoys = buildDecorativeSeaBuoys(palette);
    seaBuoys.forEach((b) => {
      if (!reduceMotion) b.group.visible = false;
      scene.add(b.group);
    });

    // Floating Vintage Engraved Parchment Clouds
    const clouds = [
      { x: -16, y: 4.6, z: -10.4, scale: 1.02, speed: 0.52 },
      { x: 3.5, y: 5.2, z: -2.2, scale: 0.84, speed: 0.42 },
      { x: 16.5, y: 4.4, z: 9.6, scale: 0.94, speed: 0.48 },
    ].map((cfg, idx) => {
      const mesh = createPopUpCloud(palette, cfg.scale);
      mesh.position.set(cfg.x, cfg.y, cfg.z);
      mesh.rotation.x = -0.15;
      if (!reduceMotion) mesh.visible = false;
      scene.add(mesh);
      return { mesh, speed: cfg.speed, baseY: cfg.y, phase: idx * 2.2 };
    });

    // Vellum Origami Glider (Player Vehicle)
    const planeGroup = createOrigamiPaperPlane(palette);
    planeGroup.position.set(simRef.current.x, 3.0, simRef.current.z);
    if (!reduceMotion) planeGroup.visible = false;
    scene.add(planeGroup);

    // Parchment confetti contrail pool
    const puffGeo = new THREE.OctahedronGeometry(0.13, 0);
    const puffMat = palette.get("#EFE2C4", 0.92, "parchment");
    const puffs: Array<{ mesh: THREE.Mesh; age: number; maxAge: number }> = [];
    for (let i = 0; i < 24; i++) {
      const m = new THREE.Mesh(puffGeo, puffMat);
      m.visible = false;
      scene.add(m);
      puffs.push({ mesh: m, age: 99, maxAge: 0.85 });
    }
    let puffCursor = 0;
    let puffTimer = 0;

    // Click waypoint parchment ink ring
    const wpRingGeo = new THREE.RingGeometry(0.45, 0.72, 28);
    wpRingGeo.rotateX(-Math.PI / 2);
    const wpRingMat = new THREE.MeshBasicMaterial({
      color: "#F3E6C8",
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
    });
    const wpRing = new THREE.Mesh(wpRingGeo, wpRingMat);
    wpRing.position.y = 0.1;
    scene.add(wpRing);
    let wpRingAge = 99;

    // Raycaster for clicking islands or open chart
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const hitMeshes = landmarkRigs.map((r) => r.hitMesh);
    const bookPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hitPoint = new THREE.Vector3();

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (modalOpenRef.current || !simRef.current.notifiedReady) return;
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(hitMeshes, false);
      const hovId = hits.length > 0 ? (hits[0].object.userData.landmarkId as string) : null;
      simRef.current.hoveredLandmarkId = hovId;
      renderer.domElement.style.cursor = hovId ? "pointer" : "grab";
    };

    const onPointerClick = (e: MouseEvent) => {
      if (modalOpenRef.current || !simRef.current.notifiedReady) return;
      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNdc, camera);

      const islandHits = raycaster.intersectObjects(hitMeshes, false);
      if (islandHits.length > 0) {
        const lmId = islandHits[0].object.userData.landmarkId as string;
        const lm = WORLD_LANDMARKS.find((l) => l.id === lmId);
        if (lm) {
          flyToLandmark(lm, true);
          return;
        }
      }

      if (raycaster.ray.intersectPlane(bookPlane, hitPoint)) {
        const clampedX = Math.max(-BOOK_WIDTH / 2 + 2, Math.min(BOOK_WIDTH / 2 - 2, hitPoint.x));
        const clampedZ = Math.max(-BOOK_DEPTH / 2 + 2, Math.min(BOOK_DEPTH / 2 - 2, hitPoint.z));
        playParchmentFoley(audioCtxRef, mutedRef.current, "swoosh");
        simRef.current.autopilot = { x: clampedX, z: clampedZ };
        simRef.current.rippleRequest = { x: clampedX, z: clampedZ };
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("click", onPointerClick);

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

    // =========================================================================
    // 60FPS ANIMATION LOOP:
    // Phase 1 (0.0s -> 1.45s): Folded Wax-Sealed Map Unfolds Open (Right Wing -> Left Wing)
    // Phase 2 (1.35s -> 2.7s): Pop-Up Book Elements Spring Up (Waves, Kraken, Galleons, Islands, Mountains)
    // Phase 3 (Interactive): Full Origami Flight & Living Medieval Diorama!
    // =========================================================================
    let rafId = 0;
    let lastTime = performance.now();
    simRef.current.sequenceStart = lastTime;

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const sim = simRef.current;

      if (sim.replayTrigger) {
        sim.replayTrigger = false;
        sim.sequenceStart = now;
      }

      const elapsed = reduceMotion ? 10 : (now - sim.sequenceStart) / 1000;

      // --- STAGE 1: SEQUENTIAL ZERO-CLIPPING 3-PANEL GATEFOLD MAP UNFOLDING ---
      // Right flap opens FIRST (0.28s -> 1.00s); Left flap opens SECOND (0.76s -> 1.48s) so they never intersect!
      const rightOpenT = easeInOutCubic((elapsed - 0.28) / 0.72);
      const leftOpenT = easeInOutCubic((elapsed - 0.76) / 0.72);

      rightWingPivot.rotation.z = Math.PI * (1 - rightOpenT);
      leftWingPivot.rotation.z = -Math.PI * (1 - leftOpenT);
      // Clean vertical stacking clearance when closed -> flush coplanar (y = 0) when flat!
      rightWingPivot.position.y = 0.235 * (1 - rightOpenT);
      leftWingPivot.position.y = 0.035 * (1 - leftOpenT);

      // Once map wings are fully open (~1.5s), unlock interactive flight HUD!
      const popStart = 1.48;
      if (elapsed >= popStart + 0.35 && !sim.notifiedReady) {
        sim.notifiedReady = true;
        setMapReady(true);
      }

      const popElapsed = Math.max(0, elapsed - popStart);

      // --- STAGE 2: POP-UP ELEMENTS EMERGING OUT OF THE OPEN PARCHMENT ---
      // A. Northern Parchment Coastline Shelves + Rear Mountain Range
      if (popElapsed > 0.02) {
        northCoastGroup.visible = true;
        horizonHinge.visible = true;
        if (!reduceMotion) {
          const coastGrow = Math.min(1, popElapsed / 0.35);
          northCoastGroup.scale.set(1, 0.05 + coastGrow * 0.95, 1);
          const u = popUpSpring(popElapsed / 1.15);
          horizonHinge.rotation.x = (-Math.PI / 2) * (1 - u);
        } else {
          northCoastGroup.scale.set(1, 1, 1);
          horizonHinge.rotation.x = 0;
        }
      } else {
        northCoastGroup.visible = false;
        horizonHinge.visible = false;
      }

      // B. 10 Sculpted Open-Sea Woodcut Wave Clusters (scattered organically across water!)
      waveClusters.forEach((wc, idx) => {
        const delay = 0.08 + idx * 0.055;
        if (popElapsed > delay) {
          wc.hingeGroup.visible = true;
          if (!reduceMotion) {
            const u = popUpSpring((popElapsed - delay) / 0.92);
            const unfoldRot = (-Math.PI / 2) * (1 - u);
            const gentleRock = Math.sin(now * 0.0017 + wc.phase) * 0.06;
            wc.hingeGroup.rotation.x = unfoldRot + gentleRock;
            wc.hingeGroup.position.x =
              wc.baseX + Math.sin(now * 0.0011 + wc.phase) * wc.swayAmp;
          } else {
            wc.hingeGroup.rotation.x = 0;
          }
        } else {
          wc.hingeGroup.visible = false;
        }
      });

      // C. Pop-Up KRAKEN Sea Monster (rises dramatically & writhes its tentacles!)
      const krakenDelay = 0.55;
      if (popElapsed > krakenDelay) {
        kraken.hingeGroup.visible = true;
        if (!reduceMotion) {
          const u = popUpSpring((popElapsed - krakenDelay) / 1.05);
          kraken.hingeGroup.rotation.x = (-Math.PI / 2) * (1 - u);
          kraken.tentaclesBack.rotation.z = Math.sin(now * 0.0022) * 0.075;
          kraken.tentaclesFront.rotation.z = Math.cos(now * 0.0028) * 0.085;
          kraken.hingeGroup.position.y = 0.04 + Math.sin(now * 0.002) * 0.08;
        } else {
          kraken.hingeGroup.rotation.x = 0;
        }
      } else {
        kraken.hingeGroup.visible = false;
      }

      // D. 2 Pop-Up 2D Woodcut Medieval Galleon Ships
      const shipDelay = 0.42;
      ships.forEach((s, i) => {
        if (popElapsed > shipDelay + i * 0.14) {
          s.rig.hingeGroup.visible = true;
          if (!reduceMotion) {
            const u = popUpSpring((popElapsed - shipDelay - i * 0.14) / 0.95);
            s.rig.hingeGroup.rotation.x = (-Math.PI / 2) * (1 - u);
            s.rig.hingeGroup.rotation.z = Math.sin(now * 0.0018 + s.phase) * 0.065;
            s.rig.hingeGroup.position.x = s.baseX + Math.sin(now * 0.0007 + s.phase) * 0.45;
          } else {
            s.rig.hingeGroup.rotation.x = 0;
          }
        } else {
          s.rig.hingeGroup.visible = false;
        }
      });

      // D2. 3D Papercraft Lighthouse (Mercusuar) with Continuously Rotating Twin Beacon Light!
      const lighthouseDelay = 0.28;
      if (popElapsed > lighthouseDelay || reduceMotion) {
        lighthouse.root.visible = true;
        if (!reduceMotion) {
          const terraceGrow = Math.min(1, (popElapsed - lighthouseDelay) / 0.35);
          lighthouse.root.scale.set(1, 0.05 + terraceGrow * 0.95, 1);
          const u = popUpSpring((popElapsed - lighthouseDelay - 0.06) / 1.05);
          lighthouse.hingeGroup.rotation.x = (-Math.PI / 2) * (1 - u);
          // Smooth continuous 360° soft golden beacon sweep + gentle warm candlelight pulse
          lighthouse.beaconRotor.rotation.y += dt * 0.95;
          lighthouse.lanternLight.intensity = 1.8 + Math.sin(now * 0.0036) * 0.25;
        } else {
          lighthouse.root.scale.set(1, 1, 1);
          lighthouse.hingeGroup.rotation.x = 0;
          lighthouse.lanternLight.intensity = 1.8;
        }
      } else {
        lighthouse.root.visible = false;
        lighthouse.lanternLight.intensity = 0;
      }

      // D3. 6 Small Random Palm Islets (Pop-Up & Gentle Tropical Breeze Sway!)
      palmIslets.forEach((isl, idx) => {
        const delay = 0.26 + idx * 0.075;
        if (popElapsed > delay || reduceMotion) {
          isl.root.visible = true;
          if (!reduceMotion) {
            const terraceGrow = Math.min(1, (popElapsed - delay) / 0.32);
            isl.root.scale.set(1, 0.05 + terraceGrow * 0.95, 1);
            const u = popUpSpring((popElapsed - delay - 0.05) / 0.95);
            const breeze = Math.sin(now * 0.0018 + isl.phase) * 0.032;
            isl.hingeGroup.rotation.x = (-Math.PI / 2) * (1 - u);
            isl.hingeGroup.rotation.z = breeze;
          } else {
            isl.root.scale.set(1, 1, 1);
            isl.hingeGroup.rotation.x = 0;
            isl.hingeGroup.rotation.z = 0;
          }
        } else {
          isl.root.visible = false;
        }
      });

      // D4. Bobbing Nautical Bell Buoys
      seaBuoys.forEach((b, idx) => {
        const delay = 0.52 + idx * 0.12;
        if (popElapsed > delay || reduceMotion) {
          b.group.visible = true;
          if (!reduceMotion) {
            const s = Math.min(1, (popElapsed - delay) / 0.4);
            b.group.scale.setScalar(s);
            b.group.position.y = b.baseY + Math.sin(now * 0.0024 + b.phase) * 0.06;
            b.group.rotation.z = Math.sin(now * 0.0021 + b.phase) * 0.11;
            b.group.rotation.x = Math.cos(now * 0.0018 + b.phase) * 0.08;
          } else {
            b.group.scale.setScalar(1);
          }
        } else {
          b.group.visible = false;
        }
      });

      // E. Vintage Clouds
      if (popElapsed > 0.65) {
        const cloudScale = reduceMotion ? 1 : Math.min(1, (popElapsed - 0.65) / 0.6);
        clouds.forEach((c) => {
          c.mesh.visible = true;
          c.mesh.scale.setScalar(cloudScale);
          if (!reduceMotion) {
            c.mesh.position.x += c.speed * dt;
            if (c.mesh.position.x > BOOK_WIDTH / 2 + 5) c.mesh.position.x = -BOOK_WIDTH / 2 - 5;
            c.mesh.position.y = c.baseY + Math.sin(now * 0.0014 + c.phase) * 0.2;
          }
        });
      } else {
        clouds.forEach((c) => (c.mesh.visible = false));
      }

      // --- FLIGHT PHYSICS (active once chart unfolds!) ---
      const keys = sim.keys;
      let ax = 0;
      let az = 0;
      if (sim.notifiedReady) {
        if (keys.has("arrowleft") || keys.has("a")) ax -= 1;
        if (keys.has("arrowright") || keys.has("d")) ax += 1;
        if (keys.has("arrowup") || keys.has("w")) az -= 1;
        if (keys.has("arrowdown") || keys.has("s")) az += 1;
      }

      if (ax !== 0 || az !== 0) {
        const len = Math.hypot(ax, az);
        ax /= len;
        az /= len;
        sim.vx += ax * 32 * dt;
        sim.vz += az * 32 * dt;
      } else if (sim.autopilot && sim.notifiedReady) {
        const dx = sim.autopilot.x - sim.x;
        const dz = sim.autopilot.z - sim.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.55) {
          sim.autopilot = null;
        } else {
          const desiredSpeed = Math.min(13.5, Math.max(3.6, dist * 3.0));
          sim.vx += ((dx / dist) * desiredSpeed - sim.vx) * Math.min(1, dt * 6.5);
          sim.vz += ((dz / dist) * desiredSpeed - sim.vz) * Math.min(1, dt * 6.5);
        }
      }

      const drag = Math.exp(-3.4 * dt);
      sim.vx *= drag;
      sim.vz *= drag;
      const speed = Math.hypot(sim.vx, sim.vz);
      if (speed > 14.5) {
        sim.vx = (sim.vx / speed) * 14.5;
        sim.vz = (sim.vz / speed) * 14.5;
      }

      sim.x = Math.max(-BOOK_WIDTH / 2 + 1.8, Math.min(BOOK_WIDTH / 2 - 1.8, sim.x + sim.vx * dt));
      sim.z = Math.max(-BOOK_DEPTH / 2 + 1.8, Math.min(BOOK_DEPTH / 2 - 1.8, sim.z + sim.vz * dt));

      if (speed > 0.35) {
        const targetHeading = Math.atan2(-sim.vx, -sim.vz);
        let diff = targetHeading - sim.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        sim.heading += diff * Math.min(1, dt * 10);
        sim.bank += (Math.max(-0.55, Math.min(0.55, diff * 0.72)) - sim.bank) * Math.min(1, dt * 9);
      } else {
        sim.bank *= Math.exp(-6 * dt);
      }
      sim.pitch += (Math.min(0.16, speed * 0.012) - sim.pitch) * Math.min(1, dt * 8);

      // Proximity to 5 Medieval Landmarks
      let closest: WorldLandmark | null = null;
      let closestDist = LANDING_RADIUS;
      if (sim.notifiedReady) {
        for (const lm of WORLD_LANDMARKS) {
          const dist = Math.hypot(sim.x - lm.worldX, sim.z - lm.worldZ);
          if (dist < closestDist) {
            closestDist = dist;
            closest = lm;
          }
        }
      }
      const closestId = closest ? closest.id : null;
      if (closestId !== (nearbyRef.current?.id ?? null)) {
        nearbyRef.current = closest;
        setNearbyLandmark(closest);
      }

      // F. 5 Antique Parchment Landmarks Pop-Up & Proximity Spring
      landmarkRigs.forEach((rig, idx) => {
        const lmDelay = 0.14 + idx * 0.12;
        if (popElapsed <= lmDelay && !reduceMotion) {
          rig.root.visible = false;
          return;
        }
        rig.root.visible = true;

        const isNear = closestId === rig.landmark.id;
        const isHov = sim.hoveredLandmarkId === rig.landmark.id;
        const active = isNear || isHov;

        if (!reduceMotion) {
          const terraceGrow = Math.min(1, (popElapsed - lmDelay) / 0.35);
          rig.root.scale.set(1, 0.05 + terraceGrow * 0.95, 1);

          const u = popUpSpring((popElapsed - lmDelay - 0.08) / 1.15);
          const baseTilt = (-Math.PI / 2) * (1 - u);
          const activePop = active ? Math.sin(now * 0.008) * 0.032 : 0;
          rig.hingeGroup.rotation.x = baseTilt + activePop;

          const signU = popUpSpring((popElapsed - lmDelay - 0.22) / 0.95);
          rig.signGroup.rotation.x = (-Math.PI / 2) * (1 - signU) - 0.16;

          const targetScale = active ? 1.065 : 1.0;
          rig.hingeGroup.scale.x += (targetScale - rig.hingeGroup.scale.x) * Math.min(1, dt * 10);
          rig.hingeGroup.scale.y += (targetScale - rig.hingeGroup.scale.y) * Math.min(1, dt * 10);
          rig.hingeGroup.scale.z += (targetScale - rig.hingeGroup.scale.z) * Math.min(1, dt * 10);

          rig.spinners.forEach((sp) => {
            sp.rotation.z -= dt * (active ? 2.4 : 0.85);
          });
        } else {
          rig.root.scale.set(1, 1, 1);
          rig.hingeGroup.rotation.x = 0;
          rig.signGroup.rotation.x = -0.16;
        }

        const ringMat = rig.ringMesh.material as THREE.MeshBasicMaterial;
        ringMat.opacity += ((active ? 0.85 : 0) - ringMat.opacity) * Math.min(1, dt * 10);
      });

      // G. Origami Vellum Glider Swoop-In & Flight
      if (popElapsed > 0.65 || reduceMotion) {
        planeGroup.visible = true;
        const appearT = reduceMotion ? 1 : Math.min(1, (popElapsed - 0.65) / 0.6);
        const hoverBob = reduceMotion ? 0 : Math.sin(now * 0.0042) * 0.16;
        const targetAlt = (closest ? 2.2 : 2.95) + (1 - appearT) * 5.5;
        planeGroup.position.x = sim.x;
        planeGroup.position.z = sim.z;
        planeGroup.position.y += (targetAlt + hoverBob - planeGroup.position.y) * Math.min(1, dt * 7);
        planeGroup.scale.setScalar(0.3 + appearT * 0.7);
        planeGroup.rotation.set(0, 0, 0);
        planeGroup.rotateY(sim.heading);
        planeGroup.rotateX(-sim.pitch);
        planeGroup.rotateZ(sim.bank);
      } else {
        planeGroup.visible = false;
      }

      // Contrail puffs
      puffTimer += dt;
      if (speed > 1.2 && puffTimer > 0.045 && planeGroup.visible) {
        puffTimer = 0;
        const p = puffs[puffCursor];
        puffCursor = (puffCursor + 1) % puffs.length;
        p.mesh.position.set(
          sim.x + Math.sin(sim.heading) * 1.0,
          planeGroup.position.y - 0.05,
          sim.z + Math.cos(sim.heading) * 1.0
        );
        p.mesh.scale.setScalar(1);
        p.mesh.visible = true;
        p.age = 0;
      }
      for (const p of puffs) {
        if (p.age < p.maxAge) {
          p.age += dt;
          const k = 1 - p.age / p.maxAge;
          if (k <= 0) p.mesh.visible = false;
          else {
            p.mesh.scale.setScalar(k * 0.95);
            p.mesh.rotation.y += dt * 2.5;
          }
        }
      }

      // Waypoint ripple
      if (sim.rippleRequest) {
        wpRing.position.set(sim.rippleRequest.x, 0.1, sim.rippleRequest.z);
        wpRingAge = 0;
        sim.rippleRequest = null;
      }
      if (wpRingAge < 0.65) {
        wpRingAge += dt;
        const prog = wpRingAge / 0.65;
        wpRing.scale.setScalar(0.5 + prog * 2.1);
        wpRingMat.opacity = Math.max(0, (1 - prog) * 0.85);
      } else {
        wpRingMat.opacity = 0;
      }

      // --- CAMERA: Starts zoomed dramatically on the Folded Wax-Sealed Map, then pulls back as it opens! ---
      const isCompact = (container.clientWidth || window.innerWidth) < 768;
      const openCamT = easeInOutCubic((elapsed - 0.25) / 1.55);

      const followStrength = isCompact ? 0.72 : 0.34;
      const desiredTargetX = sim.notifiedReady ? sim.x * followStrength : 0;
      const desiredTargetZ = sim.notifiedReady ? sim.z * followStrength + 0.5 : 0;

      sim.camTargetX += (desiredTargetX - sim.camTargetX) * Math.min(1, dt * 4.5);
      sim.camTargetZ += (desiredTargetZ - sim.camTargetZ) * Math.min(1, dt * 4.5);

      const closedHeight = 16.5;
      const closedDistZ = 18.0;
      const openHeight = isCompact ? 24.5 : 21.2;
      const openDistZ = isCompact ? 29.8 : 28.8;

      const camHeight = closedHeight + (openHeight - closedHeight) * openCamT;
      const camDistZ = closedDistZ + (openDistZ - closedDistZ) * openCamT;

      camera.position.set(sim.camTargetX, camHeight, sim.camTargetZ + camDistZ);
      camera.lookAt(sim.camTargetX, 0.55, sim.camTargetZ);

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("click", onPointerClick);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material?.dispose();
          }
        }
      });
      waveClusters.forEach((wc) => wc.textures.forEach((t) => t.dispose()));
      kraken.textures.forEach((t) => t.dispose());
      ships.forEach((s) => s.rig.texture.dispose());
      lighthouse.beamTexture.dispose();
      mapTex.left.dispose();
      mapTex.center.dispose();
      mapTex.right.dispose();
      mapTex.backCover.dispose();
      rightBackTex.dispose();
      deskTex.dispose();
      palette.dispose();
      fiberBump.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [flyToLandmark, reduceMotion]);

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none bg-[#221912]">
      {/* Full-Viewport Three.js Folding Medieval Map Canvas */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Subtle Tilt-Shift Macro Lens Edge Blur (Top & Bottom) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-20 z-20 backdrop-blur-[2px]"
        style={{
          maskImage: "linear-gradient(to bottom, rgba(0,0,0,0.8), rgba(0,0,0,0))",
          WebkitMaskImage: "linear-gradient(to bottom, rgba(0,0,0,0.8), rgba(0,0,0,0))",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-24 z-20 backdrop-blur-[2px]"
        style={{
          maskImage: "linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0))",
          WebkitMaskImage: "linear-gradient(to top, rgba(0,0,0,0.8), rgba(0,0,0,0))",
        }}
      />

      {/* Warm Candlelight Vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-20"
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 58%, rgba(16, 10, 6, 0.42) 100%)",
        }}
      />

      {/* =================================================================
          TOP SOLID ANTIQUARIAN PARCHMENT HUD BAR (Single-Line Crisp Cartography!)
         ================================================================= */}
      <header className="fixed top-4 left-4 right-4 z-40 flex items-center justify-between gap-2 pointer-events-none">
        {/* Left: Back to Home */}
        <div className="flex items-center gap-2 shrink-0 pointer-events-auto">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#F2E4C6] hover:bg-[#FAF0D7] text-[#1C1006] border-2 border-[#3C2817] shadow-[0_4px_14px_rgba(0,0,0,0.45)] text-[14px] leading-none whitespace-nowrap font-cartography transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0 text-[#1C1006]" />
            <span className="hidden sm:inline">Return</span>
          </Link>
        </div>

        {/* Center: Quick Island Jump Bar (Desktop) */}
        <nav
          aria-label="Quick island jump"
          className={`hidden lg:flex items-center gap-1 p-1 rounded-md bg-[#F2E4C6] border-2 border-[#3C2817] shadow-[0_4px_14px_rgba(0,0,0,0.45)] shrink-0 pointer-events-auto transition-opacity duration-500 ${
            mapReady ? "opacity-100" : "opacity-0 pointer-events-none"
          }`}
        >
          {WORLD_LANDMARKS.map((lm) => {
            const active = nearbyLandmark?.id === lm.id;
            return (
              <button
                key={`nav-${lm.id}`}
                type="button"
                onClick={() => flyToLandmark(lm, true)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-[14px] leading-none whitespace-nowrap font-cartography transition-all cursor-pointer ${
                  active
                    ? "bg-[#2A1B0E] text-[#FAF0D8]"
                    : "bg-[#F2E4C6] text-[#1C1006] hover:bg-[#E4D1AA]"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0 border border-[#1C1006]/40"
                  style={{ backgroundColor: lm.accent }}
                />
                <span>{lm.shortName}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Controls Hint + Refold Map + Sound Toggle */}
        <div className="flex items-center gap-2 shrink-0 pointer-events-auto">
          <div className="hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-[#F2E4C6] border-2 border-[#3C2817] shadow-[0_4px_14px_rgba(0,0,0,0.45)] leading-none whitespace-nowrap text-[#1C1006]">
            <kbd className="px-1.5 py-0.5 rounded bg-[#2A1B0E] text-[#FAF0D8] font-mono font-bold text-[10px] leading-none">
              WASD
            </kbd>
            <span className="text-[#3C2817]/60 text-[11px]">/</span>
            <span className="font-cartography text-[13.5px] leading-none">Click Chart</span>
          </div>

          {!reduceMotion && (
            <button
              type="button"
              onClick={handleReplayMapFold}
              title="Fold and unfold the medieval pop-up chart"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#F2E4C6] hover:bg-[#FAF0D7] text-[#1C1006] border-2 border-[#3C2817] shadow-[0_4px_14px_rgba(0,0,0,0.45)] text-[14px] leading-none whitespace-nowrap font-cartography transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0 text-[#8E2920]" />
              <span className="hidden md:inline">Refold Map</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
            className="p-2 rounded-md bg-[#F2E4C6] hover:bg-[#FAF0D7] text-[#1E1208] border-2 border-[#3C2817] shadow-[0_4px_14px_rgba(0,0,0,0.45)] transition-all cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* =================================================================
          BOTTOM SOLID PARCHMENT CARTOUCHE CARD + MOBILE DOCK
         ================================================================= */}
      <div className="fixed bottom-4 left-4 right-4 z-40 flex flex-col items-center gap-2.5 pointer-events-none">
        <AnimatePresence mode="wait">
          {!mapReady ? (
            <motion.div
              key="unfolding-caption"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="pointer-events-auto px-5 py-2 rounded-md bg-[#F2E4C6] border-2 border-[#3C2817] shadow-[0_8px_24px_rgba(0,0,0,0.48)] text-[15px] font-parchment italic text-[#1C1006]"
            >
              Unfolding Map…
            </motion.div>
          ) : nearbyLandmark ? (
            <motion.div
              key={nearbyLandmark.id}
              initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.96 }}
              transition={{ type: "spring", stiffness: 420, damping: 28 }}
              className="pointer-events-auto w-full max-w-lg rounded-md bg-[#F2E4C6] border-2 border-[#3A2616] shadow-[0_14px_36px_rgba(0,0,0,0.52)] p-3.5 sm:p-4 flex items-center gap-3.5"
            >
              {/* Crimson Wax Seal Roman Numeral Badge */}
              <div
                className="w-12 h-14 sm:w-14 sm:h-16 rounded shrink-0 flex flex-col items-center justify-center text-[#FAF0D8] font-cartography shadow-inner border-2 border-[#2A1B0E]/40"
                style={{ backgroundColor: nearbyLandmark.accent }}
              >
                <span className="text-[10px] leading-none opacity-90">Isle</span>
                <span className="text-[22px] leading-none mt-0.5">{nearbyLandmark.issueNo}</span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[12.5px] leading-none font-cartography text-[#3A2616]">
                    {nearbyLandmark.code}
                  </span>
                </div>
                <h2
                  style={{ color: "#1C1006" }}
                  className="font-parchment italic text-[22px] sm:text-[25px] text-[#1C1006] leading-tight truncate mt-0.5"
                >
                  {nearbyLandmark.name}
                </h2>
                <p
                  style={{ color: "#3A2616" }}
                  className="font-parchment text-[14.5px] text-[#3A2616] line-clamp-1 mt-0.5"
                >
                  {nearbyLandmark.tagline}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleLandOnLandmark(nearbyLandmark)}
                className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded text-[14px] leading-none whitespace-nowrap font-cartography text-[#FAF0D8] border-2 border-[#26180D]/40 shadow-md hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                style={{ backgroundColor: nearbyLandmark.accent }}
              >
                <span>{nearbyLandmark.status === "live" ? "Dock Here" : "Inspect"}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="flight-hint"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="pointer-events-auto px-4 py-2 rounded-md bg-[#F2E4C6] border-2 border-[#3C2817] shadow-[0_8px_24px_rgba(0,0,0,0.45)] text-[15px] font-parchment italic text-[#1C1006] flex items-center gap-2"
            >
              <Navigation className="w-3.5 h-3.5 shrink-0 text-[#8E2920]" />
              <span>Steer across the sea or click any charted isle to anchor</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile / Tablet Quick-Jump Solid Parchment Tabs */}
        {mapReady && (
          <div className="lg:hidden pointer-events-auto flex items-center gap-1.5 overflow-x-auto max-w-full px-2 py-1.5 rounded-md bg-[#F2E4C6] border-2 border-[#3C2817] shadow-[0_8px_24px_rgba(0,0,0,0.45)]">
            {WORLD_LANDMARKS.map((lm) => {
              const active = nearbyLandmark?.id === lm.id;
              return (
                <button
                  key={`mob-${lm.id}`}
                  type="button"
                  onClick={() => flyToLandmark(lm, true)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded text-[13px] leading-none font-cartography whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? "bg-[#2A1B0E] text-[#FAF0D8]"
                      : "bg-[#F2E4C6] text-[#1C1006] hover:bg-[#E4D1AA]"
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0 border border-[#1C1006]/40"
                    style={{ backgroundColor: lm.accent }}
                  />
                  <span>{lm.shortName}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* =================================================================
          ANTIQUE PARCHMENT BLUEPRINT SCROLL MODAL
         ================================================================= */}
      <AnimatePresence>
        {blueprintModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setBlueprintModal(null)}
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-[#140D08]/70 backdrop-blur-sm"
          >
            <motion.div
              initial={reduceMotion ? false : { opacity: 0, scale: 0.9, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ type: "spring", stiffness: 400, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md rounded-md bg-[#F2E4C6] border-[3px] border-[#382414] shadow-[0_24px_60px_rgba(0,0,0,0.55)] p-6 text-[#1E1208]"
            >
              <button
                type="button"
                onClick={() => setBlueprintModal(null)}
                aria-label="Close chart scroll"
                className="absolute top-4 right-4 p-1.5 rounded bg-[#281A0E]/10 hover:bg-[#8E2920] hover:text-[#F6EBD3] text-[#1E1208] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex items-center gap-4 mb-4">
                <div
                  className="w-16 h-16 rounded shrink-0 flex flex-col items-center justify-center text-[#F6EBD3] font-cartography shadow-md border-2 border-[#281A0E]/30"
                  style={{ backgroundColor: blueprintModal.accent }}
                >
                  <span className="text-[9px] uppercase tracking-[0.18em] opacity-85">ISLE</span>
                  <span className="text-2xl font-extrabold leading-none mt-0.5">
                    {blueprintModal.issueNo}
                  </span>
                </div>
                <div className="pr-6">
                  <p className="text-[12px] font-cartography text-[#382414]">
                    {blueprintModal.code}
                  </p>
                  <h3
                    style={{ color: "#1C1006" }}
                    className="font-parchment italic text-[26px] text-[#1C1006] leading-tight mt-0.5"
                  >
                    {blueprintModal.name}
                  </h3>
                </div>
              </div>

              <p className="font-parchment text-[16.5px] text-[#281A0E] leading-relaxed mb-4">
                {blueprintModal.description}
              </p>

              <div className="rounded bg-[#E5D4B1] border border-[#382414]/30 p-3.5 mb-5">
                <div className="text-[12px] font-cartography text-[#382414] mb-2">
                  Planned Instruments
                </div>
                <ul className="space-y-1.5">
                  {blueprintModal.features.map((feat, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 font-parchment text-[15.5px] text-[#1C1006]"
                    >
                      <CheckCircle2
                        className="w-4 h-4 shrink-0 mt-0.5"
                        style={{ color: blueprintModal.accent }}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex items-center justify-between gap-3">
                <span className="text-[14px] font-parchment italic text-[#382414] inline-flex items-center gap-1.5">
                  <Compass className="w-3.5 h-3.5" />
                  <span>100% browser-side craft</span>
                </span>
                <button
                  type="button"
                  onClick={() => setBlueprintModal(null)}
                  className="px-4 py-2 rounded bg-[#2A1C10] hover:bg-[#8E2920] text-[#F4E6C8] text-[13.5px] leading-none font-cartography transition-colors cursor-pointer"
                >
                  Continue Voyage
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
