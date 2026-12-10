'use client'

import { useEffect } from 'react'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { MessageResponse } from '@/components/ai-elements/message'
import { buildUserPrompt } from '@/lib/prompts'
import type { TrackEntry } from '@/lib/types'

interface AIPanelProps {
  tracks: TrackEntry[]
  isAnalyzing: boolean
  onAnalyzingChange: (v: boolean) => void
}

export default function AIPanel({ tracks, isAnalyzing, onAnalyzingChange }: AIPanelProps) {
  const { messages, append, setMessages, status } = useChat({
    transport: new DefaultChatTransport({ api: '/api/analyze' }),
  })

  const streaming = status === 'streaming' || status === 'submitted'

  useEffect(() => {
    onAnalyzingChange(streaming)
  }, [streaming, onAnalyzingChange])

  useEffect(() => {
    if (!isAnalyzing) return
    setMessages([])
    append({ role: 'user', content: buildUserPrompt(tracks) })
  }, [isAnalyzing]) // eslint-disable-line react-hooks/exhaustive-deps

  const lastAssistantMessage = messages.filter((m) => m.role === 'assistant').at(-1)
  const content =
    lastAssistantMessage?.parts
      ?.filter((p): p is { type: 'text'; text: string } => p.type === 'text')
      ?.map((p) => p.text)
      ?.join('') ?? lastAssistantMessage?.content ?? ''

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-border">
        <h2 className="font-semibold text-sm">AI Analysis</h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          Claude will analyze your set&apos;s energy arc and suggest tracks.
        </p>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {!content && !streaming && (
          <p className="text-muted-foreground text-sm">
            Add tracks to your set and click &quot;Analyze Set&quot; to get started.
          </p>
        )}
        {streaming && !content && (
          <p className="text-muted-foreground text-sm animate-pulse">
            Analyzing your set...
          </p>
        )}
        {content && <MessageResponse content={content} />}
      </div>
    </div>
  )
}
