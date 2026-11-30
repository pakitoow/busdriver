# Trajet feature — session notes

This document explains everything that was done to build the **Trajet** (trip) feature of the BusDriver app: what was built, how it works, every file that was added, changed or removed, and the decisions behind them.

- **Branch:** `feature/trajet-screens`
- **Commit:** `00900a4` — *Add trajet screens: live GPS map, itinerary and end-of-service summary*
- **Stack:** Expo SDK 57, React Native 0.86, Expo Router 57, Reanimated 4.5, React 19, React Compiler enabled

---

## 1. The request

Build three screens inside the `trajet` feature folder, matching three mockups:

1. **Live trip** — map with the bus, next stop, progress, "Signaler" and "Arrêt desservi" buttons.
2. **Itinéraire** — timeline of the 14 stops of line 7.
3. **Service terminé** — end-of-service summary with mileage input.

Requirements:

- The GPS must be **animated** and **share the bus location**.
- **Front-end only** for now — no API yet, but ready to plug one in.
- Keep **all colours** from the theme.
- "Powerful" design with **3D animations** and strong UI/UX.

---

## 2. What was found in the project

| Finding | Consequence |
|---|---|
| `src/features/trajet/` existed but was **empty** (as were `communication`, `compte`, `journee`). | All trajet code was written from scratch there. |
| `src/constants/theme.ts` had been rewritten with the BusDriver style guide (`colors`, `radius`, `spacing`, `fonts`). | Everything uses these tokens. No new colours were invented except map-only shades. |
| The Expo starter components (`themed-text`, `app-tabs`, `hint-row`…) still imported `Colors`, `Fonts`, `Spacing`, `MaxContentWidth`, `BottomTabInset` — which **no longer exist** in the new theme. | The project did not typecheck. These starter files were removed (see §7). |
| `theme.ts` referenced **Plus Jakarta Sans** fonts that were not installed. | The font package was installed and loaded in the root layout. |
| No icon library, but `expo-symbols` was installed. | Icons use `expo-symbols` (SF Symbols on iOS, Material Symbols on Android/web). |
| The repo lives in WSL (`\\wsl.localhost\Ubuntu\...`), Node is installed in WSL via **nvm**. | All npm / Expo commands must be run **inside WSL** (see §9). |

---

## 3. Final route structure (Expo Router)

```
src/app/
├── _layout.tsx                 Root: fonts, splash, gestures, theme, TripProvider, Stack
├── fin-service.tsx             → Service terminé (full screen, no tab bar)
└── (tabs)/
    ├── _layout.tsx             Tab navigator with the custom TabBar
    ├── index.tsx               Accueil (placeholder + "Ouvrir le trajet en cours")
    ├── planning.tsx            Placeholder
    ├── messages.tsx            Placeholder
    ├── profil.tsx              Placeholder
    └── trajet/
        ├── _layout.tsx         Stack inside the Trajet tab
        ├── index.tsx           → Live trip screen
        └── itineraire.tsx      → Itinéraire (tab bar stays visible)
```

Route files are **one-line re-exports** of screens living in `src/features/trajet/screens/`. This follows the AGENTS.md rule: *keep non-route code outside `src/app/`*.

URLs: `/` · `/trajet` · `/trajet/itineraire` · `/fin-service` · `/planning` · `/messages` · `/profil`

---

## 4. How the feature works

### 4.1 Trip state — `TripProvider`

All trip state lives in one React context mounted in the **root layout**, so the simulation keeps running when you navigate between the live screen, the itinerary and the summary.

It exposes:

| Value | Meaning |
|---|---|
| `progress` | Reanimated shared value: **fractional stop index** (e.g. `3.4` = 40 % between stop 3 and stop 4). Animated on the UI thread. |
| `phase` | `driving` · `dwell` (stopped at a stop) · `done` (terminus reached) · `ended` (service ended by driver) |
| `nextStopIndex`, `servedCount` | Which stop the bus is heading to, how many are served |
| `clockMin`, `elapsedMin` | Simulated clock and elapsed time |
| `etaMin`, `distanceToNextM` | Time and distance to the next stop |
| `delayMin` | Estimated delay at next stop (positive = late, negative = early) |
| `reports`, `lastSharedAt` | Report count, last GPS publish time |
| `serveStop()`, `addReport()`, `endService()`, `resetTrip()`, `getSummary()` | Actions |

