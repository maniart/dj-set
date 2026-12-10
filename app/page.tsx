'use client'

import { useState } from 'react'
import SetBuilder from '@/components/set-builder/SetBuilder'
import AIPanel from '@/components/ai-panel/AIPanel'
import type { TrackEntry } from '@/lib/types'

export default function Home() {
  const [tracks, setTracks] = useState<TrackEntry[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  return (
    <div className="flex h-screen overflow-hidden">
      <div className="w-1/2 border-r border-border flex flex-col">
        <SetBuilder
          onAnalyze={(t) => { setTracks(t); setIsAnalyzing(true) }}
          isAnalyzing={isAnalyzing}
        />
      </div>
      <div className="w-1/2 flex flex-col">
        <AIPanel
          tracks={tracks}
          isAnalyzing={isAnalyzing}
          onAnalyzingChange={(v) => { if (!v) setIsAnalyzing(false) }}
        />
      </div>
    </div>
  )
}
