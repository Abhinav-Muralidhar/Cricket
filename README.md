# 🏏 Gully Cricket: Neighborhood Chaos

> **Play Live Now**: [https://playgully.vercel.app/](https://playgully.vercel.app/)

<p align="center">
  <img src="./public/og-image.jpg" alt="Gully Cricket: Neighborhood Chaos Game Preview" width="100%" />
</p>

A browser-based Indian street cricket game built with TypeScript, Canvas 2D, Three.js, and the Web Audio API. Playable directly in modern desktop and mobile browsers.

---

## Features and Gameplay Mechanics

### Core Features
* **Timing-Based Batting**: Swing timing relative to the sweet spot determines every outcome — **Six (6)**, **Four (4)**, **Three (3)**, **Two (2)**, **Single (1)**, **Dot (0)**, **Lucky Edge (4)**, or a **Hazard** hit.
* **Delivery Variety & Speed Scaling**: Starts with standard deliveries and introduces **Full Toss**, **Yorker**, and **Slower** balls from ball 5 onward, with progressive pace increases.
* **Balls Faced & High Score Tracking**: Live HUD, persistent `localStorage` best score, and shareable Game Over scorecards.
* **Milestone Overlays**: Celebratory popups appear at 50, 100, 150, 200, up to 450+ runs with fanfare audio and confetti.
* **Dressing Room & Assist Mode**: Customize the batter's look and jersey in the Profile & Closet (`👤`), toggle Timing Assist (`⚙`) to preview delivery types, or install as a PWA.
* **3-Life System**: Players start with 3 lives; hitting a neighborhood hazard or getting bowled costs 1 life, and losing all 3 ends the innings.

### Hazards and Targets
* **Window**: Hit on a very early lofted shot; shatters glass audio, awards 0 runs, and deducts 1 life.
* **AC Unit**: Hit on an early sliced drive; triggers sparks, awards 0 runs, and deducts 1 life.
* **Newspaper Uncle**: Hit on an early pop-up to the balcony; awards 0 runs and deducts 1 life.
* **Parked Car**: Hit on a late slash/edge; plays glass break and car alarm audio, awards 0 runs, and deducts 1 life.
* **Wicket**: Ball passes the batter and hits the stumps; sends bails flying with timber clatter audio, awards 0 runs, and deducts 1 life.

---

## How It Works

* **Layer 1 (Canvas 2D)**: Illustrated street background composited with animated sky clouds/birds, overhead wires, and atmospheric sunbeam grading.
* **Layer 2 (Three.js WebGL)**: 3D Mixamo batter and bowler meshes with custom matte toon shading, rim lighting, and inverted-hull outlines.
* **Layer 3 (Canvas 2D)**: Wickets, stitched leather ball physics and trail, impact shockwaves/sparks, and screen-space HUD overlays.
* **Audio**: Sound effects and Indian street ambience (birds and traffic horns) are synthesized at runtime with the Web Audio API — no audio files required.

---

## Controls

| Action | Desktop | Mobile / Touch |
| :--- | :--- | :--- |
| **Bowl / Bat** | Left Click / `Spacebar` | Tap Screen |
| **Mute / Unmute Audio** | `M` key / Settings (`⚙`) | Settings (`⚙`) |
| **Fullscreen Toggle** | `F` key / Top-right `⛶` icon (Title & Game Over) | Top-right `⛶` icon (Android, Title & Game Over) |
| **Profile & Closet** | Title `👤` icon | Title `👤` icon |
| **Debug Mode (Localhost)** | `D` key | — |

---

## Asset Pipeline

Mixamo FBX files with 4K embedded textures were converted to GLB, textures resized and recompressed, and geometry meshopt-compressed via [scripts/optimize-models.mjs](./scripts/optimize-models.mjs).
Animation takes were consolidated into a single shared file (`anims.glb`).
`public/models` totals **9.80 MB**: two character models (`batter.glb` 4.7 MB, `bowler.glb` 4.0 MB) and one shared animation file (`anims.glb` 1.1 MB).

---

## Tech Stack

* TypeScript (strict mode)
* Vite (with manual `three` vendor chunk splitting)
* Three.js
* Canvas 2D
* Web Audio API
* ESLint & Vitest
* GitHub Actions CI & Vercel

---

## Local Development

### Prerequisites
* [Node.js](https://nodejs.org/) (v18 or higher)
* `npm`

### Installation
```bash
# Clone the repository
git clone https://github.com/Abhinav-Muralidhar/cricket.git

# Navigate to project directory
cd cricket

# Install dependencies
npm install
```

### Run Dev Server
```bash
npm run dev
```
Open `http://localhost:5173` in your browser.

### Lint, Test & Build
```bash
npx tsc --noEmit   # Typecheck
npm run lint       # ESLint (src/)
npm test           # Vitest unit tests
npm run build      # Typecheck + production bundle into dist/
```

---

## Attributions and Credits

* **3D Character Bases & Skeletal Animations**: [Mixamo by Adobe](https://www.mixamo.com/)
* **Background Environment Artwork**: [Google AI Studio](https://aistudio.google.com/)  
* Source FBX files are not redistributed in this repo, and the character models and animations are used under Adobe's Mixamo terms.

---

## Author

Developed by **Abhinav M** ([GitHub](https://github.com/Abhinav-Muralidhar))