### 4.2 The GPS simulation

- **Time scale:** 1 real second = 6 seconds of service (`SIM_SPEED = 6`). A 4-minute leg takes 40 real seconds.
- **Start position:** `INITIAL_PROGRESS = 3.4` → between *Hôpital régional* and *Place du Marché*, which gives "dans 3 min · 850 m" and "12 min écoulées", matching the mockup.
- **Driving:** `progress` is animated with `withTiming` to the next stop. Full legs use an ease-in-out curve (bus accelerates, then brakes).
- **Arriving:** the animation callback calls `onArrive` on the JS thread (`scheduleOnRN`). Phase becomes `dwell`, a light haptic fires, and after `DWELL_MS = 3000` ms the stop is validated automatically.
- **"Arrêt desservi":**
  - if the bus is **at** a stop → validates it immediately;
  - if it is **driving** → fast-forwards the bus to the stop in 1.4 s, then validates.
- **Delay:** emerges naturally — dwell time adds real minutes to the clock, so delay builds up over the route (~3 min by the end, like the mockup). Serving early produces an "En avance" state.
- **End:** at the terminus, phase becomes `done` and the main button becomes "Terminer le service".

### 4.3 Location sharing (front-only, API-ready)

`services/location-sharing.ts`:

- Every **2 seconds** the provider publishes a `BusPosition` (bus number, line, latitude, longitude, heading, next stop index, timestamp).
- Map coordinates are converted to fake lat/lng with `worldToLatLng`.
- `publish()` currently stores the last position and notifies local subscribers.
- **To connect an API:** replace the body of `publish()` (marked `TODO(api)`). The interface does not change, nothing else needs editing.

### 4.4 The map and its 3D effect

The map is a **stylised city drawn with native Views**, not a map SDK and not SVG.

> **Why not SVG?** A city-sized SVG (~1500×2000 dp) is rasterised into a bitmap by `react-native-svg` on Android — tens of MB of memory. Native Views are drawn and transformed by the GPU for free. `react-native-svg` was installed at first, then **uninstalled** once unused.

Layers, from bottom to top:

1. **City layer** — ~170 blocks, each a "roof" over a darker "wall" (fake extrusion), some split into two buildings; 6 parks with trees; street labels ("AVENUE PRINCIPALE"…). Static and memoised: rendered once.
2. **Route layer** — white casing + navy line per segment; a grey "traveled" overlay grows with `progress`; an amber pulse runs from the bus to the next stop to show direction.
3. **Stop dots** — served (grey), upcoming (white ringed navy), terminus (thick ring).
4. **Next stop on the ground** — amber dot with a pulsing ring.
5. **Bus on the ground** — amber halo + expanding "GPS sharing" waves.
6. **Overlays (upright, not tilted)** — the bus pin (rounded amber square + stem) and the navy "Place du Marché" label.

**Camera:** the world is translated so the bus stays at a fixed anchor point (in the free space between the header and the bottom sheet). The camera follows the bus continuously.

**3D tilt:** the world plane gets `perspective(900) rotateX(0–48°) scale(...)`. The "3D / 2D" button springs between flat and tilted. A top **fog gradient** fades in when tilted to fake a horizon.

**Upright markers in 3D:** a child view can't "un-rotate" inside a perspective parent in React Native (no `preserve-3d`). So the pin and label live *outside* the plane, and their screen position is computed with `projectOnTiltedPlane()` — the same maths as the CSS transform. Verified visually: pin sits exactly on its ground halo, label sits over its stop, in both 2D and 3D.

**Intro animation:** on open, the camera starts zoomed out and tilted, then settles into the flat view over 1.4 s.

**Gestures:** drag to pan the map (`react-native-gesture-handler`). After you let go, it springs back to the bus after 5 s, or immediately with the recenter button.

**Label collision:** when the bus approaches the next stop, the label lifts above the pin so it stays readable.

### 4.5 Screen by screen

#### Live trip (`trajet-screen.tsx`)

