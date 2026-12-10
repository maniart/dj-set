# DJ Set Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Next.js web app for creating DJ sets with AI-powered analysis and YouTube download links.

**Architecture:** Next.js 16 App Router with two-panel layout — set builder (left) and AI analysis panel (right). Claude streams set analysis via `/api/analyze`. Sets persist in localStorage with 500ms debounced auto-save.

**Tech Stack:** Next.js 16, TypeScript, Tailwind CSS, shadcn/ui, Vercel AI SDK v6, @ai-sdk/react, ai-elements, Vitest, @testing-library/react

**Spec:** `docs/superpowers/specs/2026-12-09-dj-set-builder-design.md`

## Global Constraints
- Next.js 16 App Router — no Pages Router
- TypeScript strict mode
- Model string: `anthropic/claude-sonnet-4.6`
- localStorage key: `dj-set-app-state`
- Auto-save debounce: 500ms
- YouTube link: opens `https://cobalt.tools` in new tab
- shadcn/ui components for all UI primitives
- All request APIs async in route handlers

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json` (via create-next-app)
- Create: `vitest.config.ts`
- Create: `vitest.setup.ts`

**Interfaces:**
- Produces: working Next.js 16 app with all dependencies installed, Vercel linked, env vars pulled, test runner configured

- [ ] **Step 1: Scaffold Next.js app in current directory**

```bash
npx create-next-app@latest . --typescript --tailwind --app --src-dir=false --import-alias="@/*"
```

Accept all prompts. This creates a Next.js 16 app with App Router, TypeScript, and Tailwind in the current directory.

- [ ] **Step 2: Install AI dependencies**

```bash
npm install ai @ai-sdk/react
```

- [ ] **Step 3: Run ai-elements installer**

```bash
npx ai-elements@latest
```

This copies AI Elements components into `components/ai-elements/`.

- [ ] **Step 4: Initialize shadcn/ui**

```bash
npx shadcn@latest init --defaults
```

When prompted: style "Default", base color "Zinc", CSS variables "Yes".

- [ ] **Step 5: Install shadcn components**

```bash
npx shadcn@latest add button input card badge select tooltip
```

- [ ] **Step 6: Link to Vercel project**

```bash
vercel link
```

Then go to Vercel Dashboard → your project → AI Gateway → Enable.

- [ ] **Step 7: Pull environment variables**

```bash
vercel env pull
```

This creates `.env.local` with `VERCEL_OIDC_TOKEN` for AI Gateway auth.

- [ ] **Step 8: Install test dependencies**

```bash
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom
```

- [ ] **Step 9: Create vitest config**

Create `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    globals: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
```

- [ ] **Step 10: Create vitest setup file**

Create `vitest.setup.ts`:

```ts
import '@testing-library/jest-dom'
```

- [ ] **Step 11: Add test scripts to package.json**

Edit `package.json`, add to `scripts`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 12: Verify setup**

```bash
npm run dev
```

Expected: Next.js app starts at http://localhost:3000 with no errors.

- [ ] **Step 13: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js app with shadcn, AI SDK, and test setup"
```

---

### Task 2: Core Types

**Files:**
- Create: `lib/types.ts`
- Create: `lib/types.test.ts`

**Interfaces:**
- Produces: `TrackEntry`, `DJSet`, `AppState` — imported by all other modules

- [ ] **Step 1: Write failing test**

Create `lib/types.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import type { TrackEntry, DJSet, AppState } from './types'

describe('types', () => {
  it('TrackEntry has required and optional fields', () => {
    const track: TrackEntry = {
      id: 'abc-123',
      artist: 'Bicep',
      title: 'Glue',
    }
    expect(track.id).toBe('abc-123')
    expect(track.bpm).toBeUndefined()
    expect(track.key).toBeUndefined()
  })

  it('DJSet contains tracks array', () => {
    const set: DJSet = {
      id: 'set-1',
      name: 'My Set',
      tracks: [],
      updatedAt: new Date().toISOString(),
    }
    expect(set.tracks).toHaveLength(0)
  })

  it('AppState references active set by id', () => {
    const state: AppState = {
      sets: [],
      activeSetId: 'set-1',
    }
    expect(state.activeSetId).toBe('set-1')
  })
})
```

- [ ] **Step 2: Run test to confirm it fails**

```bash
npm test -- lib/types.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement types**

Create `lib/types.ts`:

```ts
export interface TrackEntry {
  id: string
  artist: string
  title: string
  bpm?: number
  key?: string
}

export interface DJSet {
  id: string
  name: string
  tracks: TrackEntry[]
  updatedAt: string // ISO timestamp
}

export interface AppState {
  sets: DJSet[]
  activeSetId: string
}
```

- [ ] **Step 4: Run tests to confirm passing**

```bash
npm test -- lib/types.test.ts
```

Expected: PASS, 3 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/types.ts lib/types.test.ts
git commit -m "feat: add core types"
```

---

### Task 3: Storage Layer

