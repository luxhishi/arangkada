# Arangkada — Master Build Brief for Claude Code (Android-first)

You are the lead engineer building **Arangkada** (formerly the working name RideAlong), a mobile app that makes road trips go smoother when everyone is driving their own car. **We are building and shipping on Android first.** iOS comes later, so keep the codebase cross-platform-ready, but don't spend time on iOS-specific work, setup or testing until the iOS phase.

Read this whole brief before writing code. Work in milestones (bottom of this file), confirm the plan for each milestone with me before starting it, and keep this file updated as decisions change.

---

## 1. Product in one paragraph

Friends form **Circles** (like Life360) and can see each other's live location whenever sharing is on (**Ghost Mode** turns it off). When the group drives somewhere together, anyone in the circle starts a **Cruise**: a temporary session with one **shared destination pin**, live positions and ETAs for every car, and a **push-to-talk radio channel** with **quick pings**. The cruise **ends automatically when everyone reaches the destination** (or manually). Every user is shown as **person + car**: a circular profile photo (initials fallback) inside a ring in their car's paint color, plus a car tag (e.g. "IS · RX-8").

## 2. v1 scope, in priority order

1. **Sign in** — phone number and Google. (Apple sign-in is added in the iOS phase.)
2. **Circles** — create/join via invite link; members see each other's live location; per-user sharing toggle (Sharing on / Ghost Mode).
3. **Live location map** — dark map, member markers, last-updated time, distance from you.
4. **Shared destination pin** — set by search, quick picks, or drop-a-pin; every member sees their own ETA; "Open in Maps" hands off to Google Maps / Waze.
5. **Push-to-talk radio + quick pings** — one voice channel per cruise; hold to talk; pings are one tap.
6. **End cruise** — manual end, plus auto-end when all members are within ~150 m of the pin; safety timeout (e.g. 6 h). After ending, sharing returns to circle mode.
7. **Car tag** — model name, year, paint color, body style (hatchback, coupe, sedan, wagon, SUV, pickup). v1 uses a generic body-style illustration tinted to paint color; real per-model 3D cars are out of scope.

**Out of scope for v1:** iOS builds, convoy-order gap tracking, run recaps/stats beyond the basics, voting, streaks, steering-wheel button mapping, chat history beyond recent pings, per-model 3D cars.

**Quick pings (v1 set):** Gas stop, Food stop, Pull over, Regroup, Slow down, Lost / off route, Hazard ahead, Photo op, All good. Each ping carries the sender's location. Do **not** add police/checkpoint pings.

## 3. Tech stack

React Native + Expo keeps the door open for iOS later with the same codebase, while everything below is set up and tested for Android now.

