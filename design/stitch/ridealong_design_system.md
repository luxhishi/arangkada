---
name: "RideAlong Pit Wall"
description: "Dark-mode motorsport timing and dashboard design system for RideAlong, a social location and cruise app for car enthusiasts."
---

## Overview

RideAlong is built for car crews who drive together at night and on canyon runs. The interface borrows its visual discipline from motorsport race timing towers, pit-wall telemetry, and modern digital instrument clusters—never generic social maps or fintech cards.

High-contrast off-white typography (`#F2F2F0`) sits on deep asphalt (`#0B0D10`) and machined carbon surfaces (`#15181D`), keeping glare low inside a dark cabin. A single safety orange accent (`#FF6A13`) is reserved strictly for primary actions, destination pins, and the push-to-talk trigger (60/30/10 rule). Member identities pair a circular driver portrait with their car's paint-color ring and condensed nameplate.

## Colors

- **Asphalt & Carbon Surfaces:** `#0B0D10` serves as the base canvas and map ground; `#15181D` elevates bottom sheets, cards, and timing rows; `#1E222A` handles raised controls and active inputs.
- **Safety Orange (`primary`):** `#FF6A13` is used exclusively for primary CTAs ("Start a cruise", "Roll out", "Hold to talk"), the checkered destination pin, and active radio states. Paired with `#0B0D10` text (`on-primary`) for crisp daylight and night-cabin legibility.
- **Member Car Colors:** Five signature paint colors (`car-blue`, `car-purple`, `car-green`, `car-yellow`, `car-white`) identify drivers via avatar rings, map pointers, direction arrows, and car tags.
- **Text Hierarchy:** `#F2F2F0` for primary text; `#B8BCC4` (~72% perceived luminance) for secondary metadata, timestamps, and distances.

```yaml
colors:
  background: "#0B0D10"
  on-background: "#F2F2F0"
  surface: "#15181D"
  on-surface: "#F2F2F0"
  surface-elevated: "#1E222A"
  on-surface-elevated: "#F2F2F0"
  surface-muted: "#252A34"
  on-surface-muted: "#B8BCC4"
  primary: "#FF6A13"
  on-primary: "#0B0D10"
  outline: "#2D323D"
  outline-subtle: "#21252D"
  car-blue: "#4DA3FF"
  car-purple: "#B78CFF"
  car-green: "#5BD6A4"
  car-yellow: "#F7D154"
  car-white: "#F2F2F0"
  status-live: "#5BD6A4"
  status-warning: "#F7D154"
  status-danger: "#FF5449"
```

## Typography

A strict 4-size typographic scale pairs **Barlow Condensed** (bold, uppercase) for headings, car names, timing positions, and badges with **Barlow** for readable body copy, inputs, and chat/radio logs. Numeric readouts (ETAs, distances, speeds, stats) always use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Barlow Condensed"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: 0.5px
  headline-md:
    fontFamily: "Barlow Condensed"
    fontSize: 20px
    fontWeight: 700
    lineHeight: 24px
    letterSpacing: 0.4px
  body-md:
    fontFamily: "Barlow"
    fontSize: 15px
    fontWeight: 500
    lineHeight: 22px
    letterSpacing: 0px
  label-sm:
    fontFamily: "Barlow Condensed"
    fontSize: 12px
    fontWeight: 700
    lineHeight: 16px
    letterSpacing: 0.6px
```

## Layout & Spacing

Designed for a `390x844` mobile viewport on an 8pt spacing grid. Primary actions sit in the bottom third of the screen with a minimum `48px` (`min-h-[48px]`) touch target height so drivers can operate controls effortlessly while parked or mounted. Map-first screens float compact top pills and anchor a `surface` bottom sheet over the dark map.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 16px
```

## Elevation & Depth

Depth is communicated through tonal surface steps (`#0B0D10` -> `#15181D` -> `#1E222A`) and subtle `1px` `outline-subtle` borders rather than heavy drop shadows. Floating map overlays and bottom sheets use soft dark tinted shadows (`0 12px 32px rgba(0, 0, 0, 0.55)`) to separate cleanly from road geometry.

## Shapes

Machined, purposeful radii between `12px` and `16px` for cards, buttons, and bottom sheets, paired with `full` (`9999px`) pills for driver avatars, status badges, and the steering-wheel push-to-talk button. Subtle checkered-flag and racing-stripe accents appear sparingly on cruise headers and destination pins.

```yaml
rounded:
  sm: 8px
  DEFAULT: 12px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Interactions feel mechanical and immediate, like toggling a cockpit switch. Micro-states settle in `100ms`, while bottom sheets and radio overlays enter in `220ms` with crisp deceleration.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Confident, concise, car-culture terminology: "Roll out", "Regroup", "The grid", "Ghost Mode", "Run complete". Headings, car names, and timing tags use uppercase Barlow Condensed. Never use emojis; pair every status or quick-ping with a crisp Material Symbols Outlined line icon.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