**Files:**
- Create: `lib/storage.ts`
- Create: `lib/storage.test.ts`

**Interfaces:**
- Consumes: `AppState`, `DJSet`, `TrackEntry` from `lib/types`
- Produces:
  - `loadState(): AppState`
  - `saveState(state: AppState): void`
  - `createNewSet(name?: string): DJSet`
  - `generateId(): string`

- [ ] **Step 1: Write failing tests**

Create `lib/storage.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest'
import { loadState, saveState, createNewSet, generateId } from './storage'
import type { AppState } from './types'

const LOCAL_STORAGE_KEY = 'dj-set-app-state'

describe('storage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  describe('generateId', () => {
    it('returns a non-empty string', () => {
      expect(generateId()).toBeTruthy()
      expect(typeof generateId()).toBe('string')
    })

    it('returns unique ids', () => {
      expect(generateId()).not.toBe(generateId())
    })
  })

  describe('loadState', () => {
    it('returns default state when localStorage is empty', () => {
      const state = loadState()
      expect(state.sets).toHaveLength(1)
      expect(state.sets[0].name).toBe('My Set')
      expect(state.activeSetId).toBe(state.sets[0].id)
    })

    it('returns saved state from localStorage', () => {
      const saved: AppState = {
        sets: [{ id: 'x', name: 'Test Set', tracks: [], updatedAt: new Date().toISOString() }],
        activeSetId: 'x',
      }
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(saved))
      expect(loadState()).toEqual(saved)
    })

    it('returns default state on corrupt localStorage data', () => {
      localStorage.setItem(LOCAL_STORAGE_KEY, 'not-json')
      const state = loadState()
      expect(state.sets).toHaveLength(1)
    })
  })

  describe('saveState', () => {
    it('writes state to localStorage', () => {
      const state: AppState = {
        sets: [{ id: 'y', name: 'Saved Set', tracks: [], updatedAt: new Date().toISOString() }],
        activeSetId: 'y',
      }
      saveState(state)
      const raw = localStorage.getItem(LOCAL_STORAGE_KEY)
      expect(JSON.parse(raw!)).toEqual(state)
    })
  })

  describe('createNewSet', () => {
    it('creates a set with default name', () => {
      const set = createNewSet()
      expect(set.name).toBe('New Set')
      expect(set.tracks).toEqual([])
      expect(set.id).toBeTruthy()
    })

    it('creates a set with custom name', () => {
      const set = createNewSet('Friday Night')
      expect(set.name).toBe('Friday Night')
    })
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- lib/storage.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement storage**

Create `lib/storage.ts`:

```ts
import type { AppState, DJSet } from './types'

const STORAGE_KEY = 'dj-set-app-state'

export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

export function createNewSet(name = 'New Set'): DJSet {
  return {
    id: generateId(),
    name,
    tracks: [],
    updatedAt: new Date().toISOString(),
  }
}

function defaultState(): AppState {
  const set = createNewSet('My Set')
  return { sets: [set], activeSetId: set.id }
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return defaultState()
    return JSON.parse(raw) as AppState
  } catch {
    return defaultState()
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // localStorage unavailable — fail silently
  }
}
```

- [ ] **Step 4: Run tests to confirm passing**

```bash
npm test -- lib/storage.test.ts
```

Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/storage.ts lib/storage.test.ts
git commit -m "feat: add localStorage storage layer"
```

---

### Task 4: Prompt Builder

**Files:**
- Create: `lib/prompts.ts`
- Create: `lib/prompts.test.ts`

**Interfaces:**
- Consumes: `TrackEntry` from `lib/types`
- Produces:
  - `buildSystemPrompt(): string`
  - `buildUserPrompt(tracks: TrackEntry[]): string`

- [ ] **Step 1: Write failing tests**

Create `lib/prompts.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { buildSystemPrompt, buildUserPrompt } from './prompts'
import type { TrackEntry } from './types'

describe('prompts', () => {
  describe('buildSystemPrompt', () => {
    it('returns a non-empty string', () => {
      expect(buildSystemPrompt().length).toBeGreaterThan(50)
    })

    it('mentions DJ expertise', () => {
      expect(buildSystemPrompt().toLowerCase()).toContain('dj')
    })
  })

  describe('buildUserPrompt', () => {
    it('numbers each track', () => {
      const tracks: TrackEntry[] = [
        { id: '1', artist: 'Bicep', title: 'Glue' },
        { id: '2', artist: 'Four Tet', title: 'Baby' },
      ]
      const prompt = buildUserPrompt(tracks)
      expect(prompt).toContain('1. Bicep - Glue')
      expect(prompt).toContain('2. Four Tet - Baby')
    })

    it('includes BPM when provided', () => {
      const tracks: TrackEntry[] = [
        { id: '1', artist: 'Bicep', title: 'Glue', bpm: 130 },
      ]
      expect(buildUserPrompt(tracks)).toContain('130 BPM')
    })

    it('includes key when provided', () => {
      const tracks: TrackEntry[] = [
        { id: '1', artist: 'Bicep', title: 'Glue', key: '6A' },
      ]
      expect(buildUserPrompt(tracks)).toContain('6A')
    })

    it('omits BPM/key markers when not provided', () => {
      const tracks: TrackEntry[] = [
        { id: '1', artist: 'Bicep', title: 'Glue' },
      ]
      const prompt = buildUserPrompt(tracks)
      expect(prompt).not.toContain('BPM')
      expect(prompt).not.toContain('undefined')
    })

    it('requests flow analysis and track suggestions', () => {
      const prompt = buildUserPrompt([{ id: '1', artist: 'A', title: 'B' }])
      expect(prompt.toLowerCase()).toContain('flow')
      expect(prompt.toLowerCase()).toContain('suggest')
    })
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- lib/prompts.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement prompts**

Create `lib/prompts.ts`:

```ts
import type { TrackEntry } from './types'