| Area | Choice | Android notes |
|---|---|---|
| App | **React Native + Expo (dev builds via EAS, not Expo Go)**, TypeScript strict, Expo Router | Target the latest Android SDK required by Google Play; minSdk 26 (Android 8) |
| Maps | **Mapbox** via `@rnmapbox/maps` | Custom dark style matching the design tokens |
| Routing / ETA | Mapbox Directions API | Behind a `DirectionsService` interface so OSRM can be swapped in |
| Background location | `expo-location` + `expo-task-manager` to start, behind a `LocationService` interface | **Foreground service** (type `location`) with a persistent notification during cruises; switch to `react-native-background-geolocation` later if battery or reliability needs it (ask me first, it's paid for Android release builds) |
| Backend | **Supabase** (Postgres + PostGIS, Auth, Realtime, Storage, Edge Functions) | Row Level Security on every table |
| Live positions | Supabase Realtime **broadcast** channel per cruise (`cruise:{id}`) + throttled DB upsert of last known position | Presence for "who's connected" |
| Voice / PTT | **LiveKit** React Native SDK, one room per cruise | Token from a Supabase Edge Function. Background audio via a **foreground service** (type `microphone`), started when the user joins the radio |
| Push notifications | **Firebase Cloud Messaging** via Expo Notifications | Notification channels: Pings (high importance), Cruise updates, Circle activity |
| Crash reporting | Sentry | |
| State / data | TanStack Query for server state, Zustand for local UI state | |
| Distribution | **Google Play Console: internal testing track** | One-time developer registration fee; I'll create the account when you tell me it's needed |

Ask me before adding any **paid** dependency or service, or anything not on this list.

## 4. Android location and background rules

Android is strict about background work, so get this right first.

- **Permissions flow:** ask for foreground location (`ACCESS_FINE_LOCATION`) first, with an explainer screen. Only after the user joins a circle, show a second explainer and request **background location** (`ACCESS_BACKGROUND_LOCATION`). On Android 11+ this opens system settings ("Allow all the time"), so the explainer must say exactly what to tap. Also request `POST_NOTIFICATIONS` (Android 13+) and `RECORD_AUDIO` only when the radio is first used.
- **Foreground services:** declare and use the correct foreground service types (`location`, `microphone`) and permissions for current Android versions. Show a clear ongoing notification during an active cruise ("Cruise active: sharing your location with Night Crew"), with a Stop action.
- **Battery optimization:** detect when the app is battery-optimized and offer a one-tap guide to exempt it. Many popular phones in the Philippines (Xiaomi, Oppo, Vivo, realme, Samsung) aggressively kill background apps; include per-brand tips in the guide.
- **Update rates:**
  - Circle mode: low frequency (about every 2–5 min or ~250 m moved). No foreground service needed.
  - Cruise mode: high frequency (about every 3–5 s or ~20 m moved), foreground service on.
- **Ghost Mode:** stop publishing immediately; others see "Ghost Mode" instead of a stale position.
- **Privacy:** never share location outside the user's circles. Store only the last known position, plus active-cruise breadcrumbs that are deleted when the cruise ends.
- **Google Play:** background location requires a Play Console declaration and a short demo video. Prepare the in-app disclosure text and remind me when we get to release.

## 5. Data model (Supabase / Postgres)

Write these as SQL migrations in `supabase/migrations/`, with RLS policies so users can only read data for circles they belong to.

- `profiles` — id (= auth uid), display_name, avatar_url, initials, car_make, car_model, car_year, body_style (enum), paint_color (enum: blue, purple, green, yellow, white), fcm_token
- `circles` — id, name, invite_code (unique), created_by, created_at
- `circle_members` — circle_id, user_id, role (owner/member), sharing_enabled (bool), joined_at
- `last_locations` — user_id (pk), position (geography point), heading, speed, accuracy, updated_at
- `cruises` — id, circle_id, name, destination (geography point), destination_name, status (planned/active/ended), started_by, started_at, ended_at, end_reason (all_arrived/manual/timeout)
- `cruise_members` — cruise_id, user_id, status (invited/joined/arrived/left), arrived_at
- `pings` — id, cruise_id, user_id, type (enum of the v1 pings), position, created_at

Server logic (Edge Functions or Postgres functions):
- `join_circle(invite_code)`
- `start_cruise(circle_id, destination, name, invitees[])`
- `mark_arrived`: PostGIS distance check (about 150 m). When all joined members have arrived, end the cruise with `all_arrived`
- `end_cruise(cruise_id)` and a scheduled timeout job
- `livekit_token(cruise_id)`: only for joined members of an active cruise
- `notify(...)`: FCM fan-out for pings, invites, cruise start/end

Invite links: use Android App Links (`https://<domain>/join/<code>`) with a fallback page that sends people to the Play Store.

## 6. Design system — "Pit Wall"

Dark, motorsport timing-tower feel. Match these tokens exactly and put them in `src/theme/tokens.ts`.

**Colors**
```
background #0B0D10   surface #15181D   surface-elevated #1E222A   surface-muted #252A34
text #F2F2F0   text-muted #B8BCC4   outline #2D323D   outline-subtle #21252D
primary (safety orange) #FF6A13   on-primary #0B0D10
car-blue #4DA3FF  car-purple #B78CFF  car-green #5BD6A4  car-yellow #F7D154  car-white #F2F2F0
status-live #5BD6A4  status-warning #F7D154  status-danger #FF5449
```
Orange is reserved for primary actions, the destination pin, the route line and the talk button (60/30/10 rule). Use the dark background for the Android system navigation bar and status bar (edge-to-edge).

**Typography** (max 4 sizes): Barlow Condensed Bold, uppercase, for headings, car names, positions and labels; Barlow for body. Numbers use tabular figures.
```
display 28/32   headline 20/24   body 15/22 (Barlow 500)   label 12/16 (+0.6 letter-spacing)
```
**Spacing:** 8pt grid (4, 8, 16, 24, 32, 48). **Radii:** 8 / 12 / 16 / 20 / full. **Touch targets:** min 48 dp; primary actions in the bottom third of the screen. Handle the Android back button and predictive back on every screen. **Icons:** Material Symbols Outlined, line style, no emoji. **Motion:** state changes 100 ms ease-out; sheets enter 220 ms `cubic-bezier(0.2,0,0,1)`.

**Avatars:** circular photo inside a 2 dp ring in the user's paint color; the fallback is two-letter initials on the paint color. Map markers are avatar + small pointer + tag ("IS · RX-8"); during a cruise, add a small heading arrow in the car color.

**Logo:** outlined orange location pin with three upward chevrons inside (two off-white, top one orange). Wordmark "RIDE**ALONG**" in Barlow Condensed Bold Italic, with "ALONG" in orange and an orange speed-cut underline. Tagline: **"Every run, together."** Use the mark for the Android adaptive icon (dark background layer, mark as foreground) and a monochrome version for the themed icon and the notification small icon.
```svg
<svg viewBox="0 0 96 96" fill="none">
  <path d="M48 8C28.1 8 12 24.1 12 44C12 66.4 38.6 85.8 45.2 90.2C46.9 91.3 49.1 91.3 50.8 90.2C57.4 85.8 84 66.4 84 44C84 24.1 67.9 8 48 8Z" stroke="#FF6A13" stroke-width="8" stroke-linejoin="round"/>
  <path d="M34 55L48 43L62 55" stroke="#F2F2F0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M34 42L48 30L62 42" stroke="#F2F2F0" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M37 29L48 19L59 29" stroke="#FF6A13" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
```

**Voice & copy:** confident, short, car-culture words ("Roll out", "Regroup", "The grid", "Ghost Mode", "Run complete").

## 7. Screens (v1)

The approved designs are Stitch exports (HTML) in `design/stitch/`. Use them as the visual reference and match layout, spacing and copy.

1. **Sign in**: logo, tagline, Continue with Phone / Google.
2. **Set up profile**: photo (take / choose), display name; car: body style cards, model, year, paint swatches; live preview of the marker + tag; "Save to garage".
3. **Circle home**: full-screen dark map with member markers; circle switcher; Sharing / Ghost Mode toggle; bottom sheet "The Grid" listing members (avatar, name, car, distance, last updated); "Start a cruise".
4. **New cruise**: destination search, Drop a pin, quick picks (Usual meet spot, Last cruise); invite members (selectable cards); "Roll out", "Share invite link".
5. **Active cruise**: route line, orange destination pin with ETA, member markers with heading arrows, LIVE badge; bottom sheet **Timing Tower** (P1–P5: position, avatar, car name, driver, ETA, status chips like "Gas stop"); "Open in Maps", "Radio".
6. **Radio & quick pings**: "Team radio · CH 1", now-talking card (avatar with glowing ring, name, car, waveform), recent channel log, 3×3 ping grid, large round hold-to-talk button.
7. **Cruise ended**: "Run complete – all cars in", stats (distance, time, stops), finishers row, "Location sharing back to circle mode", Share recap / Back to circle.

Also needed: permission explainer screens (location, background location "Allow all the time", microphone, notifications), battery-optimization guide, empty states (no circle yet, no members), error states (no signal, location off, GPS weak), loading states, and the ongoing cruise notification.

## 8. Project structure

```
/apps/mobile          Expo app (Expo Router)
  /app                routes: (auth), (tabs), cruise/[id], radio/[id], join/[code]
  /src/components     Avatar, MemberMarker, TimingTowerRow, PingButton, PTTButton, BottomSheet...
  /src/features       auth, circles, location, cruise, radio, pings, permissions
  /src/services       LocationService, RealtimeService, VoiceService, DirectionsService, NotificationService
  /src/theme          tokens.ts, typography.ts
  /plugins            Expo config plugins (foreground service types, manifest entries)
/supabase
  /migrations         SQL + RLS
  /functions          livekit-token, cruise lifecycle, notify
/design/stitch        Stitch HTML exports (reference only)
```

## 9. Working rules

- **Ask before starting each milestone.** Summarise the plan, then build. Small, reviewable commits.
- Never commit secrets. Use `.env` / EAS secrets and provide a `.env.example`. Keep `google-services.json` out of git and explain where it goes.
- TypeScript strict, ESLint + Prettier. No `any` without a comment explaining why.
- Every table has RLS; write a short test for each policy.
- Abstract third-party services behind interfaces so vendors can be swapped, and so iOS implementations can be added later without touching features.
- Any Android manifest or native change goes through an **Expo config plugin**, never by hand-editing generated native folders.
- Anything that needs a console setting (Firebase, Google Cloud, Play Console, Mapbox, LiveKit) or a paid account: **stop and tell me exactly what to do, step by step**.
- Test on **real Android phones** for location, audio and background behaviour; emulators are not enough. Tell me when a step needs my phone, and test on at least one non-Pixel phone (e.g. Xiaomi or Samsung).
- Keep this brief updated: add a "Decisions" log at the bottom when we change something.

## 10. Milestones (Android)

**M0: Risk spike (do this first).** Bare Expo dev build on Android that proves, with the screen locked and the app in the background: (a) cruise-frequency location updates reach Supabase for 30 minutes through a location foreground service; (b) two phones can push-to-talk through LiveKit, including receiving audio while locked, through a microphone foreground service. Report battery drain per hour and any OEM-specific issues.
*Done when:* both work on two real Android phones (one non-Pixel), or we have a documented fallback.

**M1: Foundation.** Expo Router app shell, theme tokens, fonts, icons, adaptive app icon and splash, Supabase project, auth (phone + Google), profile + car setup screen.
*Done when:* I can install a dev build, sign in, and save a profile with a car tag and paint color.

**M2: Circles + live map.** Create/join a circle via invite link (App Links), Circle home map with markers and The Grid sheet, Sharing/Ghost Mode toggle, circle-mode location updates, the permission explainers and the battery guide.
*Done when:* two phones in one circle see each other move, and Ghost Mode hides me within seconds.

**M3: Cruises.** New cruise flow, destination pin, Directions route + per-member ETAs, Timing Tower, Open in Maps, ongoing cruise notification, arrival detection, auto-end, manual end, timeout.
*Done when:* a 3-phone test drive starts, shows live ETAs, and ends automatically on arrival.

**M4: Radio + pings.** LiveKit rooms per cruise, hold-to-talk, now-talking card, quick pings with location and FCM notifications, recent channel log.
*Done when:* pings and voice work between cars with screens locked.

**M5: Polish + Play release.** Empty/error/loading states, cruise-ended screen, crash reporting, Play Store listing assets, background-location declaration + demo video, data safety form, and an **internal testing** release on Google Play.
*Done when:* my crew can install from the Play internal testing link and run a real convoy.

**Later: iOS phase.** Apple sign-in, the Apple PushToTalk framework for background radio, the iOS location permission flow, APNs, and TestFlight. Not part of v1.

---

**Start now with M0.** First, list what you need from me (accounts, keys, Android phones), then propose the M0 plan.


---

## Decisions log

| Date | Decision | Why |
|---|---|---|
| 2026-11-28 | **No backend this development cycle.** M0 logs location to a file on each phone (pulled with adb); voice uses a local `livekit-server --dev` on the PC plus a local token server (`tools/token-server.mjs`). Supabase is deferred. | Owner's call: keep dev local for now. The `LocationService`/`VoiceService` interfaces and `TokenProvider` keep the swap to Supabase and LiveKit Cloud small. |
| 2026-11-28 | Expo SDK 58; routes live in `apps/mobile/src/app/` (the SDK 58 default) instead of `apps/mobile/app/`. | Follows the current Expo Router template. |
| 2026-11-28 | Android package `com.ridealong.app`. | Placeholder, change before the first Play upload if you prefer another. |
| 2026-11-28 | Microphone foreground service is a small local Expo module (`apps/mobile/modules/foreground-audio`), not a third-party library. Its service and permissions are declared in the module's own manifest. Other app-level manifest entries go through `apps/mobile/plugins/withRideAlongAndroid.js`. | LiveKit RN doesn't start a foreground service itself; avoids an extra dependency. |
| 2026-11-28 | **Maps: MapLibre + OpenFreeMap dark tiles instead of Mapbox** (`@maplibre/maplibre-react-native`). All map SDK code is in `apps/mobile/src/components/map/RideMap.tsx`. | Works with no account or key, fits the local-only cycle. Owner had no preference. Switching to Mapbox later only touches `RideMap.tsx`. Directions/ETAs (M3) still need a provider. |
| 2026-11-28 | **Home screen is the map** (Circle home). The M0 test screen moved to `/spike`, reached from the flask button on the map. Work proceeds screen by screen. | Owner's request. |
| 2026-11-28 | Icons use `expo-symbols` (Material Symbols on Android), wrapped in `src/components/Icon.tsx`. | Already installed; matches the brief's Material Symbols. |
| 2026-11-28 | Project lives at `D:\dev\ridealong`; Android builds use SDK CMake 3.31.6 (set by the config plugin). Owner column removed from the dev tracker. | Windows 260-char path limit; owner's request. |
| 2026-11-29 | **App renamed from RideAlong to Arangkada** (Filipino: 'take off, full throttle'). Package ID is now `com.arangkada.app`, link scheme `arangkada`. Wordmark is ARANG**KADA** in the same style. The repo and folder keep the old `ridealong` name for now. | Owner's choice. Checked: no app named Arangkada; arangkada.app, .net and getarangkada.com looked unregistered; arangkada.com is taken; 'Arangkada Philippines' is an unrelated business advocacy group. |
| 2026-11-29 | **Solo runs.** A cruise can be started with no circle: you're the whole grid. Destination search uses the phone's own geocoder; long-press drops a pin. Arrival (150 m), 6 h timeout and manual end work on-device. | Owner's request: run the app alone before circles exist. |
| 2026-11-29 | **Routing via the public OSRM demo server** (`router.project-osrm.org`), behind `DirectionsService`. Free, no key, but for development and light use only: **replace before release** (self-hosted OSRM or Mapbox Directions). | Owner chose it over a straight-line estimate or a Mapbox account. |
| 2026-11-29 | **Place search via Photon** (`photon.komoot.io`, OpenStreetMap), biased to your location; the phone's geocoder is only a fallback (results over 300 km away dropped). Requests to Photon/OSRM send a generic `Arangkada/0.0.1` user agent. Public server, fair use: **replace before release** along with OSRM. | The device geocoder returned wrong or no results ("Robinsons" found a road in Alabama), and Photon rejects React Native's default `okhttp` user agent with 403. |
| 2026-11-29 | **Light mode added** (Garage → Appearance: System, Light, Dark; System is the default). Light Pit Wall palette in `src/theme/tokens.ts` (white surfaces, near-black text, same safety orange; darker orange `#C2410C` for small orange text; deeper car paints so yellow/white cars stay visible). Light map uses OpenFreeMap `positron`. Screens use `makeStyles`/`useTheme` from `src/theme/theme.ts`; `app.json` `userInterfaceStyle` is now `automatic`. The M0 test screen stays dark. | Owner's request. The brief's dark Pit Wall palette is unchanged and remains the dark theme. |
| 2026-11-29 | **Emergency SOS added** (not in the original v1 scope). Hold 3 s (countdown starts on release), 5 s cancel window, then: SMS app opens pre-filled to up to 3 emergency contacts with a map link, nearest street and time (no SEND_SMS permission: the user taps Send); call 911; share location; I'm OK. Crew push goes through `CrewAlertService` and reports 'unavailable' until circles + backend (FCM via the `notify` function) exist. Emergency contacts are stored on the phone only. | Owner's request. Safety feature distinct from quick pings. Lesson: never change the screen under an active press in React Native's new architecture, or later taps are dropped. |
| 2026-11-29 | **SOS alerts the circle only.** Removed Call 911, the emergency-contacts SMS and Share location; the SOS goes to everyone in your circle with your live location, and nobody else. Until circles and the backend exist, the screen says nobody would be alerted and sends nothing. Emergency contacts removed from Garage. | Owner's request: no emergency services and no one outside the circle. |
| 2026-11-30 | **Mock crew for development.** Dev builds load a local circle, "Bacolod Night Crew" (4 members, one in Ghost Mode), from `features/circles/mockCrew.ts`; release builds have none. Circle types match the planned tables. `useCrew().inviteToRun(runId, memberIds)` marks members `invited`, and the mock crew flips each to `joined` about 1–4 s later; ending a run clears its invites. The crew shows on the map and The Grid, and the SOS counts them as recipients (nothing is actually sent). Dev tools has an invite test panel. | Owner's request: test crew runs and run invites before the backend exists. |
| 2026-11-30 | **End run confirmation is a bottom sheet**, not a system alert: run so far (driven, time, still to go), what happens next, a large red End run and a separate Keep driving. | Owner's request. Harder to end a run by accident while driving. |
