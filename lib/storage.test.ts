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
