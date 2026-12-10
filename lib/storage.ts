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
