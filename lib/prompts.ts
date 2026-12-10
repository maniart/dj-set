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
