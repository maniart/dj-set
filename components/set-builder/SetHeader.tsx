'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import type { DJSet } from '@/lib/types'

interface SetHeaderProps {
  activeSet: DJSet
  sets: DJSet[]
  onRename: (name: string) => void
  onSelectSet: (id: string) => void
  onNewSet: () => void
}

export default function SetHeader({ activeSet, sets, onRename, onSelectSet, onNewSet }: SetHeaderProps) {
  const [name, setName] = useState(activeSet.name)

  useEffect(() => {
    setName(activeSet.name)
  }, [activeSet.id, activeSet.name])

  const handleRename = () => {
    if (name.trim() && name.trim() !== activeSet.name) {
      onRename(name.trim())
    }
  }

  return (
    <div className="flex items-center gap-2 p-4 border-b border-border">
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={handleRename}
        onKeyDown={(e) => { if (e.key === 'Enter') handleRename() }}
        className="font-semibold flex-1 max-w-48"
      />
      {sets.length > 1 && (
        <Select value={activeSet.id} onValueChange={(v) => v && onSelectSet(v)}>
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {sets.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <Button variant="outline" size="sm" onClick={onNewSet}>New Set</Button>
    </div>
  )
}
