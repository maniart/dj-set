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
