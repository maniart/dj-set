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
