


https://github.com/user-attachments/assets/0eb34c54-a5a1-49aa-a6a8-7385d4ac0ca3


<p align="center"><sub>Animated mockup of the planned app.</sub></p>



# Arangkada

**Every run, together.**

Arangkada is for friends who drive somewhere together, each in their own car. Your crew shares a live map, and when you head out as a group, everyone follows one destination pin. You see each other's ETAs and talk over push-to-talk radio, so nobody has to text at a red light or wonder who got lost at the last exit.

Think Life360 for people who care about their cars, with a motorsport pit-wall feel.

---

## How it works

The app has four tabs along the bottom:

| Tab | What it's for |
|---|---|
| **Map** | Your crew on a live map, with The Grid listing where everyone is |
| **Cruise** | Start a cruise (solo for now), then follow it live on the Timing Tower |
| **Radio** | Team radio and quick pings while a cruise is running |
| **Garage** | Your photo, name and car, plus light or dark appearance |

### 1. You and your car

Everyone appears as **person + car**. In the **Garage** tab you add a photo (take one or pick from your library, or keep two-letter initials) and your display name, then set up your car: model, year, body style (hatchback, coupe, sedan, wagon, SUV, pickup) and paint color (blue, purple, green, yellow or white). A live preview shows exactly how your crew will see you on the map.

Your paint color follows you everywhere. It's the ring around your avatar on the map, the color of your car drawing in the Garage, and the color of your heading arrow during a cruise. Your car tag, for example `IP · RX-8`, is how your crew knows which car is yours in a convoy.

### 2. Circles: your crew on one map

A **circle** is a group of friends, like "Night Crew". You create one and invite people with a link. Anyone with the link can join.

Members of a circle see each other on a full-screen dark map whenever sharing is on. The panel at the bottom, **The Grid**, lists everyone in the circle:

