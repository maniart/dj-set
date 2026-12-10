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