- **Header card** — amber "7" badge, "Vers Campus universitaire", pulsing green dot "En service · GPS actif", "X min écoulées". Enters with a 3D flip (`FlipInEasyX`).
- **"Terminer le service"** pill — ends the service and opens the summary.
- **Map controls** — 3D/2D toggle (turns navy with amber text when active) and recenter.
- **Bottom sheet** (`next-stop-sheet.tsx`):
  - caption changes with phase: *Prochain arrêt* / *À l'arrêt* / *Terminus atteint* / *Service interrompu*;
  - stop name flips in (3D) every time it changes;
  - status pill: *À l'heure* (green) / *Retard +X min* (amber) / *En avance X min* (green);
  - "Arrêt X sur 14" + "Voir l'itinéraire ›";
  - progress bar driven **directly by the shared value** (moves continuously) with a shine sweep;
  - "Signaler" (outline) and "Arrêt desservi" (amber, glows/breathes while the bus is at a stop).
- **Report sheet** (`report-sheet.tsx`) — modal with 4 types (Retard / trafic, Incident voyageur, Problème technique, Autre), staggered entrance; selecting one increments the report count and shows a navy toast "Signalement envoyé : …".

#### Itinéraire (`itineraire-screen.tsx`)

- Back button, title, subtitle "Ligne 7 · vers Campus universitaire".
- Chips: "14 arrêts", "55 min", "Bus n° 214".
- Timeline card: served stops (navy check node + "Desservi"), current stop (amber row, pulsing node, "Dans X min" or "À quai"), upcoming (small grey node), terminus (navy ring + "Terminus").
- Live: it reads the same trip context, so it updates while open.
- Animations: header/chips/rows enter with staggered springs; the card flips in; rows **tilt back in 3D** ("cylinder" effect) as they scroll off the top; auto-scrolls to the current stop only if it's below the fold.

#### Service terminé (`fin-service-screen.tsx`)

- Navy gradient hero with an amber check badge that **flips in on the Y axis**, floats gently, emits shockwave rings and a **confetti burst**, with a success haptic.
- Départ → Arrivée card with a delay pill (+X min amber / −X min green, hidden if 0).
- 4 stat cards (Durée, Arrêts desservis, Distance, Signalements) that flip in one by one and **count up**.
- All values are **computed from the real trip**, not hard-coded.
- "Kilométrage de fin" input: number pad, thousands formatting as you type (`184 538`), amber focus ring, red border + **shake** + message if empty.
- "Valider et terminer": shows "Envoi…", then turns green "Service clôturé", then returns to Accueil and resets the trip.

---

## 5. Every file

### 5.1 Added — shared UI (`src/components/ui/`)

| File | Purpose |
|---|---|
| `app-text.tsx` | `AppText` with variants (`display`, `title`, `heading`, `body`, `bodyBold`, `label`, `caption`, `overline`, `number`) mapped to Plus Jakarta Sans weights. Default colour: `marine`. |
| `icon.tsx` | `Icon` registry wrapping `SymbolView`. Each name maps to an SF Symbol (iOS) and a Material Symbol (Android/web). Optional `bold`. Add new icons here. |
| `pressable-3d.tsx` | `Pressable3D`: button that sinks and tilts back in 3D on press, springs back, triggers haptics (`light`/`medium`/`success`/`none`). `containerStyle` styles the outer element (flex…). Also exports `triggerHaptic()` (no-op on web). |
| `shadows.ts` | Consistent `boxShadow` presets: `sm`, `md`, `lg`, `amber`. |
| `tab-bar.tsx` | Custom bottom tab bar: Accueil, Planning, Trajet, Messages (red badge "2"), Profil. Amber pill springs in behind the active icon, icon bounces, bold label, safe-area aware. |
| `placeholder-screen.tsx` | "Bientôt disponible" screen for tabs not built yet. |

### 5.2 Added — trajet feature (`src/features/trajet/`)