| What you see | What it means |
|---|---|
| **Name** | Who it is, with their avatar in their paint color |
| **On Lacson Street** | Where they are right now, in plain words (the street, or the area if there's no street name) |
| **2.4 km** | How far they are from you |
| **4m ago** | When their position last updated |

**Tap anyone in The Grid** and the map flies to them.

### 3. Sharing and Ghost Mode

Sharing is a per-person switch at the top of the map.

- **Sharing on**: your circle sees where you are.
- **Ghost Mode**: you stop publishing your location immediately. Your circle sees "Ghost Mode" instead of an old, misleading position. You can still see them.

### 4. Cruises: one pin, everyone rolls

When the group is heading somewhere together, anyone in the circle can **start a cruise**:

1. **Pick the destination**: search for a place, choose a quick pick (your usual meet spot, the last cruise) or drop a pin.
2. **Pick who's coming**: select the members on this run.
3. **Roll out.** Everyone invited gets a notification and joins.

During the cruise, the map switches to cruise mode:

- An **orange route line** and **destination pin** show where the group is going.
- Every car shows a **heading arrow** in its paint color.
- **The Timing Tower** replaces The Grid. It ranks the cars **P1 to P5 by ETA** to the destination, like a race timing screen. Status chips such as `GAS STOP` appear next to anyone who has sent a ping.
- **Open in Maps** hands the destination to Google Maps or Waze for turn-by-turn directions. Arangkada keeps the group view, and your navigation app handles the driving.

### 5. Team radio and quick pings

Each cruise has its own **team radio** channel.

- **Hold to talk**, release to listen, like a walkie-talkie. The screen shows who is talking now, with their avatar glowing and their car named.
- The radio keeps working with your screen locked and the phone in a mount.
- **Quick pings** are one-tap messages, each carrying your location so the group knows where:

  | | | |
  |---|---|---|
  | Gas stop | Food stop | Pull over |
  | Regroup | Slow down | Lost / off route |
  | Hazard ahead | Photo op | All good |

  Pings show up as notifications, as status chips in the Timing Tower and in the recent channel log.

There are no police or checkpoint pings, on purpose.

### 6. Run complete

A cruise ends on its own **when every car is within about 150 m of the destination**. Anyone can also end it manually, and a safety timeout ends a forgotten cruise after about 6 hours.

When it ends you get a **Run complete** screen: all cars in, distance, time, stops and the finishers. Location sharing then **drops back to normal circle mode**.

### 7. Emergency (SOS)

A red **SOS** button sits on the map and in the top bar during a run.

1. **Hold it until your phone buzzes** (3 seconds), then let go.
2. You get **5 seconds to cancel**, so a pocket or mount tap never sends anything.
3. Then:
   - Your SMS app opens with a message to your **emergency contacts** (up to 3, set in Garage): *"SOS from Isaiah: I need help"*, a map link to your exact location, the nearest street and the time. You tap Send.
   - **Call 911** in one tap.
   - **Share location** to any app (Messenger, Viber…).
   - **I'm OK** cancels it and offers to text your contacts that you're fine.
4. **Your crew is alerted too** once circles exist: an urgent push to everyone in your circle with your location. (Not switched on yet; see Project status.)

Emergency contacts are kept on your phone only.

---

## Location: when, how often, and what's kept

| | Circle mode (normal) | Cruise mode |
|---|---|---|
| **When** | Any time sharing is on | Only during an active cruise |
| **How often** | About every 2–5 minutes, or after ~250 m | About every 3–5 seconds, or after ~20 m |
| **On Android** | Runs quietly in the background | Shows an ongoing notification: *"Cruise active: sharing your location with Night Crew"*, with a Stop button |
| **Battery** | Light | Heavier, only while you're driving together |

**Privacy rules the app is built around:**

- Your location is only ever shared with **circles you belong to**.
- Only your **last known position** is stored. The detailed track from a cruise exists only while the cruise is active and is **deleted when it ends**.
- **Ghost Mode stops sharing at once**, with no stale position left behind.
- Permissions are asked for **only when needed**, each with a plain explanation first: location when you start, "Allow all the time" only after you join a circle, and microphone only the first time you use the radio.
- Many Android phones (Xiaomi, Oppo, Vivo, realme, Samsung) aggressively stop background apps. Arangkada detects this and shows a step-by-step guide for your phone brand.

---

## The screens

| Sign in | Your profile & car | Circle home |
|:---:|:---:|:---:|
| <img src="design/stitch/_renders/1_sign_in.png" width="230"> | <img src="design/stitch/_renders/2_set_up_your_profile.png" width="230"> | <img src="design/stitch/_renders/3_circle_home.png" width="230"> |
| **Start a cruise** | **Active cruise** | **Team radio** |
| <img src="design/stitch/_renders/4_start_a_cruise.png" width="230"> | <img src="design/stitch/_renders/5_active_cruise.png" width="230"> | <img src="design/stitch/_renders/6_radio_quick_pings.png" width="230"> |
| **Run complete** | | |
| <img src="design/stitch/_renders/7_cruise_ended.png" width="230"> | | |

These are the design references (Stitch exports in [`design/stitch/`](design/stitch/)). The built app follows them, with a few deliberate changes. For example, The Grid shows where each person is rather than their car.

---

## The look: "Pit Wall"

A dark, motorsport timing-tower style made for night runs and a phone in a car mount.

- **Dark by design, with a light mode.** Pick System, Light or Dark in the Garage tab; *System* follows your phone. Both themes cover the whole app, the status bar and the map.
- **Safety orange is reserved** for the things that matter: the main action on each screen, the destination pin, the route line and the talk button.
- **Five paint colors** tell the cars apart at a glance.
- **Barlow Condensed**, bold and uppercase, for names, positions and labels, the way a timing screen reads. **Barlow** for everything else.
- **Big touch targets**, with the main actions in the bottom third of the screen where your thumb is.
- Short, car-culture wording: *Roll out*, *Regroup*, *The Grid*, *Ghost Mode*, *Run complete*.

---

## Project status

Arangkada is being built **Android first**, one screen at a time. iOS comes later from the same codebase.

| Area | Status |
|---|---|
| Background location and locked-screen radio (risk spike) | Built; real-phone testing in progress |
| Bottom tabs: Map, Cruise, Radio, Garage | **Built** (Cruise and Radio show placeholders for now) |
| Circle home: live map, The Grid, place names, tap to locate, Ghost Mode toggle | **Built** (single user, no circles yet) |
| Garage: photo, name, car, paint, live map preview, light / dark appearance | **Built** (saved on the phone for now) |
| Sign in | Planned |
| Circles and invite links | Planned |
| Cruises: start, route, live ETA, Timing Tower, Open in Maps, auto-end on arrival, Run complete | **Built for solo runs** (crew joins once circles exist) |
| Team radio and quick pings | Planned |
| Emergency SOS: hold-to-send, cancel window, text emergency contacts with location, call 911, share | **Built** (crew push switches on with circles and the backend) |
| Run complete, polish, Play Store internal testing | Planned |

Not in the first version: iOS builds, convoy gap tracking, detailed run stats, voting, streaks, steering-wheel button mapping, long chat history and per-model 3D cars.

The full product and engineering brief, including the decisions log, is in [`docs/BRIEF.md`](docs/BRIEF.md).