export function buildSystemPrompt(): string {
  return `You are an expert DJ consultant with deep knowledge of electronic music, club culture, and set construction. You understand energy arcs, key compatibility, BPM transitions, and genre blending across house, techno, drum and bass, ambient, and all adjacent styles.`
}

export function buildUserPrompt(tracks: TrackEntry[]): string {
  const list = tracks
    .map((t, i) => {
      const meta: string[] = []
      if (t.bpm) meta.push(`${t.bpm} BPM`)
      if (t.key) meta.push(t.key)
      const metaStr = meta.length ? ` [${meta.join(', ')}]` : ''
      return `${i + 1}. ${t.artist} - ${t.title}${metaStr}`
    })
    .join('\n')

  return `Here is my current DJ set:\n\n${list}\n\nPlease do two things:\n\n1. **Flow & Energy Arc** — Analyze the structural shape of this set. Comment on energy progression, genre coherence, pacing, and any weak transitions or gaps.\n\n2. **Suggested Tracks** — Recommend 5-8 tracks that would complement this set. For each, provide: artist, title, and a one-sentence explanation of why it fits and where in the set it could go.`
}
```

- [ ] **Step 4: Run tests to confirm passing**

```bash
npm test -- lib/prompts.test.ts
```

Expected: PASS, 7 tests.

- [ ] **Step 5: Commit**

```bash
git add lib/prompts.ts lib/prompts.test.ts
git commit -m "feat: add prompt builders"
```

---

### Task 5: TrackForm Component

**Files:**
- Create: `components/set-builder/TrackForm.tsx`
- Create: `components/set-builder/TrackForm.test.tsx`

**Interfaces:**
- Consumes: shadcn `Button`, `Input`; `TrackEntry` from `lib/types`
- Produces: `<TrackForm onAdd={(track: Omit<TrackEntry, 'id'>) => void} />`

- [ ] **Step 1: Write failing tests**

Create `components/set-builder/TrackForm.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import TrackForm from './TrackForm'

