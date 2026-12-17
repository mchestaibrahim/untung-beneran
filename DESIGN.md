---
version: alpha
name: Volt Dark Fintech
description: "Dark OLED fintech interface with electric lime (#E4FF3F) hero balance cards, electric violet (#8A7BFF) accents, elevated charcoal cards (#18181C), and pill navigation."
---

## Visual Theme & Atmosphere

Dark-first modern mobile fintech inspired by next-gen banking & wealth apps:
- **Deep OLED Canvas (`#0B0B0D`)** with elevated dark charcoal cards (`#18181C` / `#222228`) and subtle `#2A2A32` borders.
- **Electric Lime Hero Cards (`#E4FF3F`)** with pure black (`#0B0B0D`) bold numerals (`17.4:1` contrast) and circular dark quick-action icon buttons directly inside the card.
- **Electric Violet Accents (`#8A7BFF` / `#A89CFF`)** for secondary links ("Lihat semua"), active switches, focus rings, and secondary allocation charts.
- **Coral Red (`#FF6B7A`)** for negative/loss indicators, always paired with text/sign.
- **Generous rounded geometry:** `24px` hero cards, `20px` list cards, `14px` inputs, `9999px` pill buttons & segmented tabs.

## Token Mapping

| Token | Hex | Role |
|---|---|---|
| `canvas` / `obsidian` | `#0B0B0D` | App background, dark action circles inside lime hero cards |
| `surface` | `#18181C` | Elevated dark cards, modals, sidebar |
| `panel` | `#222228` | Nested dark controls, inputs, secondary buttons |
| `line` | `#2A2A32` | Subtle 1px dark borders & dividers |
| `ink` | `#FFFFFF` | Primary text on dark surfaces (`19.6:1`) |
| `muted` | `#9A9AA6` | Secondary text on dark (`6.1:1+`) |
| `accent` | `#E4FF3F` | Electric lime hero cards, primary CTA pills (`#0B0B0D` text), active nav pills |
| `brand` / `brand.strong` | `#8A7BFF` / `#A89CFF` | Electric violet links, focus rings, secondary chart segments |
| `profit` / `profit.strong` | `#E4FF3F` | Positive profit figures & bars |
| `loss` / `loss.strong` | `#FF5C6C` / `#FF6B7A` | Loss figures & destructive actions |
| `warning` / `warning.strong` | `#FFB84D` / `#FFC970` | Warnings |
| `cost.*` | `#3A3A44`, `#5C5C6B`, `#8A7BFF`, `#B8B0FF` | Cost breakdown bars |
| `alloc.*` | `#E4FF3F`, `#6B7A1E`, `#8A7BFF`, `#3F3F4A` | Lime + violet profit allocation bars |