| File | Purpose |
|---|---|
| `data/line-7.ts` | Mock data: line info (number, origin, destination, bus 214, 18.4 km), the 14 stops with times, map street grid, route polyline, simulation constants (`SIM_SPEED`, `INITIAL_PROGRESS`, `DWELL_MS`). **Replace with API data later.** |
| `geometry.ts` | Route maths (all worklets, usable on UI thread): cumulative lengths, `ROUTE_SEGMENTS`, `pointAtDistance`, `pointAtProgress`, `STOP_POINTS`, `LEG_LENGTH`, `METERS_PER_UNIT`, and `projectOnTiltedPlane` for 3D marker placement. |
| `trip-context.tsx` | `TripProvider` + `useTrip()`: simulation engine, clock, ETA/distance/delay, stop validation, reports, end/reset, summary, 2-second GPS publishing. Also `scheduledMinutesAt()`. |
| `services/location-sharing.ts` | `locationSharing.publish / getLast / subscribe`, `BusPosition` type, `worldToLatLng`. API hook point. |
| `utils/format.ts` | `formatClock` (07:42), `formatDuration` (12 min / 1 h 05), `formatDistance` (850 m / 1,4 km), `formatKm` (18,4), `formatThousands` (184 538). French formatting. |
| `components/map/city-layer.tsx` | Static city: blocks with fake extrusion, parks, street labels. Exports `MAP_COLORS`. |
| `components/map/route-layer.tsx` | `RouteLayer` (casing, line, animated traveled part, flow pulse), `StopDots`, `NextStopGround`, `BusGround`. |
| `components/map/live-map.tsx` | `LiveMap` (camera follow, 3D plane, pan gesture, fog, overlays), `useMapCamera()` (pan/tilt/intro values, `recenter`, `setTilted`), `BusPin`, `StopLabel`. |
| `components/trip-header-card.tsx` | Top card with line badge, destination, live GPS dot, elapsed minutes. |
| `components/next-stop-sheet.tsx` | Bottom sheet: next stop, ETA, delay pill, progress bar, action buttons. |
| `components/report-sheet.tsx` | "Signaler" modal and `REPORT_KINDS`. |
| `screens/trajet-screen.tsx` | Live trip screen assembling map, header, controls, sheet, report modal, toast. |
| `screens/itineraire-screen.tsx` | Itinerary timeline screen. |
| `screens/fin-service-screen.tsx` | Summary screen: success badge, stats, mileage input, submit. |

### 5.3 Added — routes (`src/app/`)

| File | Purpose |
|---|---|
| `(tabs)/_layout.tsx` | `Tabs` from `expo-router/js-tabs` with `tabBar={TabBar}`, headers hidden. |
| `(tabs)/index.tsx` | Accueil placeholder with a button to open the current trip. |
| `(tabs)/planning.tsx`, `messages.tsx`, `profil.tsx` | Placeholders. |
| `(tabs)/trajet/_layout.tsx` | Stack for trajet ↔ itinéraire. |
| `(tabs)/trajet/index.tsx` | Re-exports `TrajetScreen`. |
| `(tabs)/trajet/itineraire.tsx` | Re-exports `ItineraireScreen`. |
| `fin-service.tsx` | Re-exports `FinServiceScreen`. Opens from the bottom, swipe-back disabled. |

### 5.4 Modified

| File | Change |
|---|---|
| `src/app/_layout.tsx` | Rewritten: loads Plus Jakarta Sans (500/700/800), keeps splash until fonts are ready, wraps in `GestureHandlerRootView`, navigation theme using `fond`/`marine`, `TripProvider`, dark status bar, root `Stack` with `(tabs)` and `fin-service`. |
| `package.json` / `package-lock.json` | Added `@expo-google-fonts/plus-jakarta-sans`, `expo-linear-gradient`, `expo-haptics`; dev: `eslint`, `eslint-config-expo` (added by `expo lint`). |
| `src/constants/theme.ts` | **Your own edit** (comment header, comment removed on `spacing`) — not changed by me, included in the commit because you asked to commit everything. |

### 5.5 Added — config

