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
