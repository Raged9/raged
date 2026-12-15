# Third-Party Licenses, Credits & Design Attributions

This portfolio (`edgar-portfolio-frontend`) is authored by **Christopher Edgar ("Raged")**.  
Below is a complete record of every third-party open-source component, design inspiration, font family, and package used throughout the project from its initial build through the latest features.

---

## 1. Ported / Adapted Open-Source Components

### Interactive Boarding Pass (`components/boarding-pass/`)
- **Source:** [jal-co/boarding-pass](https://github.com/jal-co/boarding-pass)
- **License:** MIT License
- **Usage & Modifications:** Adapted the controlled tear-off physics, perforation fiber-bridge rendering, and keyboard-accessible stub detachment interaction. Customized with Edgar's own flight metadata (`IT-1030`), synthesized Web Audio paper foley (`tearSound.ts`), and a custom fullscreen cloud transition (`CloudTransition.tsx`) leading to `/world`.

### 3D Physics Lanyard / ID Card (`components/contact/ReactBitsLanyard.tsx`, `LanyardBadge.tsx`)
- **Source:** [DavidHDev/react-bits](https://github.com/DavidHDev/react-bits) (Lanyard component)
- **License:** MIT + Commons Clause (see upstream `LICENSE.md` — permitted for use in personal and commercial websites/applications; redistribution as a standalone competing UI component library is restricted)
- **Usage & Modifications:** Adapted the Three.js 3D lanyard physics and strap simulation, customized with procedural high-resolution front/back ID card textures, dot-matrix branding, custom woven lanyard strap textures, and raycast `passthrough` layering for the `/portfolio` hero section.

---

## 2. Design & Concept Inspirations (Original Implementations)

The components below were written from scratch in this repository while drawing structural, visual, or interaction inspiration from external creators. No proprietary assets, photographs, or personal data were copied.

### Portfolio Information Architecture & Visual Flow (`Hero.tsx`, `Projects.tsx`, `OffScreen.tsx`, `Navbar.tsx`, `Footer.tsx`)
- **Inspiration:** [thatcreativetayo/tayo](https://github.com/thatcreativetayo/tayo) by Tayo
- **License / Terms:** Reference repository patterns (typically MIT across author's public repos)
- **Notes:** Used solely as structural inspiration for single-page pacing, dashed vertical page margins, hero project marquee, project case-study modal, and off-screen photo spread. All copy, photography, project entries, CMS integration, and custom interactive elements are original to Edgar.

### Hangline 3D Certificate Clothesline Gallery (`components/contact/HanglineGallery.tsx`, `HanglineThreeCanvas.tsx`)
- **Inspiration:** [hangline.framer.website](https://hangline.framer.website) by Mahmud Azimov
- **Notes:** Independent Three.js WebGL + React re-implementation inspired by the suspended wooden-clothespin gallery aesthetic and live camera controls, extended with extruded 3D birch clothespins, dynamic catenary wire physics, damped pendulum cursor breeze, mobile scroll ergonomics, wheel-capture UX, and backend CMS integration.

### 3D Folding Medieval Pop-Up Map Overworld (`app/world/`, `components/world/`)
- **Inspiration:**
  - [xikhar/papercraft](https://github.com/xikhar/papercraft) (**MIT License**) — inspired the 3D Three.js pop-up book cardstock aesthetic, hinged unfolding spring physics, and tilt-shift macro framing.
  - Classic medieval nautical cartography & pop-up book diorama craft — inspired the 3-panel gatefold parchment opening animation, copperplate wave clusters, pop-up Kraken, galleon ships, and wax-sealed cover.
- **Notes:** Built from scratch using Three.js procedural geometry and Canvas2D textures.

### Chrome Dino Runner Tribute (`app/dino/page.tsx`, `components/sections/DinoDotMatrix.tsx`)
- **Inspiration:** Google Chrome Offline T-Rex Runner (part of the [Chromium Project](https://source.chromium.org/chromium/chromium/src/+/main:components/neterror/resources/offline.js), **BSD-3-Clause License**)
- **Notes:** Independent HTML5 Canvas re-implementation honoring the classic T-Rex endless runner with delta-time normalized physics, pure outline pixel clouds, pixelated desert horizon bumps, ducking mechanics, and custom flying paper-airplane obstacles.

### Type-O-Matic Vintage Typewriter Terminal (`app/typewriter/`, `components/sections/TypingGame.tsx`)
- **Author:** Original design and implementation by Christopher Edgar ("Raged"), inspired by vintage Royal Model 10 mechanical typewriters and playful blocky pixel typography.

---

## 3. Fonts & Typography

| Font Family | Source / Author | License | Where Used |
|---|---|---|---|
| **Monocraft** (`public/Monocraft.otf`) | [IdreesInc/Monocraft](https://github.com/IdreesInc/Monocraft) | **SIL Open Font License 1.1 (OFL-1.1)** *(font files)* | Typing Game (`/typewriter`) |
| **Poppins** | Google Fonts (Indian Type Foundry) | **SIL OFL-1.1** | Primary UI & display typography |
| **IBM Plex Mono** | Google Fonts (IBM) | **SIL OFL-1.1** | Boarding Pass, badges & monospace telemetry |
| **Caveat** | Google Fonts (Pablo Impallari) | **SIL OFL-1.1** | Handwritten accents & Polaroid captions |
| **Borel** | Google Fonts (Rosalie Wagner) | **SIL OFL-1.1** | Decorative script accents |
| **Anton** | Google Fonts (Vernon Adams) | **SIL OFL-1.1** | Condensed Hangline gallery display titles |
| **Press Start 2P** | Google Fonts (CodeMan38) | **SIL OFL-1.1** | Retro pixel fallback font |
| **Cinzel** | Google Fonts (Natanael Gama) | **SIL OFL-1.1** | Medieval Cartography HUD titles (`/world`) |
| **Crimson Pro** | Google Fonts (Jacques Le Bailly) | **SIL OFL-1.1** | Medieval Cartography body serif (`/world`) |
| **Inter** (`public/`) | Google Fonts (Rasmus Andersson) | **SIL OFL-1.1** | Local font asset |
| **Piazzolla** (`public/`) | Google Fonts (Huerta Tipográfica) | **SIL OFL-1.1** | Local font asset |

---

## 4. Open-Source Libraries & Tooling (`package.json`)

| Package | License | Purpose |
|---|---|---|
| `next` | MIT | React App Router framework |
| `react`, `react-dom` | MIT | UI library |
| `typescript` | Apache-2.0 | Static typing |
| `tailwindcss`, `postcss`, `autoprefixer` | MIT | Utility-first CSS & styling pipeline |
| `motion` (Framer Motion) | MIT | Animations, boarding pass tear & UI transitions |
| `three`, `@types/three` | MIT | WebGL 3D rendering (3D Lanyard, 3D Hangline Gallery & 3D Pop-Up Map `/world`) |
| `lucide-react` | ISC | UI icons |
| `@hugeicons/react`, `@hugeicons/core-free-icons` | MIT / Hugeicons Free | Free icon set |
| `clsx`, `tailwind-merge` | MIT | Conditional Tailwind class merging |
| `@opennextjs/cloudflare`, `wrangler` | MIT / Apache-2.0 | Deployment & build adapters |

---

## 5. Standard License Notice (MIT)

For all MIT-licensed components listed above (including `jal-co/boarding-pass`, `xikhar/papercraft`, Three.js, Motion, Next.js, React, and Tailwind CSS):

> Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:
>
> The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.
>
> THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
