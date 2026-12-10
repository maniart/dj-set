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