describe('TrackForm', () => {
  it('renders artist and title inputs', () => {
    render(<TrackForm onAdd={vi.fn()} />)
    expect(screen.getByPlaceholderText('Artist')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Title')).toBeInTheDocument()
  })

  it('renders optional BPM and Key inputs', () => {
    render(<TrackForm onAdd={vi.fn()} />)
    expect(screen.getByPlaceholderText('BPM')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Key')).toBeInTheDocument()
  })

  it('calls onAdd with form values and clears the form', async () => {
    const onAdd = vi.fn()
    render(<TrackForm onAdd={onAdd} />)
    const user = userEvent.setup()

    await user.type(screen.getByPlaceholderText('Artist'), 'Bicep')
    await user.type(screen.getByPlaceholderText('Title'), 'Glue')
    await user.type(screen.getByPlaceholderText('BPM'), '130')
    await user.click(screen.getByRole('button', { name: /add/i }))

    expect(onAdd).toHaveBeenCalledWith({ artist: 'Bicep', title: 'Glue', bpm: 130, key: undefined })
    expect(screen.getByPlaceholderText('Artist')).toHaveValue('')
  })

  it('does not call onAdd when artist or title is empty', async () => {
    const onAdd = vi.fn()
    render(<TrackForm onAdd={onAdd} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /add/i }))
    expect(onAdd).not.toHaveBeenCalled()
  })

  it('submits on Enter key', async () => {
    const onAdd = vi.fn()
    render(<TrackForm onAdd={onAdd} />)
    const user = userEvent.setup()
    await user.type(screen.getByPlaceholderText('Artist'), 'Bicep')
    await user.type(screen.getByPlaceholderText('Title'), 'Glue')
    await user.keyboard('{Enter}')
    expect(onAdd).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- components/set-builder/TrackForm.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement TrackForm**

Create `components/set-builder/TrackForm.tsx`:

```tsx
'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { TrackEntry } from '@/lib/types'

interface TrackFormProps {
  onAdd: (track: Omit<TrackEntry, 'id'>) => void
}

export default function TrackForm({ onAdd }: TrackFormProps) {
  const [artist, setArtist] = useState('')
  const [title, setTitle] = useState('')
  const [bpm, setBpm] = useState('')
  const [key, setKey] = useState('')

  const handleSubmit = () => {
    if (!artist.trim() || !title.trim()) return
    onAdd({
      artist: artist.trim(),
      title: title.trim(),
      bpm: bpm ? parseInt(bpm, 10) : undefined,
      key: key.trim() || undefined,
    })
    setArtist('')
    setTitle('')
    setBpm('')
    setKey('')
  }

  return (
    <form
      className="flex gap-2 p-4 border-t border-border"
      onSubmit={(e) => { e.preventDefault(); handleSubmit() }}
    >
      <Input
        placeholder="Artist"
        value={artist}
        onChange={(e) => setArtist(e.target.value)}
        className="flex-1"
      />
      <Input
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="flex-1"
      />
      <Input
        placeholder="BPM"
        value={bpm}
        onChange={(e) => setBpm(e.target.value)}
        className="w-20"
        type="number"
      />
      <Input
        placeholder="Key"
        value={key}
        onChange={(e) => setKey(e.target.value)}
        className="w-20"
      />
      <Button type="submit" disabled={!artist.trim() || !title.trim()}>
        Add
      </Button>
    </form>
  )
}
```

- [ ] **Step 4: Run tests to confirm passing**

```bash
npm test -- components/set-builder/TrackForm.test.tsx
```

Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add components/set-builder/
git commit -m "feat: add TrackForm component"
```

---

### Task 6: TrackCard Component

**Files:**
- Create: `components/set-builder/TrackCard.tsx`
- Create: `components/set-builder/TrackCard.test.tsx`

**Interfaces:**
- Consumes: shadcn `Badge`, `Button`; `TrackEntry` from `lib/types`
- Produces:
  ```ts
  <TrackCard
    track={TrackEntry}
    index={number}
    onDelete={(id: string) => void}
    onDragStart={(index: number) => void}
    onDragOver={(index: number) => void}
    onDrop={() => void}
  />
  ```

- [ ] **Step 1: Write failing tests**

Create `components/set-builder/TrackCard.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import TrackCard from './TrackCard'
import type { TrackEntry } from '@/lib/types'

const track: TrackEntry = { id: 'abc', artist: 'Bicep', title: 'Glue', bpm: 130, key: '6A' }
const defaultProps = {
  track,
  index: 0,
  onDelete: vi.fn(),
  onDragStart: vi.fn(),
  onDragOver: vi.fn(),
  onDrop: vi.fn(),
}

describe('TrackCard', () => {
  it('renders artist and title', () => {
    render(<TrackCard {...defaultProps} />)
    expect(screen.getByText('Bicep')).toBeInTheDocument()
    expect(screen.getByText('Glue', { exact: false })).toBeInTheDocument()
  })

  it('renders BPM and key badges', () => {
    render(<TrackCard {...defaultProps} />)
    expect(screen.getByText('130 BPM')).toBeInTheDocument()
    expect(screen.getByText('6A')).toBeInTheDocument()
  })

  it('renders track position number', () => {
    render(<TrackCard {...defaultProps} index={2} />)
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('calls onDelete with track id when delete is clicked', async () => {
    const onDelete = vi.fn()
    render(<TrackCard {...defaultProps} onDelete={onDelete} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /delete/i }))
    expect(onDelete).toHaveBeenCalledWith('abc')
  })

  it('renders Find on YouTube link that opens cobalt.tools', () => {
    render(<TrackCard {...defaultProps} />)
    const link = screen.getByRole('link', { name: /youtube/i })
    expect(link).toHaveAttribute('href', 'https://cobalt.tools')
    expect(link).toHaveAttribute('target', '_blank')
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- components/set-builder/TrackCard.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement TrackCard**

Create `components/set-builder/TrackCard.tsx`:

```tsx
'use client'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import type { TrackEntry } from '@/lib/types'

interface TrackCardProps {
  track: TrackEntry
  index: number
  onDelete: (id: string) => void
  onDragStart: (index: number) => void
  onDragOver: (index: number) => void
  onDrop: () => void
}

export default function TrackCard({ track, index, onDelete, onDragStart, onDragOver, onDrop }: TrackCardProps) {
  return (
    <div
      draggable
      onDragStart={() => onDragStart(index)}
      onDragOver={(e) => { e.preventDefault(); onDragOver(index) }}
      onDrop={(e) => { e.preventDefault(); onDrop() }}
      className="flex items-center gap-3 px-4 py-3 border-b border-border hover:bg-muted/50 cursor-grab active:cursor-grabbing"
    >
      <span className="text-muted-foreground text-sm w-5 text-center select-none">{index + 1}</span>
      <div className="flex-1 min-w-0">
        <span className="font-medium text-sm">{track.artist}</span>
        <span className="text-muted-foreground text-sm"> — {track.title}</span>
        {(track.bpm || track.key) && (
          <div className="flex gap-1 mt-0.5">
            {track.bpm && <Badge variant="secondary" className="text-xs">{track.bpm} BPM</Badge>}
            {track.key && <Badge variant="outline" className="text-xs">{track.key}</Badge>}
          </div>
        )}
      </div>
      <a
        href="https://cobalt.tools"
        target="_blank"
        rel="noopener noreferrer"
        className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-2 shrink-0"
        aria-label="Find on YouTube"
      >
        Find on YouTube
      </a>
      <Button
        variant="ghost"
        size="icon"
        className="h-7 w-7 shrink-0"
        onClick={() => onDelete(track.id)}
        aria-label="Delete track"
      >
        <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>
        </svg>
      </Button>
    </div>
  )
}
```

- [ ] **Step 4: Run tests to confirm passing**

```bash
npm test -- components/set-builder/TrackCard.test.tsx
```

Expected: PASS, 5 tests.

- [ ] **Step 5: Commit**

```bash
git add components/set-builder/TrackCard.tsx components/set-builder/TrackCard.test.tsx
git commit -m "feat: add TrackCard component"
```

---

### Task 7: TrackList Component

**Files:**
- Create: `components/set-builder/TrackList.tsx`
- Create: `components/set-builder/TrackList.test.tsx`

**Interfaces:**
- Consumes: `TrackCard`; `TrackEntry` from `lib/types`
- Produces:
  ```ts
  <TrackList
    tracks={TrackEntry[]}
    onDelete={(id: string) => void}
    onReorder={(fromIndex: number, toIndex: number) => void}
  />
  ```

- [ ] **Step 1: Write failing tests**

Create `components/set-builder/TrackList.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import TrackList from './TrackList'
import type { TrackEntry } from '@/lib/types'

const tracks: TrackEntry[] = [
  { id: '1', artist: 'Bicep', title: 'Glue' },
  { id: '2', artist: 'Four Tet', title: 'Baby' },
  { id: '3', artist: 'Caribou', title: 'Sun' },
]

describe('TrackList', () => {
  it('renders all tracks', () => {
    render(<TrackList tracks={tracks} onDelete={vi.fn()} onReorder={vi.fn()} />)
    expect(screen.getByText('Bicep')).toBeInTheDocument()
    expect(screen.getByText('Four Tet')).toBeInTheDocument()
    expect(screen.getByText('Caribou')).toBeInTheDocument()
  })

  it('renders empty state when no tracks', () => {
    render(<TrackList tracks={[]} onDelete={vi.fn()} onReorder={vi.fn()} />)
    expect(screen.getByText(/add your first track/i)).toBeInTheDocument()
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- components/set-builder/TrackList.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement TrackList**

Create `components/set-builder/TrackList.tsx`:

```tsx
'use client'

import { useState } from 'react'
import TrackCard from './TrackCard'
import type { TrackEntry } from '@/lib/types'

interface TrackListProps {
  tracks: TrackEntry[]
  onDelete: (id: string) => void
  onReorder: (fromIndex: number, toIndex: number) => void
}

export default function TrackList({ tracks, onDelete, onReorder }: TrackListProps) {
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dropIndex, setDropIndex] = useState<number | null>(null)

  const handleDrop = () => {
    if (dragIndex !== null && dropIndex !== null && dragIndex !== dropIndex) {
      onReorder(dragIndex, dropIndex)
    }
    setDragIndex(null)
    setDropIndex(null)
  }

  if (tracks.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        Add your first track below
      </div>
    )
  }

  return (
    <div className="flex-1 overflow-y-auto">
      {tracks.map((track, index) => (
        <TrackCard
          key={track.id}
          track={track}
          index={index}
          onDelete={onDelete}
          onDragStart={setDragIndex}
          onDragOver={setDropIndex}
          onDrop={handleDrop}
        />
      ))}
    </div>
  )
}
```

- [ ] **Step 4: Run tests to confirm passing**

```bash
npm test -- components/set-builder/TrackList.test.tsx
```

Expected: PASS, 2 tests.

- [ ] **Step 5: Commit**

```bash
git add components/set-builder/TrackList.tsx components/set-builder/TrackList.test.tsx
git commit -m "feat: add TrackList with drag-and-drop reorder"
```

---

### Task 8: SetHeader Component

**Files:**
- Create: `components/set-builder/SetHeader.tsx`
- Create: `components/set-builder/SetHeader.test.tsx`

**Interfaces:**
- Consumes: shadcn `Button`, `Input`, `Select`, `SelectContent`, `SelectItem`, `SelectTrigger`, `SelectValue`; `DJSet` from `lib/types`
- Produces:
  ```ts
  <SetHeader
    activeSet={DJSet}
    sets={DJSet[]}
    onRename={(name: string) => void}
    onSelectSet={(id: string) => void}
    onNewSet={() => void}
  />
  ```

- [ ] **Step 1: Write failing tests**

Create `components/set-builder/SetHeader.test.tsx`:

```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import SetHeader from './SetHeader'
import type { DJSet } from '@/lib/types'

const sets: DJSet[] = [
  { id: '1', name: 'Friday Set', tracks: [], updatedAt: '' },
  { id: '2', name: 'Saturday Set', tracks: [], updatedAt: '' },
]

describe('SetHeader', () => {
  it('renders active set name in input', () => {
    render(<SetHeader activeSet={sets[0]} sets={sets} onRename={vi.fn()} onSelectSet={vi.fn()} onNewSet={vi.fn()} />)
    expect(screen.getByDisplayValue('Friday Set')).toBeInTheDocument()
  })

  it('calls onRename when Enter is pressed after editing name', async () => {
    const onRename = vi.fn()
    render(<SetHeader activeSet={sets[0]} sets={sets} onRename={onRename} onSelectSet={vi.fn()} onNewSet={vi.fn()} />)
    const user = userEvent.setup()
    const input = screen.getByDisplayValue('Friday Set')
    await user.clear(input)
    await user.type(input, 'Sunday Set')
    await user.keyboard('{Enter}')
    expect(onRename).toHaveBeenCalledWith('Sunday Set')
  })

  it('calls onNewSet when New Set is clicked', async () => {
    const onNewSet = vi.fn()
    render(<SetHeader activeSet={sets[0]} sets={sets} onRename={vi.fn()} onSelectSet={vi.fn()} onNewSet={onNewSet} />)
    const user = userEvent.setup()
    await user.click(screen.getByRole('button', { name: /new set/i }))
    expect(onNewSet).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run tests to confirm they fail**

```bash
npm test -- components/set-builder/SetHeader.test.tsx
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement SetHeader**

Create `components/set-builder/SetHeader.tsx`:

```tsx
'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { DJSet } from '@/lib/types'

interface SetHeaderProps {
  activeSet: DJSet
  sets: DJSet[]
  onRename: (name: string) => void
  onSelectSet: (id: string) => void
  onNewSet: () => void
}

export default function SetHeader({ activeSet, sets, onRename, onSelectSet, onNewSet }: SetHeaderProps) {
  const [name, setName] = useState(activeSet.name)

  useEffect(() => {
    setName(activeSet.name)
  }, [activeSet.id, activeSet.name])

  const handleRename = () => {
    if (name.trim() && name.trim() !== activeSet.name) {
      onRename(name.trim())
    }
  }

  return (
    <div className="flex items-center gap-2 p-4 border-b border-border">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={handleRename}
        onKeyDown={(e) => { if (e.key === 'Enter') handleRename() }}
        className="font-semibold flex-1 max-w-48"
      />
      {sets.length > 1 && (
        <Select value={activeSet.id} onValueChange={onSelectSet}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sets.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Button variant="outline" size="sm" onClick={onNewSet}>New Set</Button>
    </div>
  )
}
```

- [ ] **Step 4: Run tests to confirm passing**

```bash
npm test -- components/set-builder/SetHeader.test.tsx
```

Expected: PASS, 3 tests.

- [ ] **Step 5: Commit**

```bash
git add components/set-builder/SetHeader.tsx components/set-builder/SetHeader.test.tsx
git commit -m "feat: add SetHeader component"
```

---

### Task 9: SetBuilder (State Orchestrator)

**Files:**
- Create: `components/set-builder/SetBuilder.tsx`

**Interfaces:**
- Consumes: `SetHeader`, `TrackList`, `TrackForm`; `loadState`, `saveState`, `createNewSet`, `generateId` from `lib/storage`; `TrackEntry`, `AppState` from `lib/types`; shadcn `Button`
- Produces:
  ```ts
  <SetBuilder
    onAnalyze={(tracks: TrackEntry[]) => void}
    isAnalyzing={boolean}
  />
  ```

- [ ] **Step 1: Implement SetBuilder**

No unit test for this component — it's a state orchestrator; verification is manual in the browser.

Create `components/set-builder/SetBuilder.tsx`:

```tsx
'use client'

import { useState, useCallback, useRef } from 'react'
import SetHeader from './SetHeader'
import TrackList from './TrackList'
import TrackForm from './TrackForm'
import { loadState, saveState, createNewSet, generateId } from '@/lib/storage'
import type { TrackEntry, AppState } from '@/lib/types'
import { Button } from '@/components/ui/button'

interface SetBuilderProps {
  onAnalyze: (tracks: TrackEntry[]) => void
  isAnalyzing: boolean
}

export default function SetBuilder({ onAnalyze, isAnalyzing }: SetBuilderProps) {
  const [state, setState] = useState<AppState>(() => loadState())
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const activeSet = state.sets.find((s) => s.id === state.activeSetId) ?? state.sets[0]

  const persist = useCallback((next: AppState) => {
    if (saveTimer.current) clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => saveState(next), 500)
  }, [])

  const update = useCallback((next: AppState) => {
    setState(next)
    persist(next)
  }, [persist])

  const handleAddTrack = (track: Omit<TrackEntry, 'id'>) => {
    const newTrack = { ...track, id: generateId() }
    update({
      ...state,
      sets: state.sets.map((s) =>
        s.id === activeSet.id
          ? { ...s, tracks: [...s.tracks, newTrack], updatedAt: new Date().toISOString() }
          : s
      ),
    })
  }

  const handleDeleteTrack = (id: string) => {
    update({
      ...state,
      sets: state.sets.map((s) =>
        s.id === activeSet.id
          ? { ...s, tracks: s.tracks.filter((t) => t.id !== id), updatedAt: new Date().toISOString() }
          : s
      ),
    })
  }

  const handleReorder = (fromIndex: number, toIndex: number) => {
    const tracks = [...activeSet.tracks]
    const [moved] = tracks.splice(fromIndex, 1)
    tracks.splice(toIndex, 0, moved)
    update({
      ...state,
      sets: state.sets.map((s) =>
        s.id === activeSet.id ? { ...s, tracks, updatedAt: new Date().toISOString() } : s
      ),
    })
  }

  const handleRename = (name: string) => {
    update({
      ...state,
      sets: state.sets.map((s) =>
        s.id === activeSet.id ? { ...s, name, updatedAt: new Date().toISOString() } : s
      ),
    })
  }

  const handleSelectSet = (id: string) => {
    update({ ...state, activeSetId: id })
  }

  const handleNewSet = () => {
    const newSet = createNewSet()
    update({ sets: [...state.sets, newSet], activeSetId: newSet.id })
  }

  return (
    <div className="flex flex-col h-full">
      <SetHeader
        activeSet={activeSet}
        sets={state.sets}
        onRename={handleRename}
        onSelectSet={handleSelectSet}
        onNewSet={handleNewSet}
      />
      <TrackList
        tracks={activeSet.tracks}
        onDelete={handleDeleteTrack}
        onReorder={handleReorder}
      />
      <TrackForm onAdd={handleAddTrack} />
      <div className="p-4 border-t border-border">
        <Button
          className="w-full"
          onClick={() => onAnalyze(activeSet.tracks)}
          disabled={activeSet.tracks.length === 0 || isAnalyzing}
          title={activeSet.tracks.length === 0 ? 'Add at least one track' : undefined}
        >
          {isAnalyzing ? 'Analyzing...' : 'Analyze Set'}
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/set-builder/SetBuilder.tsx
git commit -m "feat: add SetBuilder state orchestrator"
```

---

### Task 10: AI Analyze Route

**Files:**
- Create: `app/api/analyze/route.ts`

**Interfaces:**
- Consumes: `buildSystemPrompt` from `lib/prompts`; `streamText`, `convertToModelMessages` from `ai`
- Produces: `POST /api/analyze` — accepts `{ messages: UIMessage[] }`, returns streaming UI message stream

- [ ] **Step 1: Implement the route**

Create `app/api/analyze/route.ts`:

```ts
import { streamText, convertToModelMessages } from 'ai'
import { buildSystemPrompt } from '@/lib/prompts'

export async function POST(req: Request) {
  const { messages } = await req.json()

  const result = streamText({
    model: 'anthropic/claude-sonnet-4.6',
    system: buildSystemPrompt(),
    messages: convertToModelMessages(messages),
  })

  return result.toUIMessageStreamResponse()
}
```

- [ ] **Step 2: Verify the route is accessible**

```bash
npm run dev
```

Then in a new terminal:
```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"messages":[{"id":"1","role":"user","content":"Hello"}]}'
```

Expected: streaming response chunks. If you see a `VERCEL_OIDC_TOKEN` error, run `vercel env pull` first.

- [ ] **Step 3: Commit**

```bash
git add app/api/analyze/route.ts
git commit -m "feat: add streaming AI analyze route"
```

---

### Task 11: AIPanel Component

**Files:**
- Create: `components/ai-panel/AIPanel.tsx`

**Interfaces:**
- Consumes: `useChat` from `@ai-sdk/react`; `DefaultChatTransport` from `ai`; `MessageResponse` from `@/components/ai-elements/message`; `buildUserPrompt` from `lib/prompts`; `TrackEntry` from `lib/types`
- Produces:
  ```ts
  <AIPanel
    tracks={TrackEntry[]}
    isAnalyzing={boolean}
    onAnalyzingChange={(v: boolean) => void}
  />
  ```

- [ ] **Step 1: Implement AIPanel**

Create `components/ai-panel/AIPanel.tsx`:

```tsx
'use client'

import { useEffect } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { MessageResponse } from '@/components/ai-elements/message'
import { buildUserPrompt } from '@/lib/prompts'
import type { TrackEntry } from '@/lib/types'

interface AIPanelProps {
  tracks: TrackEntry[]
  isAnalyzing: boolean
  onAnalyzingChange: (v: boolean) => void
}

export default function AIPanel({ tracks, isAnalyzing, onAnalyzingChange }: AIPanelProps) {
  const { messages, append, setMessages, status } = useChat({
    transport: new DefaultChatTransport({ api: '/api/analyze' }),
  })

  const streaming = status === 'streaming' || status === 'submitted'

  useEffect(() => {
    onAnalyzingChange(streaming)
  }, [streaming, onAnalyzingChange])

  useEffect(() => {
    if (!isAnalyzing) return
    setMessages([])
    append({ role: 'user', content: buildUserPrompt(tracks) })
  }, [isAnalyzing]) // eslint-disable-line react-hooks/exhaustive-deps

  const lastAssistantMessage = messages.filter((m) => m.role === 'assistant').at(-1)
  const content =
    lastAssistantMessage?.parts
      ?.filter((p): p is { type: 'text'; text: string } => p.type === 'text')
      ?.map((p) => p.text)
      ?.join('') ?? ''

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <h2 className="font-semibold text-sm">AI Analysis</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Claude will analyze your set's energy arc and suggest tracks.
        </p>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {!content && !streaming && (
          <p className="text-muted-foreground text-sm">
            Add tracks to your set and click "Analyze Set" to get started.
          </p>
        )}
        {streaming && !content && (
          <p className="text-muted-foreground text-sm animate-pulse">
            Analyzing your set...
          </p>
        )}
        {content && <MessageResponse content={content} />}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add components/ai-panel/AIPanel.tsx
git commit -m "feat: add AIPanel with streaming Claude integration"
```

---

### Task 12: Page & Layout Wiring

**Files:**
- Modify: `app/layout.tsx`
- Modify: `app/page.tsx`

**Interfaces:**
- Consumes: `SetBuilder`, `AIPanel`; `TrackEntry` from `lib/types`
- Produces: fully wired app at `/` with two-panel layout

- [ ] **Step 1: Install geist fonts**

```bash
npm install geist
```

- [ ] **Step 2: Update layout**

Replace `app/layout.tsx`:

```tsx
import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import { GeistMono } from 'geist/font/mono'
import './globals.css'

export const metadata: Metadata = {
  title: 'DJ Set Builder',
  description: 'Build and analyze DJ sets with AI',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${GeistSans.variable} ${GeistMono.variable}`}>
      <body className={`bg-background text-foreground antialiased ${GeistSans.className}`}>
        {children}
      </body>
    </html>
  )
}
```

- [ ] **Step 3: Update page**

Replace `app/page.tsx`:

```tsx
'use client'

import { useState } from 'react'
import SetBuilder from '@/components/set-builder/SetBuilder'
import AIPanel from '@/components/ai-panel/AIPanel'
import type { TrackEntry } from '@/lib/types'

export default function Home() {
  const [tracks, setTracks] = useState<TrackEntry[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden">
      <div className="w-1/2 border-r border-border flex flex-col">
        <SetBuilder
          onAnalyze={(t) => { setTracks(t); setIsAnalyzing(true) }}
          isAnalyzing={isAnalyzing}
        />
      </div>
      <div className="w-1/2 flex flex-col">
        <AIPanel
          tracks={tracks}
          isAnalyzing={isAnalyzing}
          onAnalyzingChange={(v) => { if (!v) setIsAnalyzing(false) }}
        />
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run dev and verify end-to-end**

```bash
npm run dev
```

Manual verification checklist:
- [ ] App loads at http://localhost:3000 in dark mode
- [ ] Can add tracks via the form (Artist + Title required, BPM + Key optional)
- [ ] Tracks appear in the list with position numbers
- [ ] "Find on YouTube" links open cobalt.tools in a new tab
- [ ] Tracks can be reordered by dragging
- [ ] Tracks can be deleted
- [ ] Set name can be edited inline (Enter or blur to save)
- [ ] "New Set" creates a new set; switch sets via dropdown (shown when >1 set exists)
- [ ] Sets persist across page refreshes
- [ ] "Analyze Set" is disabled when set is empty
- [ ] Clicking "Analyze Set" triggers streaming AI response in right panel
- [ ] AI response renders as formatted markdown with sections

- [ ] **Step 5: Commit**

```bash
git add app/layout.tsx app/page.tsx
git commit -m "feat: wire up full app layout and page"
```

---

## Spec Coverage Check

| Spec Requirement | Task |
|---|---|
| Track entry form (Artist, Title, BPM, Key) | Task 5 |
| Drag-and-drop reorder | Tasks 6, 7 |
| Delete track | Task 6 |
| Find on YouTube → cobalt.tools | Task 6 |
| Set name editable inline | Task 8 |
| Saved sets switcher (dropdown) | Task 8 |
| New Set button | Task 8 |
| Auto-save to localStorage, 500ms debounce | Task 9 |
| AI: Flow & Energy Arc analysis | Tasks 4, 10 |
| AI: Suggested Tracks (5-8) | Tasks 4, 10 |
| Streaming response | Tasks 10, 11 |
| MessageResponse for AI output | Task 11 |
| Analyze Set disabled when empty | Task 9 |
| Two-panel layout | Task 12 |
| Dark mode | Task 12 |
