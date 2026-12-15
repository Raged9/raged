export interface WorldLandmark {
  id: string;
  code: string;
  issueNo: string;
  name: string;
  shortName: string;
  tagline: string;
  description: string;
  /** 3D parchment map coordinates (X: -20..20, Z: -13..13) */
  worldX: number;
  worldZ: number;
  route?: string;
  status: "live" | "soon";
  /** Antique wax/pigment accent color */
  accent: string;
  /** Parchment & olive/ochre medieval map land tones */
  terraceLight: string;
  terraceMid: string;
  features: string[];
}

export const BOOK_WIDTH = 44;
export const BOOK_DEPTH = 28;

export const WORLD_LANDMARKS: WorldLandmark[] = [
  {
    id: "typewriter",
    code: "CHART I",
    issueNo: "I",
    name: "Type-O-Matic Keep",
    shortName: "Typewriter",
    tagline: "Vintage Olive Typing Terminal & Leaderboard",
    description:
      "Test your typing speed and accuracy on an interactive Royal Model 10 olive typewriter with mechanical keystrokes and global WPM rankings.",
    worldX: -13.2,
    worldZ: -5.4,
    route: "/typewriter",
    status: "live",
    accent: "#4E6647", // Antique moss ink
    terraceLight: "#E8D8B8",
    terraceMid: "#CBB891",
    features: [
      "Real-time WPM & accuracy telemetry",
      "Synthesized mechanical typewriter audio",
      "Persistent global PostgreSQL leaderboard",
    ],
  },
  {
    id: "split-bill",
    code: "CHART II",
    issueNo: "II",
    name: "Split Bill Tavern",
    shortName: "Split Bill",
    tagline: "Tactile Receipt Splitter for Group Hangouts",
    description:
      "Divide dinner bills effortlessly — add dishes, assign friends per item, auto-split tax, service charge, and discounts, then export a crisp receipt summary.",
    worldX: 0.0,
    worldZ: -7.4,
    route: "/split-bill",
    status: "live",
    accent: "#9E4631", // Burnt sienna wax
    terraceLight: "#EADAC0",
    terraceMid: "#D4BA92",
    features: [
      "Per-person & shared dish assignment",
      "Proportional tax, PB1, service & promo split",
      "One-click WhatsApp summary & paper receipt card",
    ],
  },
  {
    id: "pdf-mill",
    code: "CHART III",
    issueNo: "III",
    name: "PaperPress Mill",
    shortName: "PDF Tools",
    tagline: "Private Browser-Side PDF Workshop (iLovePDF Style)",
    description:
      "Merge, split, reorder pages, or turn photos into clean PDF documents right inside your browser — zero file uploads, 100% private and instant.",
    worldX: 13.4,
    worldZ: -5.0,
    status: "soon",
    accent: "#8E312B", // Venetian crimson ink
    terraceLight: "#E9D9BA",
    terraceMid: "#CEB58E",
    features: [
      "Merge multiple PDFs with drag-to-reorder",
      "Extract or split specific page ranges",
      "Convert JPG/PNG images into clean PDFs locally",
    ],
  },
  {
    id: "bg-remover",
    code: "CHART IV",
    issueNo: "IV",
    name: "Cutout Atelier",
    shortName: "BG Remover",
    tagline: "Instant Transparent PNG Cutout & Sticker Maker",
    description:
      "Strip backgrounds from portraits and product photos directly in-browser with AI cutout precision, preview before/after, and export crisp transparent PNGs.",
    worldX: -10.8,
    worldZ: 6.2,
    status: "soon",
    accent: "#365B6D", // Prussian cartographic ink
    terraceLight: "#E6D8B9",
    terraceMid: "#C5B494",
    features: [
      "100% local in-browser AI background removal",
      "Interactive before/after comparison slider",
      "Transparent PNG export or solid/sticker backdrop",
    ],
  },
  {
    id: "dino-desert",
    code: "CHART V",
    issueNo: "V",
    name: "Dino Fossil Dunes",
    shortName: "Dino Run",
    tagline: "Retro Runner Arcade & High-Score Challenge",
    description:
      "Take a quick flight break on the uncharted dunes — leap over engraved cacti, dodge desert hazards, and beat your local high score.",
    worldX: 11.4,
    worldZ: 5.8,
    route: "/dino",
    status: "live",
    accent: "#9C6E34", // Aged gold ochre
    terraceLight: "#EBDAB7",
    terraceMid: "#D4B684",
    features: [
      "60fps retro endless runner physics",
      "Synthesized chiptune sound effects",
      "Saved personal high-score tracking",
    ],
  },
];

export const FLIGHT_ROUTES: Array<{ from: string; to: string; cx: number; cz: number }> = [
  { from: "typewriter", to: "split-bill", cx: -6.6, cz: -8.6 },
  { from: "split-bill", to: "pdf-mill", cx: 6.8, cz: -8.4 },
  { from: "typewriter", to: "bg-remover", cx: -14.2, cz: 0.6 },
  { from: "bg-remover", to: "dino-desert", cx: 0.2, cz: 8.6 },
  { from: "pdf-mill", to: "dino-desert", cx: 14.4, cz: 0.8 },
  { from: "split-bill", to: "bg-remover", cx: -5.4, cz: -0.6 },
  { from: "split-bill", to: "dino-desert", cx: 6.0, cz: -0.8 },
];
