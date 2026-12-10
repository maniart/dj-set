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