| File | Purpose |
|---|---|
| `eslint.config.js` | Generated by the first `npx expo lint` run (Expo's standard config). |

### 5.6 Removed (Expo starter template)

All of these were broken by the new theme (they imported tokens that no longer exist) and were unused by the new app:

`src/app/index.tsx`, `src/app/explore.tsx`, `src/components/app-tabs.tsx`, `app-tabs.web.tsx`, `themed-text.tsx`, `themed-view.tsx`, `hint-row.tsx`, `web-badge.tsx`, `external-link.tsx`, `animated-icon.tsx`, `animated-icon.web.tsx`, `animated-icon.module.css`, `ui/collapsible.tsx`, `src/hooks/use-theme.ts`, `use-color-scheme.ts`, `use-color-scheme.web.ts`.

They remain in git history (`git show 4ea890f:<path>`) if ever needed.

---

## 6. Design system usage

- **Colours:** only `theme.ts` tokens — `marine` (text, route, nodes), `ambre` (line badge, bus, next stop, primary buttons, progress), `fond` (backgrounds), `blanc` (cards), `texteSecondaire`, `bordure`, `succes`/`succesFond` (GPS, "Desservi", on time), `alerte`/`alerteFond` (delay, active tab pill, current row), `danger`/`dangerFond` (end service, badge, errors).
  Map-only extra shades (streets, roofs, walls, parks) are in `MAP_COLORS` in `city-layer.tsx`.
- **Radius:** `radius.sm/md/lg/xl`. **Spacing:** `spacing(n)` = n × 8 px.
- **Fonts:** `fonts.medium/bold/extraBold` through `AppText`.

---

## 7. Animation & 3D summary

| Where | Effect |
|---|---|
| Map | Camera fly-in, 3D tilt toggle with perspective, fake building extrusion, fog horizon, bus movement with braking, GPS waves, next-stop pulse, direction pulse, label lift |
| Header card / stop name / stat cards | 3D flip-in (`FlipInEasyX`) |
| All main buttons | `Pressable3D` — 3D press tilt + spring + haptics |
| "Arrêt desservi" | Breathing amber glow while at a stop |
| Progress bar | Continuous fill from shared value + shine sweep |
| Tab bar | Springing amber pill + icon bounce |
| Itinerary | Staggered row entrance, pulsing current node, 3D "cylinder" scroll |
| Summary | Y-axis flip badge, floating, shockwave rings, confetti, count-up numbers, input shake |
| Report sheet / toast | Spring slide-in, staggered options, toast in/out |

All continuous animations run on the **UI thread** (Reanimated worklets). The JS thread only updates once per second (clock/ETA) and on stop changes.

---

## 8. Verification performed

| Check | Result |
|---|---|
| `npx tsc --noEmit` | ✅ passes |
| `npx expo lint` | ✅ passes (after switching some shared-value writes to `.get()` / `.set()`, required by the React Compiler lint rules) |
| `npx expo export --platform web` | ✅ bundles, all 15 static routes generated |
| Rendered in headless Chrome, 390×844 mobile emulation | ✅ all 3 screens render, **no console errors** |
| Interactive flow (Arrêt desservi → Signaler → Retard → Terminer le service) | ✅ bus fast-forwards, next stop changes to *Parc municipal*, toast appears, summary shows 5/14 stops and 1 report |
| 3D mode | ✅ projection aligns pin/label with ground markers |

Fixes made from those screenshots: header title was truncated (font reduced), the stop label was hidden by the pin when the bus approached (label now lifts), the itinerary auto-scroll pushed the header off-screen (now only scrolls when needed).

**Not yet verified:** on a physical iOS/Android device. Web rendering matched expectations, but native 3D perspective and haptics should be checked on device.

---

## 9. How to run

Run commands **inside WSL**, not from Windows PowerShell/cmd. Windows npm can't handle the Linux symlinks in this WSL `node_modules` and fails with `EISDIR`.

```bash
# in a WSL terminal
source ~/.nvm/nvm.sh
cd ~/BusDriver
npx expo start           # dev server
npx tsc --noEmit         # typecheck
npx expo lint            # lint
```

`expo-haptics` and `expo-linear-gradient` are native modules. They are included in Expo Go; for a development build, rebuild once (`npx expo run:android|ios` or `eas build --profile development`).

---

## 10. Next steps / where to plug the API

| What | Where |
|---|---|
| Real line, stops and schedule | Replace `data/line-7.ts` (keep the `Stop` shape) |
| Send bus position | `services/location-sharing.ts` → `publish()` (`TODO(api)`) |
| Real device GPS | Replace the simulation in `trip-context.tsx` with `expo-location` updates feeding `progress` (snap the GPS point to the route) |
| Send reports | `trip-context.tsx` → `addReport()` (`TODO(api)`) |
| Close the service + mileage | `fin-service-screen.tsx` → `submit()` (`TODO(api)`) |
| Real map | Swap `LiveMap` layers for a map SDK if needed. The context API (`progress`, `nextStopIndex`) stays the same |
| Other tabs | Replace placeholders in `src/app/(tabs)/` with the `journee`, `communication`, `compte` features |
| Optional | Confirmation before "Terminer le service" (currently ends immediately) |
