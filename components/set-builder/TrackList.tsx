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
