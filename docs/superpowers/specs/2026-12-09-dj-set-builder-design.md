# DJ Set Builder — Design Spec

**Date:** 2026-12-09
**Status:** Approved

---

## Overview

A web app for building, expanding, and sourcing music for DJ sets. Users manage a track list, get AI-powered set analysis and track recommendations from Claude, and open YouTube downloader links per track. Sets persist locally in the browser via localStorage.

---

## Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Framework | Next.js 16 (App Router) | Server Components, Route Handlers, Vercel-native |
| UI | shadcn/ui + Tailwind CSS | Production-grade components, fast to build |
| AI | Vercel AI SDK v6 + Claude via AI Gateway | Streaming, no manual API key management |
| AI UI | AI Elements (`<MessageResponse>`) | Handles streaming markdown cleanly |
| Persistence | localStorage | No auth required, instant, offline-capable |
| Deploy | Vercel | Zero-config, AI Gateway OIDC auto-provisioned |

---

## Routes

| Route | Description |
|-------|-------------|
| `/` | Main set builder — track list + AI panel |
| `app/api/analyze/route.ts` | POST — receives track list, streams Claude response |

---

## Layout

Two-panel layout on desktop, stacked on mobile:

- **Left panel:** Set manager — set name, saved sets switcher, track list, add-track form
- **Right panel:** AI assistant — "Analyze Set" button, streaming analysis output

---

## Data Model

### localStorage schema

```ts
interface TrackEntry {
  id: string;        // uuid
  artist: string;
  title: string;
  bpm?: number;
  key?: string;      // e.g. "6A", "Am"
}

interface DJSet {
  id: string;
  name: string;
  tracks: TrackEntry[];
  updatedAt: string; // ISO timestamp
}

interface AppState {
  sets: DJSet[];
  activeSetId: string;
}
```

Auto-saved to localStorage on every change, debounced 500ms.

---

## Features

### Track Entry Form

Inline form pinned to the bottom of the track list:

```
[ Artist* ] [ Title* ] [ BPM ] [ Key ] [+ Add]
```

- Artist and Title are required; BPM and Key are optional
- Submitting adds the track to the bottom of the active set
- Form clears after submission, focus returns to Artist field

### Track Card

Each track in the list displays:
- Position number, Artist — Title, optional BPM/Key badge
- Drag handle (left) for reordering via HTML5 drag-and-drop
- "Find on YouTube" button — opens `https://cobalt.tools` in a new tab
- Delete button

### Set Management (header bar)

- Editable set name (click to edit inline)
- Saved sets dropdown — switch between sets stored in localStorage
- "New Set" button — creates a blank set

### YouTube Download Flow

Each track card (and each AI-suggested track) has a **"Find on YouTube"** button. On click, opens `https://cobalt.tools` in a new tab. The user searches and downloads manually. No server-side download logic.

---

## AI Integration

### Endpoint

`POST /api/analyze`

Request body:
```ts
{
  tracks: TrackEntry[]
}
```

Returns: streaming text response via Vercel AI SDK `streamText` → `toUIMessageStreamResponse()`.

### Model

```ts
model: 'anthropic/claude-sonnet-4.6'
```

Routes through Vercel AI Gateway automatically. OIDC auth provisioned via `vercel env pull`.

### System Prompt

```
You are an expert DJ consultant with deep knowledge of electronic music,
club culture, and set construction. You understand energy arcs, key
compatibility, BPM transitions, and genre blending across house, techno,
drum and bass, ambient, and all adjacent styles.
```

### User Prompt (built from track list)

```
Here is my current DJ set:

{tracks.map((t, i) => `${i + 1}. ${t.artist} - ${t.title}${t.bpm ? ` [${t.bpm} BPM]` : ''}${t.key ? ` [${t.key}]` : ''}`).join('\n')}

Please do two things:

1. **Flow & Energy Arc** — Analyze the structural shape of this set. Comment on
   energy progression, genre coherence, pacing, and any weak transitions or gaps.

2. **Suggested Tracks** — Recommend 5-8 tracks that would complement this set.
   For each, provide: artist, title, and a one-sentence explanation of why it
   fits and where in the set it could go.
```

### Client-side Rendering

`useChat` hook from `@ai-sdk/react` connects to `/api/analyze`. Response renders via `<MessageResponse>` from AI Elements — handles streaming markdown, headings, and lists cleanly.

Each suggested track in the AI response gets a **"Find on YouTube"** button injected via a custom markdown renderer component that detects the track suggestion pattern.

One-shot per analysis — no conversation history. Each "Analyze Set" click sends the full current track list fresh.

---

## Error Handling

- Empty set: "Analyze Set" button disabled with tooltip "Add at least one track"
- AI error: show inline error message in the AI panel with a retry button
- localStorage unavailable: graceful fallback to in-memory state with a warning banner

---

## File Structure

```
app/
  layout.tsx
  page.tsx                    # root — renders SetBuilder
  api/
    analyze/
      route.ts                # streaming Claude endpoint
components/
  set-builder/
    SetBuilder.tsx            # top-level client component
    TrackList.tsx             # drag-and-drop list
    TrackCard.tsx             # individual track row
    TrackForm.tsx             # add-track form
    SetHeader.tsx             # name + set switcher
  ai-panel/
    AIPanel.tsx               # right panel shell
    AnalyzeButton.tsx
    SuggestedTrack.tsx        # AI suggestion card with YouTube button
lib/
  storage.ts                  # localStorage read/write helpers
  prompts.ts                  # system + user prompt builders
  types.ts                    # TrackEntry, DJSet, AppState
```

---

## Setup Sequence

```bash
npx create-next-app@latest dj-set --typescript --tailwind --app
cd dj-set
vercel link
# Enable AI Gateway in Vercel Dashboard
vercel env pull
npx shadcn@latest init
npm install ai @ai-sdk/react
npx ai-elements@latest
```

---

## Out of Scope

- User accounts / cloud sync (localStorage only)
- BPM/key auto-detection
- Audio preview / waveform display
- Automated MP3 download (user opens cobalt.tools manually)
- Setlist export (future consideration)
